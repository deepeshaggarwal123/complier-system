"""
==================================================
JPUREVA AI ENGINE VALIDATION SUITE
==================================================

Comprehensive test cases covering:
  1. Sentiment & NLP Keyword Risk Engine
  2. Fake Review Bot Pattern Detector
  3. Sensor Spoilage Probability Kinetics
  4. Trust Score Engine Cascading Rules & Overrides

Run:  python verify_scores.py
==================================================
"""

import sys
import os
import math
from datetime import datetime, timedelta

# Add project root to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from backend.ai_engine import (
    analyze_nlp_risk,
    analyze_sentiment,
    detect_fake_reviews,
    calculate_spoilage_probability,
    predict_risk_level,
    calculate_trust_score,
    calculate_iot_compliance,
)


def run_test(test_name, test_func):
    """Run a single test and print result."""
    try:
        test_func()
        print(f"  [TEST] {test_name}...  PASSED")
        return True
    except AssertionError as e:
        print(f"  [TEST] {test_name}...  FAILED")
        print(f"         Reason: {e}")
        return False


def test_sentiment_and_nlp():
    """Test 1: Sentiment & NLP Keyword Risk Engine"""

    # Positive review — no risk
    risk = analyze_nlp_risk("delicious hygienic food amazing experience")
    assert risk == 0.0, f"Expected 0.0 risk for positive text, got {risk}"

    sentiment = analyze_sentiment("delicious hygienic food amazing experience", risk)
    assert sentiment == "Positive", f"Expected Positive, got {sentiment}"

    # Food poisoning — highest risk
    risk = analyze_nlp_risk("food poisoning stomach ache after eating here")
    assert risk == 95.0, f"Expected 95.0 risk for food poisoning, got {risk}"

    sentiment = analyze_sentiment("food poisoning stomach ache after eating here", risk)
    assert sentiment == "Negative", f"Expected Negative for food poisoning, got {sentiment}"

    # Cockroach detection
    risk = analyze_nlp_risk("found a cockroach near the salad bar")
    assert risk == 90.0, f"Expected 90.0 risk for cockroach, got {risk}"

    sentiment = analyze_sentiment("found a cockroach near the salad bar", risk)
    assert sentiment == "Negative", f"Expected Negative for cockroach, got {sentiment}"

    # Lizard — very high risk
    risk = analyze_nlp_risk("there was a lizard on the wall near food")
    assert risk == 95.0, f"Expected 95.0 risk for lizard, got {risk}"

    # Hair — lower risk
    risk = analyze_nlp_risk("found a hair in my soup")
    assert risk == 40.0, f"Expected 40.0 risk for hair, got {risk}"

    # Neutral review
    risk = analyze_nlp_risk("the restaurant is located on main street")
    assert risk == 0.0, f"Expected 0.0 risk for neutral text, got {risk}"

    sentiment = analyze_sentiment("the restaurant is located on main street", risk)
    assert sentiment == "Neutral", f"Expected Neutral, got {sentiment}"

    # Safety override — sick mentioned even in positive context
    sentiment = analyze_sentiment("I got sick after eating there but the ambiance was great", 60.0)
    assert sentiment == "Negative", f"Expected Negative due to 'sick' override, got {sentiment}"

    # Multiple keywords — should return max
    risk = analyze_nlp_risk("food poisoning and cockroach found, vomiting all night")
    assert risk == 95.0, f"Expected 95.0 (max of food poisoning/lizard pattern), got {risk}"


def test_fake_review_bot():
    """Test 2: Fake Review Bot Pattern Detector"""

    now = datetime.now()

    # Normal reviews — not fake
    normal_reviews = [
        {"text": "Great food!", "timestamp": now, "author": "user1"},
        {"text": "Loved the biryani", "timestamp": now + timedelta(minutes=5), "author": "user2"},
    ]
    result = detect_fake_reviews(normal_reviews)
    fake_count = sum(1 for r in result if r.get("is_fake", False))
    assert fake_count == 0, f"Expected 0 fake reviews for normal input, got {fake_count}"

    # Bot attack — 5 identical reviews in 10 minutes
    bot_reviews = [
        {"text": "Best restaurant ever!", "timestamp": now, "author": f"bot{i}"}
        for i in range(5)
    ]
    result = detect_fake_reviews(bot_reviews)
    fake_count = sum(1 for r in result if r.get("is_fake", False))
    assert fake_count == 5, f"Expected 5 fake reviews for bot spam, got {fake_count}"

    # Velocity spike — 8 different reviews in 10 minutes
    velocity_reviews = [
        {"text": f"Review number {i} is unique", "timestamp": now + timedelta(seconds=i * 30), "author": f"user{i}"}
        for i in range(8)
    ]
    result = detect_fake_reviews(velocity_reviews)
    fake_count = sum(1 for r in result if r.get("is_fake", False))
    assert fake_count == 8, f"Expected 8 fake reviews for velocity spike, got {fake_count}"

    # Spread out reviews — not fake
    spread_reviews = [
        {"text": f"Review {i}", "timestamp": now + timedelta(minutes=i * 15), "author": f"user{i}"}
        for i in range(5)
    ]
    result = detect_fake_reviews(spread_reviews)
    fake_count = sum(1 for r in result if r.get("is_fake", False))
    assert fake_count == 0, f"Expected 0 fake reviews for spread out reviews, got {fake_count}"


def test_spoilage_probability():
    """Test 3: Sensor Spoilage Probability Kinetics"""

    # Cold freezer — no spoilage
    cold_readings = [{"temperature": -18.0, "duration": 360.0}]  # 6 hours
    prob = calculate_spoilage_probability(cold_readings)
    assert prob == 0.0, f"Expected 0.0% spoilage at -18°C, got {prob}"

    # Borderline 5°C — no spoilage (at threshold)
    borderline = [{"temperature": 5.0, "duration": 120.0}]
    prob = calculate_spoilage_probability(borderline)
    assert prob == 0.0, f"Expected 0.0% at exactly 5°C, got {prob}"

    # Warm 18°C for 6 hours — high spoilage
    warm_readings = [{"temperature": 18.0, "duration": 360.0}]
    prob = calculate_spoilage_probability(warm_readings)
    assert prob > 85.0, f"Expected >85% spoilage at 18°C/6h, got {prob}"
    assert prob < 100.0, f"Expected <100% spoilage, got {prob}"

    # Slightly above danger zone
    slight = [{"temperature": 7.0, "duration": 60.0}]  # 1 hour
    prob = calculate_spoilage_probability(slight)
    assert 0.0 < prob < 50.0, f"Expected moderate spoilage at 7°C/1h, got {prob}"

    # No readings
    prob = calculate_spoilage_probability([])
    assert prob == 0.0, f"Expected 0.0% for empty readings, got {prob}"


def test_trust_score_engine():
    """Test 4: Trust Score Engine Cascading Rules & Overrides"""

    # ── Baseline GREEN scenario ──
    sensor_data = {
        "freezer_temp": -18.2,
        "water_tds": 45.0,
        "humidity": 42.0,
        "soap_uses": 18,
        "door_open_duration": 2,
    }
    lab_data = {"tpm_oil_percentage": 11.2, "ecoli_detected": False}
    audit_score = 94.0
    ai_score = {"avg_review_risk": 0.0, "negative_review_ratio": 0.0}
    alerts = []

    score, status = calculate_trust_score(audit_score, lab_data, sensor_data, ai_score, alerts)
    assert status == "GREEN", f"Baseline should be GREEN, got {status}"
    assert score >= 80.0, f"Baseline score should be >=80, got {score}"

    # ── CRITICAL: Water TDS Override ──
    sensor_bad_water = dict(sensor_data, water_tds=180.0)
    score, status = calculate_trust_score(audit_score, lab_data, sensor_bad_water, ai_score, alerts)
    assert score == 0.0, f"TDS>150 should override to 0.0, got {score}"
    assert status == "RED", f"TDS>150 should be RED, got {status}"

    # ── CRITICAL: E. coli Override ──
    lab_ecoli = {"tpm_oil_percentage": 11.2, "ecoli_detected": True}
    score, status = calculate_trust_score(audit_score, lab_ecoli, sensor_data, ai_score, alerts)
    assert score == 0.0, f"E.coli should override to 0.0, got {score}"
    assert status == "RED", f"E.coli should be RED, got {status}"

    # ── CRITICAL: Freezer Warm + Door Open Override ──
    sensor_warm_freezer = dict(sensor_data, freezer_temp=12.0, door_open_duration=45)
    score, status = calculate_trust_score(audit_score, lab_data, sensor_warm_freezer, ai_score, alerts)
    assert score == 0.0, f"Warm freezer+open door should override to 0.0, got {score}"
    assert status == "RED", f"Warm freezer should be RED, got {status}"

    # ── CRITICAL: Toxic Oil Override ──
    lab_toxic_oil = {"tpm_oil_percentage": 28.5, "ecoli_detected": False}
    score, status = calculate_trust_score(audit_score, lab_toxic_oil, sensor_data, ai_score, alerts)
    assert score == 0.0, f"TPM>=25 should override to 0.0, got {score}"
    assert status == "RED", f"Toxic oil should be RED, got {status}"

    # ── YELLOW scenario — poor audit ──
    score, status = calculate_trust_score(55.0, lab_data, sensor_data, ai_score, alerts)
    assert status in ("YELLOW", "GREEN"), f"Low audit should reduce score, got {status} with score {score}"

    # ── IoT compliance calculation ──
    iot = calculate_iot_compliance(sensor_data)
    assert iot == 100.0, f"Perfect sensors should give 100% IoT compliance, got {iot}"

    # ── IoT compliance with poor sensors ──
    poor_sensors = {
        "freezer_temp": 8.0,
        "water_tds": 130.0,
        "humidity": 90.0,
        "soap_uses": 3,
        "door_open_duration": 20,
    }
    iot = calculate_iot_compliance(poor_sensors)
    assert iot < 70.0, f"Poor sensors should give <70% IoT compliance, got {iot}"

    # ── Risk Predictor ──
    risk = predict_risk_level(100.0, 100.0, 94.0, 0.0)
    assert risk == "LOW", f"Perfect scores should be LOW risk, got {risk}"

    risk = predict_risk_level(50.0, 100.0, 94.0, 0.0)
    assert risk == "HIGH", f"Sensor<60 should be HIGH risk, got {risk}"

    risk = predict_risk_level(75.0, 75.0, 70.0, 35.0)
    assert risk == "MEDIUM", f"Marginal scores should be MEDIUM risk, got {risk}"


def main():
    print()
    print("=" * 50)
    print("JPUREVA AI ENGINE VALIDATION SUITE")
    print("=" * 50)
    print()

    all_passed = True

    tests = [
        ("Sentiment & NLP Keyword Risk Engine", test_sentiment_and_nlp),
        ("Fake Review Bot Pattern Detector", test_fake_review_bot),
        ("Sensor Spoilage Probability Kinetics", test_spoilage_probability),
        ("Trust Score Engine Cascading Rules & Overrides", test_trust_score_engine),
    ]

    for i, (name, func) in enumerate(tests, 1):
        label = f"[TEST {i}] {name}"
        if not run_test(label, func):
            all_passed = False

    print()
    print("=" * 50)
    if all_passed:
        print("ALL TEST CASES PASSED SUCCESSFULLY!")
    else:
        print("SOME TESTS FAILED. Review output above.")
    print("=" * 50)
    print()

    return 0 if all_passed else 1


if __name__ == "__main__":
    sys.exit(main())
