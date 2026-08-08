"""
JPureva Food Safety Platform — Database Layer
SQLAlchemy ORM models, engine/session factories, table initialization, and seed data.
Uses SQLite stored at the project root (jpureva.db).
"""

import json
import os
from datetime import datetime, timedelta, timezone

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    create_engine,
)
from sqlalchemy.orm import declarative_base, relationship, sessionmaker

from backend.ai_engine import analyze_nlp_risk, analyze_sentiment

# ---------------------------------------------------------------------------
# Database path — project root is one level above this package
# ---------------------------------------------------------------------------
_PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_DB_PATH = os.path.join(_PROJECT_ROOT, "jpureva.db")
_DATABASE_URL = f"sqlite:///{_DB_PATH}"

Base = declarative_base()


# ===========================================================================
# ORM Models
# ===========================================================================


class Restaurant(Base):
    """Core entity representing a monitored restaurant."""

    __tablename__ = "restaurants"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(255), nullable=False)
    trust_score = Column(Float, default=95.5)
    status = Column(String(10), default="GREEN")
    details = Column(Text, nullable=True)
    cuisine = Column(String(120), nullable=True)
    area = Column(String(120), nullable=True)
    fssai_licence = Column(String(40), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc),
                        onupdate=lambda: datetime.now(timezone.utc))

    # Relationships
    sensor_data = relationship("SensorData", back_populates="restaurant", cascade="all, delete-orphan")
    reviews = relationship("Review", back_populates="restaurant", cascade="all, delete-orphan")
    audits = relationship("Audit", back_populates="restaurant", cascade="all, delete-orphan")
    lab_reports = relationship("LabReport", back_populates="restaurant", cascade="all, delete-orphan")
    alerts = relationship("Alert", back_populates="restaurant", cascade="all, delete-orphan")


class SensorData(Base):
    """IoT sensor telemetry from a restaurant."""

    __tablename__ = "sensor_data"

    id = Column(Integer, primary_key=True, autoincrement=True)
    restaurant_id = Column(Integer, ForeignKey("restaurants.id"), nullable=False)
    freezer_temp = Column(Float, nullable=False)
    water_tds = Column(Float, nullable=False)
    humidity = Column(Float, nullable=False)
    soap_uses = Column(Integer, nullable=False)
    door_open_duration = Column(Integer, nullable=False)
    # MQ-2: combustible gas / smoke (ppm). MQ-135: ammonia, CO2 & spoilage
    # off-gassing (ppm). Both default to a safe reading so historical rows and
    # firmware that predates these sensors keep scoring correctly.
    smoke_level = Column(Float, default=0.0)
    air_quality = Column(Float, default=0.0)
    pos_orders = Column(Integer, default=100)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    restaurant = relationship("Restaurant", back_populates="sensor_data")


class Review(Base):
    """Customer review with NLP-derived fields."""

    __tablename__ = "reviews"

    id = Column(Integer, primary_key=True, autoincrement=True)
    restaurant_id = Column(Integer, ForeignKey("restaurants.id"), nullable=False)
    author = Column(String(255), nullable=False)
    text = Column(Text, nullable=False)
    source = Column(String(100), nullable=True)
    sentiment = Column(String(20), nullable=True)
    risk_score = Column(Float, default=0.0)
    is_fake = Column(Boolean, default=False)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    restaurant = relationship("Restaurant", back_populates="reviews")


class Audit(Base):
    """FSSAI / internal audit results."""

    __tablename__ = "audits"

    id = Column(Integer, primary_key=True, autoincrement=True)
    restaurant_id = Column(Integer, ForeignKey("restaurants.id"), nullable=False)
    score = Column(Float, nullable=False)
    compliance_details = Column(Text, nullable=True)  # stored as JSON string
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    restaurant = relationship("Restaurant", back_populates="audits")


class LabReport(Base):
    """Laboratory testing results (oil TPM, E. coli, etc.)."""

    __tablename__ = "lab_reports"

    id = Column(Integer, primary_key=True, autoincrement=True)
    restaurant_id = Column(Integer, ForeignKey("restaurants.id"), nullable=False)
    tpm_oil_percentage = Column(Float, nullable=False)
    ecoli_detected = Column(Boolean, default=False)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    restaurant = relationship("Restaurant", back_populates="lab_reports")


class Alert(Base):
    """System-generated alerts (CRITICAL / WARNING)."""

    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, autoincrement=True)
    restaurant_id = Column(Integer, ForeignKey("restaurants.id"), nullable=False)
    alert_type = Column(String(20), nullable=False)  # CRITICAL or WARNING
    message = Column(Text, nullable=False)
    is_resolved = Column(Boolean, default=False)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    restaurant = relationship("Restaurant", back_populates="alerts")


# ===========================================================================
# Engine & Session Factories
# ===========================================================================


def get_engine():
    """Return a SQLAlchemy engine connected to the SQLite database."""
    return create_engine(_DATABASE_URL, connect_args={"check_same_thread": False}, echo=False)


def get_session():
    """Return a new SQLAlchemy session bound to the default engine."""
    engine = get_engine()
    Session = sessionmaker(bind=engine)
    return Session()


# Columns added after the first release. SQLAlchemy's create_all() only
# creates missing *tables*, so an existing jpureva.db needs these patched in.
_ADDED_COLUMNS = {
    "sensor_data": {
        "smoke_level": "FLOAT DEFAULT 0.0",
        "air_quality": "FLOAT DEFAULT 0.0",
    },
    "restaurants": {
        "cuisine": "VARCHAR(120)",
        "area": "VARCHAR(120)",
        "fssai_licence": "VARCHAR(40)",
    },
}


def _migrate(engine):
    """Add any columns missing from an already-created database."""
    with engine.begin() as conn:
        for table, columns in _ADDED_COLUMNS.items():
            existing = {row[1] for row in conn.exec_driver_sql(f"PRAGMA table_info({table})")}
            if not existing:
                continue  # table not created yet — create_all handles it
            for name, ddl in columns.items():
                if name not in existing:
                    conn.exec_driver_sql(f"ALTER TABLE {table} ADD COLUMN {name} {ddl}")


def init_db():
    """Create all tables if they do not already exist, then apply migrations."""
    engine = get_engine()
    Base.metadata.create_all(engine)
    _migrate(engine)


# ===========================================================================
# Seed Data
# ===========================================================================


# ---------------------------------------------------------------------------
# Demo venues — one per badge colour so the QR flow can be shown end-to-end.
# `sensor_history` values are oldest-first and become the telemetry trace.
# ---------------------------------------------------------------------------

_SEED_VENUES = [
    {
        "name": "Sapphire Grill & Kitchen",
        "cuisine": "Continental fine dining",
        "area": "MG Road, Bengaluru",
        "fssai_licence": "11223344556677",
        "details": (
            "Fine-dining restaurant with premium hygiene standards. Capacity of 120 "
            "guests, farm-to-table sourcing and rigorous food safety protocols."
        ),
        "audit": 94.0,
        "checklist": {
            "pest_control": True,
            "hygiene_training": True,
            "waste_management": True,
            "cross_contamination_prevention": True,
        },
        "lab": {"tpm": 11.2, "ecoli": False},
        "sensor_history": [
            (-18.6, 44.0, 41.0, 16, 2, 35.0, 88.0),
            (-18.4, 45.0, 42.0, 17, 1, 37.0, 90.0),
            (-18.2, 45.0, 42.0, 18, 2, 38.0, 92.0),
        ],
        "reviews": [
            ("Priya M.", "Absolutely delicious food and the kitchen was spotless. Highly recommend!", "Google"),
            ("Rahul K.", "Great ambiance, fresh ingredients, and excellent service. Love this place!", "Zomato"),
            ("Ananya S.", "Best fine-dining experience in the city. Clean, hygienic and the staff is wonderful.", "Swiggy"),
        ],
    },
    {
        "name": "Spice Route Family Diner",
        "cuisine": "North Indian · Mughlai",
        "area": "Sector 18, Noida",
        "fssai_licence": "22334455667788",
        "details": (
            "High-volume family diner seating 90. Strong footfall at weekends, which "
            "puts the handwash and extraction systems under sustained load."
        ),
        "audit": 68.0,
        "checklist": {
            "pest_control": True,
            "hygiene_training": False,
            "waste_management": True,
            "cross_contamination_prevention": False,
        },
        "lab": {"tpm": 21.5, "ecoli": False},
        "sensor_history": [
            (-4.0, 92.0, 79.0, 11, 6, 210.0, 140.0),
            (-1.5, 104.0, 83.0, 9, 9, 290.0, 165.0),
            (1.5, 118.0, 86.0, 7, 12, 340.0, 182.0),
        ],
        "reviews": [
            ("Vikram T.", "Food was tasty but the washroom was dirty and there was a strong smell near the kitchen.", "Zomato"),
            ("Neha B.", "Decent biryani, good portions. Service was slow though.", "Google"),
            ("Imran Q.", "Found a hair in my curry. Not great.", "Swiggy"),
        ],
    },
    {
        "name": "Urban Tandoor Express",
        "cuisine": "Quick service · Tandoor",
        "area": "Andheri West, Mumbai",
        "fssai_licence": "33445566778899",
        "details": (
            "Cloud-kitchen style express counter. Currently flagged after the RO unit "
            "failed a routine check and the freezer was left open during a delivery rush."
        ),
        "audit": 52.0,
        "checklist": {
            "pest_control": False,
            "hygiene_training": False,
            "waste_management": True,
            "cross_contamination_prevention": False,
        },
        "lab": {"tpm": 23.8, "ecoli": False},
        # water_tds > 150 → instant RED override
        "sensor_history": [
            (2.0, 130.0, 84.0, 6, 14, 260.0, 220.0),
            (6.5, 158.0, 88.0, 4, 19, 380.0, 310.0),
            (9.0, 175.0, 91.0, 3, 24, 420.0, 365.0),
        ],
        "reviews": [
            ("Sanjay P.", "Got food poisoning after ordering from here. Stomach ache all night.", "Swiggy"),
            ("Meera D.", "Saw a cockroach near the counter. Absolutely unhygienic.", "Google"),
            ("Arjun R.", "Oil looked reused and the paneer smelled stale.", "Zomato"),
        ],
    },
    {
        "name": "Green Leaf Vegan Cafe",
        "cuisine": "Vegan · Salads & bowls",
        "area": "Koregaon Park, Pune",
        "fssai_licence": "44556677889900",
        "details": (
            "Small-format 40-cover vegan cafe. No deep frying on premises, which keeps "
            "oil TPM near zero and the extraction load low."
        ),
        "audit": 89.0,
        "checklist": {
            "pest_control": True,
            "hygiene_training": True,
            "waste_management": True,
            "cross_contamination_prevention": True,
        },
        "lab": {"tpm": 4.1, "ecoli": False},
        "sensor_history": [
            (-15.0, 30.0, 48.0, 13, 3, 20.0, 70.0),
            (-16.2, 32.0, 46.0, 14, 2, 22.0, 68.0),
            (-16.8, 31.0, 45.0, 15, 1, 21.0, 66.0),
        ],
        "reviews": [
            ("Kavya N.", "Fresh, clean and genuinely tasty. The kitchen is open to view which I love.", "Google"),
            ("Dev S.", "Great smoothie bowls and very hygienic setup.", "Zomato"),
        ],
    },
]


def seed_database(session):
    """
    Populate the database with the four demo venues.
    Call only when the restaurant table is empty.
    """
    now = datetime.now(timezone.utc)

    for venue in _SEED_VENUES:
        restaurant = Restaurant(
            name=venue["name"],
            trust_score=0.0,  # recalculated by the API on first request
            status="GREEN",
            details=venue["details"],
            cuisine=venue["cuisine"],
            area=venue["area"],
            fssai_licence=venue["fssai_licence"],
            created_at=now,
            updated_at=now,
        )
        session.add(restaurant)
        session.flush()  # populate restaurant.id

        history = venue["sensor_history"]
        for idx, (temp, tds, hum, soap, door, smoke, air) in enumerate(history):
            session.add(SensorData(
                restaurant_id=restaurant.id,
                freezer_temp=temp,
                water_tds=tds,
                humidity=hum,
                soap_uses=soap,
                door_open_duration=door,
                smoke_level=smoke,
                air_quality=air,
                pos_orders=100,
                # oldest first, spaced 10 minutes apart, newest at `now`
                timestamp=now - timedelta(minutes=10 * (len(history) - 1 - idx)),
            ))

        session.add(Audit(
            restaurant_id=restaurant.id,
            score=venue["audit"],
            compliance_details=json.dumps(venue["checklist"]),
            timestamp=now,
        ))

        session.add(LabReport(
            restaurant_id=restaurant.id,
            tpm_oil_percentage=venue["lab"]["tpm"],
            ecoli_detected=venue["lab"]["ecoli"],
            timestamp=now,
        ))

        reviews = venue["reviews"]
        for idx, (author, text, source) in enumerate(reviews):
            risk = analyze_nlp_risk(text)
            session.add(Review(
                restaurant_id=restaurant.id,
                author=author,
                text=text,
                source=source,
                sentiment=analyze_sentiment(text, risk),
                risk_score=risk,
                is_fake=False,
                timestamp=now - timedelta(hours=len(reviews) - idx),
            ))

    session.commit()
