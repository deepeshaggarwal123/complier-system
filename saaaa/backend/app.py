"""
JPureva Food Safety Platform — FastAPI Application
Serves the REST API, orchestrates AI modules, manages IoT ingress,
and optionally serves the production frontend build.
"""

import json
import os
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from sqlalchemy import desc

from backend.ai_engine import (
    analyze_nlp_risk,
    analyze_sentiment,
    calculate_iot_compliance,
    calculate_spoilage_probability,
    calculate_trust_score,
    detect_fake_reviews,
    predict_risk_level,
)
from backend.database import (
    Alert,
    Audit,
    LabReport,
    Restaurant,
    Review,
    SensorData,
    get_session,
    init_db,
    seed_database,
)

# ---------------------------------------------------------------------------
# Paths
# ---------------------------------------------------------------------------
_PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_FRONTEND_DIST = os.path.join(_PROJECT_ROOT, "frontend", "dist")


# ---------------------------------------------------------------------------
# Pydantic request/response models
# ---------------------------------------------------------------------------


class IoTIngressBody(BaseModel):
    restaurant_id: Optional[int] = None
    freezer_temp: float
    water_tds: float
    humidity: float
    soap_uses: int
    door_open_duration: int
    # Gas channels are optional so firmware without MQ-2/MQ-135 modules fitted
    # can keep posting the original five-channel payload.
    smoke_level: float = 0.0
    air_quality: float = 0.0
    pos_orders: int = 100


class ReviewSubmitBody(BaseModel):
    restaurant_id: Optional[int] = None
    author: str
    text: str
    source: str = "Web"


class AuditSubmitBody(BaseModel):
    restaurant_id: Optional[int] = None
    score: float
    compliance_details: Optional[str] = None  # JSON string or plain text


class LabSubmitBody(BaseModel):
    restaurant_id: Optional[int] = None
    tpm_oil_percentage: float
    ecoli_detected: bool = False


# ---------------------------------------------------------------------------
# Application lifespan — startup & shutdown
# ---------------------------------------------------------------------------


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize database and seed baseline data on startup."""
    init_db()
    session = get_session()
    try:
        if session.query(Restaurant).count() == 0:
            seed_database(session)
    finally:
        session.close()
    yield  # application runs
    # shutdown logic (if any) goes here


app = FastAPI(
    title="JPureva Food Safety Platform",
    version="1.0.0",
    description="AI-powered food safety monitoring and trust scoring system.",
    lifespan=lifespan,
)

# ---------------------------------------------------------------------------
# CORS — allow all origins in development
# ---------------------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ===========================================================================
# Helper — recalculate & persist trust score
# ===========================================================================


def resolve_restaurant(session, restaurant_id: Optional[int] = None) -> Restaurant:
    """
    Return the requested restaurant, or the first one when no id is given.

    Omitting the id keeps the original single-venue API contract working.
    """
    if restaurant_id is None:
        restaurant = session.query(Restaurant).order_by(Restaurant.id).first()
    else:
        restaurant = session.query(Restaurant).filter_by(id=restaurant_id).first()

    if not restaurant:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return restaurant


def recalculate_trust_score(session, restaurant_id: Optional[int] = None) -> tuple[float, str]:
    """
    Fetch latest audit, lab, sensor, reviews, and alerts for the given
    restaurant, run the AI trust-score engine, and persist the result.
    Returns ``(trust_score, status)``.
    """
    if restaurant_id is None:
        restaurant = session.query(Restaurant).order_by(Restaurant.id).first()
    else:
        restaurant = session.query(Restaurant).filter_by(id=restaurant_id).first()

    if not restaurant:
        return (0.0, "RED")

    # Latest audit
    latest_audit = (
        session.query(Audit)
        .filter_by(restaurant_id=restaurant.id)
        .order_by(desc(Audit.timestamp))
        .first()
    )
    audit_score = latest_audit.score if latest_audit else 94.0

    # Latest lab report
    latest_lab = (
        session.query(LabReport)
        .filter_by(restaurant_id=restaurant.id)
        .order_by(desc(LabReport.timestamp))
        .first()
    )
    lab_data = {
        "tpm_oil_percentage": latest_lab.tpm_oil_percentage if latest_lab else 0.0,
        "ecoli_detected": latest_lab.ecoli_detected if latest_lab else False,
    }

    # Latest sensor
    latest_sensor = (
        session.query(SensorData)
        .filter_by(restaurant_id=restaurant.id)
        .order_by(desc(SensorData.timestamp))
        .first()
    )
    sensor_data = {
        "freezer_temp": latest_sensor.freezer_temp if latest_sensor else -18.0,
        "water_tds": latest_sensor.water_tds if latest_sensor else 45.0,
        "humidity": latest_sensor.humidity if latest_sensor else 42.0,
        "soap_uses": latest_sensor.soap_uses if latest_sensor else 18,
        "door_open_duration": latest_sensor.door_open_duration if latest_sensor else 2,
        "smoke_level": (latest_sensor.smoke_level or 0.0) if latest_sensor else 0.0,
        "air_quality": (latest_sensor.air_quality or 0.0) if latest_sensor else 0.0,
    }

    # Reviews
    reviews = (
        session.query(Review)
        .filter_by(restaurant_id=restaurant.id)
        .all()
    )
    if reviews:
        avg_risk = sum(r.risk_score for r in reviews) / len(reviews)
        neg_count = sum(1 for r in reviews if r.sentiment == "Negative")
        neg_ratio = neg_count / len(reviews)
    else:
        avg_risk = 0.0
        neg_ratio = 0.0

    ai_score = {
        "avg_review_risk": avg_risk,
        "negative_review_ratio": neg_ratio,
    }

    # Alerts (unresolved)
    alerts_q = (
        session.query(Alert)
        .filter_by(restaurant_id=restaurant.id, is_resolved=False)
        .all()
    )
    alerts_list = [
        {"alert_type": a.alert_type, "message": a.message}
        for a in alerts_q
    ]

    # Compute
    trust_score, status = calculate_trust_score(
        audit_score, lab_data, sensor_data, ai_score, alerts_list
    )

    # Persist
    restaurant.trust_score = trust_score
    restaurant.status = status
    restaurant.updated_at = datetime.now(timezone.utc)
    session.commit()

    return (trust_score, status)


# ===========================================================================
# API Endpoints
# ===========================================================================


@app.get("/api/restaurants")
def list_restaurants():
    """Directory of every monitored venue, with a freshly recalculated score."""
    session = get_session()
    try:
        restaurants = session.query(Restaurant).order_by(Restaurant.id).all()
        out = []
        for r in restaurants:
            score, status = recalculate_trust_score(session, r.id)
            open_alerts = (
                session.query(Alert)
                .filter_by(restaurant_id=r.id, is_resolved=False)
                .count()
            )
            out.append({
                "id": r.id,
                "name": r.name,
                "cuisine": r.cuisine,
                "area": r.area,
                "fssai_licence": r.fssai_licence,
                "trust_score": score,
                "status": status,
                "open_alerts": open_alerts,
            })
        return out
    finally:
        session.close()


@app.get("/api/restaurant/{restaurant_id}/status")
def get_restaurant_status_by_id(restaurant_id: int):
    """Status snapshot for a specific venue — this is what a scanned QR opens."""
    return get_restaurant_status(restaurant_id)


@app.get("/api/restaurant/status")
def get_restaurant_status(restaurant_id: Optional[int] = None):
    """Return a comprehensive status snapshot of the monitored restaurant."""
    session = get_session()
    try:
        restaurant = resolve_restaurant(session, restaurant_id)
        rid = restaurant.id

        # Keep the persisted score current for this venue before reporting it.
        recalculate_trust_score(session, rid)

        # Latest sensor
        latest_sensor = (
            session.query(SensorData)
            .filter_by(restaurant_id=rid)
            .order_by(desc(SensorData.timestamp))
            .first()
        )

        # Latest audit
        latest_audit = (
            session.query(Audit)
            .filter_by(restaurant_id=rid)
            .order_by(desc(Audit.timestamp))
            .first()
        )

        # Latest lab
        latest_lab = (
            session.query(LabReport)
            .filter_by(restaurant_id=rid)
            .order_by(desc(LabReport.timestamp))
            .first()
        )

        # Reviews
        reviews = (
            session.query(Review)
            .filter_by(restaurant_id=rid)
            .order_by(desc(Review.timestamp))
            .all()
        )

        # Alerts
        alerts = (
            session.query(Alert)
            .filter_by(restaurant_id=rid)
            .order_by(desc(Alert.timestamp))
            .all()
        )

        # Spoilage probability from sensor history
        sensor_history_full = (
            session.query(SensorData)
            .filter_by(restaurant_id=rid)
            .order_by(desc(SensorData.timestamp))
            .limit(20)
            .all()
        )
        temp_readings = [
            {"temperature": s.freezer_temp, "duration": float(s.door_open_duration)}
            for s in sensor_history_full
        ]
        spoilage = calculate_spoilage_probability(temp_readings)

        # Risk prediction
        sensor_dict = {
            "freezer_temp": latest_sensor.freezer_temp if latest_sensor else -18.0,
            "water_tds": latest_sensor.water_tds if latest_sensor else 45.0,
            "humidity": latest_sensor.humidity if latest_sensor else 42.0,
            "soap_uses": latest_sensor.soap_uses if latest_sensor else 18,
            "door_open_duration": latest_sensor.door_open_duration if latest_sensor else 2,
            "smoke_level": (latest_sensor.smoke_level or 0.0) if latest_sensor else 0.0,
            "air_quality": (latest_sensor.air_quality or 0.0) if latest_sensor else 0.0,
        }
        iot_comp = calculate_iot_compliance(sensor_dict)

        lab_data_dict = {
            "tpm_oil_percentage": latest_lab.tpm_oil_percentage if latest_lab else 0.0,
            "ecoli_detected": latest_lab.ecoli_detected if latest_lab else False,
        }
        if lab_data_dict["ecoli_detected"]:
            lab_comp = 0.0
        else:
            tpm = lab_data_dict["tpm_oil_percentage"]
            if tpm < 15:
                lab_comp = 100.0
            elif tpm < 20:
                lab_comp = 70.0
            elif tpm < 25:
                lab_comp = 40.0
            else:
                lab_comp = 0.0

        avg_review_risk = (
            sum(r.risk_score for r in reviews) / len(reviews) if reviews else 0.0
        )
        risk_level = predict_risk_level(
            iot_comp,
            lab_comp,
            latest_audit.score if latest_audit else 94.0,
            avg_review_risk,
        )

        # Build response
        return {
            "restaurant": {
                "id": restaurant.id,
                "name": restaurant.name,
                "trust_score": restaurant.trust_score,
                "status": restaurant.status,
                "details": restaurant.details,
                "cuisine": restaurant.cuisine,
                "area": restaurant.area,
                "fssai_licence": restaurant.fssai_licence,
            },
            "latest_sensor": (
                {
                    "freezer_temp": latest_sensor.freezer_temp,
                    "water_tds": latest_sensor.water_tds,
                    "humidity": latest_sensor.humidity,
                    "soap_uses": latest_sensor.soap_uses,
                    "door_open_duration": latest_sensor.door_open_duration,
                    "smoke_level": latest_sensor.smoke_level or 0.0,
                    "air_quality": latest_sensor.air_quality or 0.0,
                    "pos_orders": latest_sensor.pos_orders or 0,
                }
                if latest_sensor
                else None
            ),
            "latest_audit": (
                {
                    "score": latest_audit.score,
                    "compliance_details": latest_audit.compliance_details,
                }
                if latest_audit
                else None
            ),
            "latest_lab": (
                {
                    "tpm_oil_percentage": latest_lab.tpm_oil_percentage,
                    "ecoli_detected": latest_lab.ecoli_detected,
                }
                if latest_lab
                else None
            ),
            "reviews": [
                {
                    "id": r.id,
                    "author": r.author,
                    "text": r.text,
                    "source": r.source,
                    "sentiment": r.sentiment,
                    "risk_score": r.risk_score,
                    "is_fake": r.is_fake,
                    "timestamp": r.timestamp.isoformat() if r.timestamp else None,
                }
                for r in reviews
            ],
            "alerts": [
                {
                    "id": a.id,
                    "alert_type": a.alert_type,
                    "message": a.message,
                    "is_resolved": a.is_resolved,
                    "timestamp": a.timestamp.isoformat() if a.timestamp else None,
                }
                for a in alerts
            ],
            "spoilage_probability": round(spoilage, 2),
            "predicted_risk_level": risk_level,
            "sensor_history": [
                {
                    "freezer_temp": s.freezer_temp,
                    "water_tds": s.water_tds,
                    "humidity": s.humidity,
                    "soap_uses": s.soap_uses,
                    "door_open_duration": s.door_open_duration,
                    "smoke_level": s.smoke_level or 0.0,
                    "air_quality": s.air_quality or 0.0,
                    "timestamp": s.timestamp.isoformat() if s.timestamp else None,
                }
                for s in sensor_history_full
            ],
        }
    finally:
        session.close()


# ---------------------------------------------------------------------------
# IoT Ingress
# ---------------------------------------------------------------------------


@app.post("/api/iot/ingress")
def iot_ingress(body: IoTIngressBody):
    """Ingest IoT sensor telemetry, generate alerts, and recalculate trust."""
    session = get_session()
    try:
        restaurant = resolve_restaurant(session, body.restaurant_id)
        rid = restaurant.id
        now = datetime.now(timezone.utc)

        # Save sensor data
        sensor = SensorData(
            restaurant_id=rid,
            freezer_temp=body.freezer_temp,
            water_tds=body.water_tds,
            humidity=body.humidity,
            soap_uses=body.soap_uses,
            door_open_duration=body.door_open_duration,
            smoke_level=body.smoke_level,
            air_quality=body.air_quality,
            pos_orders=body.pos_orders,
            timestamp=now,
        )
        session.add(sensor)

        # ---- Alert generation ------------------------------------------------

        # CRITICAL: Unsafe water TDS
        if body.water_tds > 150:
            session.add(Alert(
                restaurant_id=rid,
                alert_type="CRITICAL",
                message=f"CRITICAL: Unsafe water TDS ({body.water_tds} ppm). RO Failure!",
                timestamp=now,
            ))

        # CRITICAL: Spoiled food risk (freezer warm + door open long)
        if body.freezer_temp > 5 and body.door_open_duration > 15:
            session.add(Alert(
                restaurant_id=rid,
                alert_type="CRITICAL",
                message=(
                    f"CRITICAL: Spoiled Food Risk! Freezer at {body.freezer_temp}°C "
                    f"for {body.door_open_duration} min"
                ),
                timestamp=now,
            ))

        # WARNING: Freezer entering warm zone
        if body.freezer_temp > 0:
            session.add(Alert(
                restaurant_id=rid,
                alert_type="WARNING",
                message=f"WARNING: Freezer temperature entering warm zone ({body.freezer_temp}°C)",
                timestamp=now,
            ))

        # WARNING: Elevated humidity
        if body.humidity >= 85:
            session.add(Alert(
                restaurant_id=rid,
                alert_type="WARNING",
                message=f"WARNING: Elevated humidity ({body.humidity}%). Mold risk!",
                timestamp=now,
            ))

        # WARNING: Low soap usage vs orders
        if body.soap_uses < 5 and body.pos_orders > 20:
            session.add(Alert(
                restaurant_id=rid,
                alert_type="WARNING",
                message=(
                    f"WARNING: Low soap usage ({body.soap_uses}) vs "
                    f"{body.pos_orders} orders. Hygiene deficiency!"
                ),
                timestamp=now,
            ))

        # WARNING: Door open too long
        if body.door_open_duration > 10:
            session.add(Alert(
                restaurant_id=rid,
                alert_type="WARNING",
                message=f"WARNING: Freezer door open for {body.door_open_duration} minutes!",
                timestamp=now,
            ))

        # Combination: door open AND warm freezer
        if body.door_open_duration > 5 and body.freezer_temp > 0:
            session.add(Alert(
                restaurant_id=rid,
                alert_type="WARNING",
                message="WARNING: Freezer door OPEN AND temperature warm. Rapid spoiling risk!",
                timestamp=now,
            ))

        # Combination: high humidity AND warm freezer
        if body.humidity > 80 and body.freezer_temp > 0:
            session.add(Alert(
                restaurant_id=rid,
                alert_type="WARNING",
                message="WARNING: High humidity AND warm freezer. Condensation & mold risk!",
                timestamp=now,
            ))

        # CRITICAL: MQ-2 combustible gas / smoke — LPG leak or fire
        if body.smoke_level > 800:
            session.add(Alert(
                restaurant_id=rid,
                alert_type="CRITICAL",
                message=(
                    f"CRITICAL: Combustible gas at {body.smoke_level} ppm (MQ-2). "
                    "Possible LPG leak or fire — evacuate and shut the gas line!"
                ),
                timestamp=now,
            ))
        elif body.smoke_level > 300:
            session.add(Alert(
                restaurant_id=rid,
                alert_type="WARNING",
                message=(
                    f"WARNING: Smoke level elevated ({body.smoke_level} ppm, MQ-2). "
                    "Check extraction hood and burners."
                ),
                timestamp=now,
            ))

        # CRITICAL: MQ-135 spoilage off-gassing (ammonia / CO2)
        if body.air_quality > 400:
            session.add(Alert(
                restaurant_id=rid,
                alert_type="CRITICAL",
                message=(
                    f"CRITICAL: Air quality at {body.air_quality} ppm (MQ-135). "
                    "Ammonia/CO2 spike indicates decomposing stock!"
                ),
                timestamp=now,
            ))
        elif body.air_quality > 150:
            session.add(Alert(
                restaurant_id=rid,
                alert_type="WARNING",
                message=(
                    f"WARNING: Poor air quality ({body.air_quality} ppm, MQ-135). "
                    "Ventilate the prep area."
                ),
                timestamp=now,
            ))

        # Combination: spoilage gas AND warm freezer
        if body.air_quality > 150 and body.freezer_temp > 0:
            session.add(Alert(
                restaurant_id=rid,
                alert_type="WARNING",
                message="WARNING: Spoilage gas rising AND freezer warm. Inspect stored stock now!",
                timestamp=now,
            ))

        # Combination: elevated TDS AND poor handwashing
        if body.water_tds > 100 and body.soap_uses < 5:
            session.add(Alert(
                restaurant_id=rid,
                alert_type="WARNING",
                message="WARNING: Elevated water TDS combined with poor handwashing!",
                timestamp=now,
            ))

        session.flush()

        # Recalculate trust score
        trust_score, status = recalculate_trust_score(session, rid)

        return {
            "message": "Telemetry ingested successfully",
            "trust_score": trust_score,
            "status": status,
        }
    finally:
        session.close()


# ---------------------------------------------------------------------------
# Reviews
# ---------------------------------------------------------------------------


@app.post("/api/reviews/submit")
def submit_review(body: ReviewSubmitBody):
    """Submit a customer review; run NLP analysis and bot detection."""
    session = get_session()
    try:
        restaurant = resolve_restaurant(session, body.restaurant_id)
        rid = restaurant.id
        now = datetime.now(timezone.utc)

        # NLP analysis
        risk_score = analyze_nlp_risk(body.text)
        sentiment = analyze_sentiment(body.text, risk_score)

        # Save review
        review = Review(
            restaurant_id=rid,
            author=body.author,
            text=body.text,
            source=body.source,
            sentiment=sentiment,
            risk_score=risk_score,
            is_fake=False,
            timestamp=now,
        )
        session.add(review)
        session.flush()

        # Bot detection on recent reviews
        recent_reviews = (
            session.query(Review)
            .filter_by(restaurant_id=rid)
            .order_by(desc(Review.timestamp))
            .limit(50)
            .all()
        )
        review_dicts = [
            {
                "id": r.id,
                "text": r.text,
                "timestamp": r.timestamp,
                "author": r.author,
                "is_fake": r.is_fake,
            }
            for r in recent_reviews
        ]
        flagged = detect_fake_reviews(review_dicts)

        # Update is_fake flags in DB
        flagged_map = {rd["id"]: rd["is_fake"] for rd in flagged}
        for r in recent_reviews:
            if r.id in flagged_map and flagged_map[r.id] != r.is_fake:
                r.is_fake = flagged_map[r.id]

        session.flush()

        # Check if this review was flagged
        is_fake = flagged_map.get(review.id, False)

        # Recalculate trust score
        recalculate_trust_score(session, rid)

        return {
            "message": "Review submitted and analyzed",
            "details": {
                "sentiment": sentiment,
                "is_fake": is_fake,
                "risk_score": risk_score,
            },
        }
    finally:
        session.close()


# ---------------------------------------------------------------------------
# Audits
# ---------------------------------------------------------------------------


@app.post("/api/audits/submit")
def submit_audit(body: AuditSubmitBody):
    """Submit an audit report and recalculate trust score."""
    session = get_session()
    try:
        restaurant = resolve_restaurant(session, body.restaurant_id)

        audit = Audit(
            restaurant_id=restaurant.id,
            score=body.score,
            compliance_details=body.compliance_details,
            timestamp=datetime.now(timezone.utc),
        )
        session.add(audit)
        session.flush()

        trust_score, status = recalculate_trust_score(session, restaurant.id)

        return {
            "message": "Audit submitted successfully",
            "trust_score": trust_score,
            "status": status,
        }
    finally:
        session.close()


# ---------------------------------------------------------------------------
# Lab Reports
# ---------------------------------------------------------------------------


@app.post("/api/lab/submit")
def submit_lab_report(body: LabSubmitBody):
    """Submit a lab report, generate critical alerts if needed, and recalculate."""
    session = get_session()
    try:
        restaurant = resolve_restaurant(session, body.restaurant_id)
        rid = restaurant.id
        now = datetime.now(timezone.utc)

        lab = LabReport(
            restaurant_id=rid,
            tpm_oil_percentage=body.tpm_oil_percentage,
            ecoli_detected=body.ecoli_detected,
            timestamp=now,
        )
        session.add(lab)

        # Critical alerts
        if body.ecoli_detected:
            session.add(Alert(
                restaurant_id=rid,
                alert_type="CRITICAL",
                message="CRITICAL: E. coli detected in lab sample! Immediate action required.",
                timestamp=now,
            ))

        if body.tpm_oil_percentage >= 25:
            session.add(Alert(
                restaurant_id=rid,
                alert_type="CRITICAL",
                message=(
                    f"CRITICAL: Oil TPM at {body.tpm_oil_percentage}% — "
                    "exceeds safe threshold (25%). Discard oil immediately!"
                ),
                timestamp=now,
            ))

        session.flush()

        trust_score, status = recalculate_trust_score(session, rid)

        return {
            "message": "Lab report submitted successfully",
            "trust_score": trust_score,
            "status": status,
        }
    finally:
        session.close()


# ---------------------------------------------------------------------------
# Alerts
# ---------------------------------------------------------------------------


@app.get("/api/alerts")
def get_alerts():
    """Return all alerts ordered by timestamp descending."""
    session = get_session()
    try:
        alerts = session.query(Alert).order_by(desc(Alert.timestamp)).all()
        return [
            {
                "id": a.id,
                "alert_type": a.alert_type,
                "message": a.message,
                "is_resolved": a.is_resolved,
                "timestamp": a.timestamp.isoformat() if a.timestamp else None,
            }
            for a in alerts
        ]
    finally:
        session.close()


@app.post("/api/alerts/resolve/{alert_id}")
def resolve_alert(alert_id: int):
    """Mark an alert as resolved and recalculate trust score."""
    session = get_session()
    try:
        alert = session.query(Alert).filter_by(id=alert_id).first()
        if not alert:
            raise HTTPException(status_code=404, detail="Alert not found")

        alert.is_resolved = True
        session.flush()

        trust_score, status = recalculate_trust_score(session, alert.restaurant_id)

        return {
            "message": "Alert resolved",
            "trust_score": trust_score,
            "status": status,
        }
    finally:
        session.close()


# ---------------------------------------------------------------------------
# Reset
# ---------------------------------------------------------------------------


@app.post("/api/restaurant/reset")
def reset_restaurant():
    """Delete all data and re-seed the database."""
    session = get_session()
    try:
        # Delete in dependency order
        session.query(Alert).delete()
        session.query(Review).delete()
        session.query(LabReport).delete()
        session.query(Audit).delete()
        session.query(SensorData).delete()
        session.query(Restaurant).delete()
        session.commit()

        seed_database(session)

        return {"message": "Restaurant data reset to baseline successfully"}
    finally:
        session.close()


# ===========================================================================
# Frontend Serving (production build)
# ===========================================================================

# Mount frontend assets if the build directory exists
if os.path.isdir(os.path.join(_FRONTEND_DIST, "assets")):
    app.mount(
        "/assets",
        StaticFiles(directory=os.path.join(_FRONTEND_DIST, "assets")),
        name="frontend-assets",
    )


@app.get("/")
def serve_frontend_index():
    """Serve the frontend SPA index.html for the root route."""
    index_path = os.path.join(_FRONTEND_DIST, "index.html")
    if os.path.isfile(index_path):
        return FileResponse(index_path)
    return {"message": "JPureva API is running. Frontend not built yet."}


@app.get("/{full_path:path}")
def serve_frontend_spa(full_path: str):
    """
    SPA history fallback so deep links such as /badge/2 (the URL encoded in a
    venue's QR code) resolve to index.html and are routed client-side.

    Registered last, so the /api/* routes above always win.
    """
    if full_path.startswith("api/"):
        raise HTTPException(status_code=404, detail="Not found")

    # Serve a real file if one exists (favicon, vite.svg, …)
    candidate = os.path.normpath(os.path.join(_FRONTEND_DIST, full_path))
    if candidate.startswith(_FRONTEND_DIST) and os.path.isfile(candidate):
        return FileResponse(candidate)

    index_path = os.path.join(_FRONTEND_DIST, "index.html")
    if os.path.isfile(index_path):
        return FileResponse(index_path)
    raise HTTPException(status_code=404, detail="Frontend not built yet")


# ===========================================================================
# Main entry point
# ===========================================================================

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000)
