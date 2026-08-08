"""
JPureva Food Safety Platform — AI Engine
Pure-Python modules for NLP risk scanning, sentiment classification,
fake-review bot detection, spoilage probability, risk prediction,
and trust-score calculation. No external ML dependencies.
"""

import math
import re
from collections import defaultdict
from datetime import timedelta


# ===========================================================================
# Module 1 — NLP Keyword Risk Scanner
# ===========================================================================

# Ordered from highest risk to lowest so the first match wins on equal scores,
# but we ultimately return the MAX across all patterns.
_RISK_PATTERNS: list[tuple[re.Pattern, float]] = [
    (re.compile(r"food\s*poisoning", re.IGNORECASE), 95.0),
    (re.compile(r"cockroach", re.IGNORECASE), 90.0),
    (re.compile(r"lizard", re.IGNORECASE), 95.0),
    (re.compile(r"diarrhoea|diarrhea", re.IGNORECASE), 90.0),
    (re.compile(r"vomiting", re.IGNORECASE), 85.0),
    (re.compile(r"stomach\s*(ache|pain|upset)", re.IGNORECASE), 80.0),
    (re.compile(r"expired", re.IGNORECASE), 80.0),
    (re.compile(r"spoiled|rotten|stale", re.IGNORECASE), 75.0),
    (re.compile(r"dirty|unhygienic|filthy", re.IGNORECASE), 70.0),
    (re.compile(r"oil\s*reused", re.IGNORECASE), 70.0),
    (re.compile(r"sick", re.IGNORECASE), 60.0),
    (re.compile(r"insect|bug|fly", re.IGNORECASE), 50.0),
    (re.compile(r"smell|odor|stink", re.IGNORECASE), 50.0),
    (re.compile(r"hair", re.IGNORECASE), 40.0),
]


def analyze_nlp_risk(text: str) -> float:
    """
    Scan *text* against 14 food-safety keyword/regex patterns.
    Returns the **maximum** risk score found, or 0.0 if nothing matches.
    """
    max_score = 0.0
    for pattern, score in _RISK_PATTERNS:
        if pattern.search(text):
            max_score = max(max_score, score)
    return max_score


# ===========================================================================
# Module 2 — Sentiment Classifier
# ===========================================================================

_POSITIVE_WORDS = {
    "great", "awesome", "amazing", "delicious", "tasty", "clean", "hygienic",
    "fresh", "excellent", "wonderful", "love", "best", "perfect", "fantastic",
    "good", "nice", "friendly", "recommend", "happy", "satisfied",
}

_NEGATIVE_WORDS = {
    "bad", "terrible", "worst", "horrible", "dirty", "stale", "sick",
    "poisoning", "disgusting", "awful", "poor", "rude", "cold", "slow",
    "inedible", "rotten", "cockroach", "vomit", "diarrhea", "unhygienic",
}

_SAFETY_OVERRIDES = {"poisoning", "sick", "vomit", "cockroach"}


def analyze_sentiment(text: str, risk_score: float = 0.0) -> str:
    """
    Classify *text* as ``'Positive'``, ``'Negative'``, or ``'Neutral'``.

    Safety-critical keywords force Negative regardless of other signals.
    A risk_score > 30 also forces Negative.
    """
    words = set(re.findall(r"[a-z]+", text.lower()))

    # Safety override — certain words always mean Negative
    if words & _SAFETY_OVERRIDES:
        return "Negative"

    # Risk override
    if risk_score > 30:
        return "Negative"

    pos_count = len(words & _POSITIVE_WORDS)
    neg_count = len(words & _NEGATIVE_WORDS)

    if pos_count > neg_count:
        return "Positive"
    if neg_count > pos_count:
        return "Negative"
    return "Neutral"


# ===========================================================================
# Module 3 — Fake Review Bot Detector
# ===========================================================================


def detect_fake_reviews(reviews: list[dict]) -> list[dict]:
    """
    Flag coordinated/bot reviews based on temporal clustering and duplicate text.

    Rules
    -----
    1. Group reviews into 10-minute windows.
    2. If any window contains ≥ 5 reviews, check for text duplicates.
       If ≥ 2 reviews share identical text (case-insensitive, stripped) →
       mark **all** reviews in that window as fake.
    3. If any window contains ≥ 8 reviews → mark all as fake (velocity spike).

    Parameters
    ----------
    reviews : list[dict]
        Each dict must contain ``'text'`` (str), ``'timestamp'`` (datetime),
        and ``'author'`` (str). An ``'is_fake'`` key will be added/updated.

    Returns
    -------
    list[dict]
        The same list with ``'is_fake'`` flags updated in-place.
    """
    if not reviews:
        return reviews

    # Ensure every review has an is_fake field
    for r in reviews:
        r.setdefault("is_fake", False)

    # Sort by timestamp
    sorted_reviews = sorted(reviews, key=lambda r: r["timestamp"])

    # Build 10-minute windows using a sliding-window approach
    window_start_idx = 0
    n = len(sorted_reviews)

    for i in range(n):
        # Advance window_start_idx so all reviews in [window_start_idx, i]
        # are within 10 minutes of each other (anchored at sorted_reviews[i]).
        while (sorted_reviews[i]["timestamp"] - sorted_reviews[window_start_idx]["timestamp"]) > timedelta(minutes=10):
            window_start_idx += 1

        window = sorted_reviews[window_start_idx: i + 1]
        window_size = len(window)

        # Rule 3 — velocity spike
        if window_size >= 8:
            for r in window:
                r["is_fake"] = True
            continue

        # Rule 1 & 2 — duplicate text check in windows ≥ 5
        if window_size >= 5:
            text_counts: dict[str, int] = defaultdict(int)
            for r in window:
                text_counts[r["text"].strip().lower()] += 1

            has_duplicates = any(c >= 2 for c in text_counts.values())
            if has_duplicates:
                for r in window:
                    r["is_fake"] = True

    return reviews


# ===========================================================================
# Module 4 — Spoilage Probability Calculator
# ===========================================================================


def calculate_spoilage_probability(temp_readings: list[dict]) -> float:
    """
    Estimate the probability (0–100 %) that stored food has spoiled.

    Parameters
    ----------
    temp_readings : list[dict]
        Each dict has ``'temperature'`` (°C, float) and ``'duration'`` (minutes, float).

    Uses a simplified microbial growth model:
        growth_rate = 0.00116 × 2^((T − 5) / 5)
    accumulated over every reading above 5 °C.
    """
    total_spoilage_factor = 0.0

    for reading in temp_readings:
        temp = reading["temperature"]
        duration = reading["duration"]

        if temp > 5.0:
            growth_rate = 0.00116 * (2 ** ((temp - 5.0) / 5.0))
            total_spoilage_factor += growth_rate * duration

    if total_spoilage_factor == 0.0:
        return 0.0

    probability = (1 - math.exp(-total_spoilage_factor)) * 100.0
    return max(0.0, min(100.0, probability))


# ===========================================================================
# Module 5 — Risk Predictor
# ===========================================================================


def predict_risk_level(
    sensor_compliance: float,
    lab_compliance: float,
    audit_score: float,
    avg_review_risk: float,
) -> str:
    """
    Return ``'HIGH'``, ``'MEDIUM'``, or ``'LOW'`` based on compliance metrics.
    """
    # HIGH thresholds
    if (sensor_compliance < 60 or lab_compliance < 60
            or audit_score < 50 or avg_review_risk > 70):
        return "HIGH"

    # MEDIUM thresholds
    if (sensor_compliance < 80 or lab_compliance < 80
            or audit_score < 75 or avg_review_risk > 30):
        return "MEDIUM"

    return "LOW"


# ===========================================================================
# Module 6 — Trust Score Engine
# ===========================================================================


def calculate_iot_compliance(sensor_data: dict) -> float:
    """
    Compute IoT sensor compliance (0–100) from a sensor reading dict.

    Expected keys: ``freezer_temp``, ``water_tds``, ``humidity``,
    ``soap_uses``, ``door_open_duration``, ``smoke_level``, ``air_quality``.

    The two gas channels default to 0 ppm (a clean reading) so payloads from
    firmware without MQ-2/MQ-135 modules fitted score exactly as before.
    """
    temp = sensor_data.get("freezer_temp", 0.0)
    tds = sensor_data.get("water_tds", 0.0)
    hum = sensor_data.get("humidity", 0.0)
    uses = sensor_data.get("soap_uses", 0)
    dur = sensor_data.get("door_open_duration", 0)
    smoke = sensor_data.get("smoke_level", 0.0)
    air = sensor_data.get("air_quality", 0.0)

    # Temperature score
    if temp <= 0:
        temp_score = 100.0
    else:
        temp_score = max(0.0, 100.0 - (temp / 10.0) * 100.0)

    # TDS score
    if tds <= 100:
        tds_score = 100.0
    else:
        tds_score = max(0.0, 100.0 - ((tds - 100) / 50.0) * 100.0)

    # Humidity score
    if hum <= 80:
        humidity_score = 100.0
    else:
        humidity_score = max(0.0, 100.0 - ((hum - 80) / 20.0) * 100.0)

    # Soap usage score
    if uses >= 10:
        soap_score = 100.0
    else:
        soap_score = (uses / 10.0) * 100.0

    # Door open duration score
    if dur <= 5:
        door_score = 100.0
    else:
        door_score = max(0.0, 100.0 - ((dur - 5) / 40.0) * 100.0)

    # MQ-2 smoke / combustible gas score — safe below 300 ppm
    if smoke <= 300:
        smoke_score = 100.0
    else:
        smoke_score = max(0.0, 100.0 - ((smoke - 300) / 500.0) * 100.0)

    # MQ-135 air quality score — safe below 150 ppm
    if air <= 150:
        air_score = 100.0
    else:
        air_score = max(0.0, 100.0 - ((air - 150) / 250.0) * 100.0)

    return (
        temp_score
        + tds_score
        + humidity_score
        + soap_score
        + door_score
        + smoke_score
        + air_score
    ) / 7.0


def calculate_trust_score(
    audit_score: float,
    lab_data: dict,
    sensor_data: dict,
    ai_score: dict,
    alerts: list[dict],
) -> tuple[float, str]:
    """
    Compute the composite JPureva Trust Score and status label.

    Parameters
    ----------
    audit_score : float
        Latest FSSAI / internal audit score (0–100).
    lab_data : dict
        Keys: ``tpm_oil_percentage`` (float), ``ecoli_detected`` (bool).
    sensor_data : dict
        Keys: ``freezer_temp``, ``water_tds``, ``humidity``,
        ``soap_uses``, ``door_open_duration``.
    ai_score : dict
        Keys: ``avg_review_risk`` (float), ``negative_review_ratio`` (float 0–1).
    alerts : list[dict]
        List of alert dicts (used for penalty context; currently reserved).

    Returns
    -------
    tuple[float, str]
        ``(trust_score, status)`` where status ∈ {GREEN, YELLOW, RED}.
    """
    tpm = lab_data.get("tpm_oil_percentage", 0.0)
    ecoli = lab_data.get("ecoli_detected", False)
    temp = sensor_data.get("freezer_temp", 0.0)
    tds = sensor_data.get("water_tds", 0.0)
    dur = sensor_data.get("door_open_duration", 0)

    # ------------------------------------------------------------------
    # Step 1 — Critical Checkpoints (instant fail → 0.0 / RED)
    # ------------------------------------------------------------------
    if tds > 150:
        return (0.0, "RED")
    if ecoli:
        return (0.0, "RED")
    if temp > 5 and dur > 15:
        return (0.0, "RED")
    if tpm >= 25:
        return (0.0, "RED")

    # ------------------------------------------------------------------
    # Step 2 — IoT Sensor Compliance
    # ------------------------------------------------------------------
    iot_compliance = calculate_iot_compliance(sensor_data)

    # ------------------------------------------------------------------
    # Step 3 — Lab Compliance
    # ------------------------------------------------------------------
    if ecoli:
        lab_compliance = 0.0
    else:
        if tpm < 15:
            lab_compliance = 100.0
        elif tpm < 20:
            lab_compliance = 70.0
        elif tpm < 25:
            lab_compliance = 40.0
        else:
            lab_compliance = 0.0

    # ------------------------------------------------------------------
    # Step 4 — AI Compliance
    # ------------------------------------------------------------------
    avg_risk = ai_score.get("avg_review_risk", 0.0)
    neg_ratio = ai_score.get("negative_review_ratio", 0.0)

    ai_compliance = 100.0 - (avg_risk * 0.5) - (neg_ratio * 30.0)
    ai_compliance = max(0.0, min(100.0, ai_compliance))

    # ------------------------------------------------------------------
    # Step 5 — Weighted Formula
    # ------------------------------------------------------------------
    final = (
        audit_score * 0.35
        + lab_compliance * 0.30
        + iot_compliance * 0.20
        + ai_compliance * 0.15
    )
    final = round(final, 2)

    # ------------------------------------------------------------------
    # Step 6 — Status
    # ------------------------------------------------------------------
    if final >= 80:
        status = "GREEN"
    elif final >= 50:
        status = "YELLOW"
    else:
        status = "RED"

    return (final, status)
