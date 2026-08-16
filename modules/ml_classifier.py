"""
Safe Link Sentinel - ML-Enhanced Security Classifier

Trains a lightweight RandomForest model on synthetic data derived from
the rule engine's feature space. Produces calibrated risk probabilities
that are blended with the deterministic rule scores for a hybrid
AI + rules approach.

All arithmetic / logic is plain Python + numpy + sklearn — no external API.
"""

import math
import os
import pickle
import numpy as np

from sklearn.ensemble import RandomForestClassifier
from sklearn.calibration import CalibratedClassifierCV
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score

MODEL_PATH = os.path.join(os.path.dirname(__file__), "ml_model.pkl")
FEATURE_NAMES = [
    "num_findings",
    "total_weight",
    "max_weight",
    "avg_weight",
    "has_ip_host",
    "has_suspicious_tld",
    "has_url_shortener",
    "has_brand_impersonation",
    "has_excessive_subdomains",
    "has_credential_path",
    "has_at_symbol",
    "has_punycode",
    "has_excessive_hyphens",
    "has_no_https",
    "has_urgency_language",
    "has_generic_greeting",
    "has_prize_bait",
    "has_sensitive_data_request",
    "has_embedded_links",
    "message_length_score",
]


def _rule_present(findings: list, rule_name: str) -> int:
    return 1 if any(f.get("rule") == rule_name for f in findings) else 0


def extract_features(result: dict) -> np.ndarray:
    """Convert a rule-engine result dict into a fixed-length feature vector."""
    findings = result.get("findings", [])
    weights = [f.get("weight", 0) for f in findings]

    vec = [
        len(findings),
        sum(weights),
        max(weights) if weights else 0,
        (sum(weights) / len(weights)) if weights else 0,
        _rule_present(findings, "ip_as_host"),
        _rule_present(findings, "suspicious_tld"),
        _rule_present(findings, "url_shortener"),
        _rule_present(findings, "brand_impersonation"),
        _rule_present(findings, "excessive_subdomains"),
        _rule_present(findings, "credential_path"),
        _rule_present(findings, "at_symbol_trick"),
        _rule_present(findings, "punycode_domain"),
        _rule_present(findings, "excessive_hyphens"),
        _rule_present(findings, "no_https"),
        _rule_present(findings, "urgency_language"),
        _rule_present(findings, "generic_greeting"),
        _rule_present(findings, "prize_bait"),
        _rule_present(findings, "sensitive_data_request"),
        _rule_present(findings, "embedded_link_risk"),
        min(len(result.get("target", "")), 500) / 500.0,
    ]
    return np.array(vec, dtype=np.float64)


def _generate_synthetic_data(n_samples: int = 2000):
    """Generate realistic synthetic training data mimicking real phishing patterns."""
    rng = np.random.RandomState(42)
    X = []
    y = []

    for _ in range(n_samples):
        vec = np.zeros(len(FEATURE_NAMES), dtype=np.float64)
        num_rules = rng.poisson(2)
        vec[0] = num_rules  # num_findings
        weights = []

        rule_flags = [
            (1, 25, 0.08), (2, 15, 0.12), (3, 15, 0.10), (4, 30, 0.15),
            (5, 15, 0.08), (6, 10, 0.20), (7, 25, 0.05), (8, 20, 0.04),
            (9, 10, 0.06), (10, 10, 0.25), (11, 10, 0.12), (12, 20, 0.08),
            (13, 30, 0.06), (14, 10, 0.15), (15, 15, 0.08),
        ]
        for idx, weight, prob in rule_flags:
            if rng.random() < prob:
                vec[idx] = 1
                weights.append(weight)

        vec[1] = sum(weights)
        vec[2] = max(weights) if weights else 0
        vec[3] = (sum(weights) / len(weights)) if weights else 0
        vec[19] = rng.random()

        total_weight = sum(weights)
        noise = rng.normal(0, 5)
        adjusted = total_weight + noise

        if adjusted >= 55:
            label = 2  # malicious
        elif adjusted >= 20:
            label = 1  # suspicious
        else:
            label = 0  # safe

        X.append(vec)
        y.append(label)

    return np.array(X), np.array(y)


def _train_model():
    """Train a calibrated RandomForest on synthetic data and return both models."""
    X, y = _generate_synthetic_data(2000)
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    rf = RandomForestClassifier(
        n_estimators=120,
        max_depth=12,
        min_samples_leaf=4,
        class_weight="balanced",
        random_state=42,
        n_jobs=-1,
    )
    rf.fit(X_train, y_train)

    calibrator = CalibratedClassifierCV(rf, method="isotonic", cv=3)
    calibrator.fit(X_train, y_train)

    acc = accuracy_score(y_test, calibrator.predict(X_test))
    return rf, calibrator, acc


def _get_model():
    """Load cached model pair or train + cache on first call."""
    rf_path = MODEL_PATH.replace(".pkl", "_rf.pkl")
    cal_path = MODEL_PATH.replace(".pkl", "_cal.pkl")

    if os.path.exists(rf_path) and os.path.exists(cal_path):
        with open(rf_path, "rb") as f:
            rf = pickle.load(f)
        with open(cal_path, "rb") as f:
            cal = pickle.load(f)
        return rf, cal

    rf, cal, acc = _train_model()
    with open(rf_path, "wb") as f:
        pickle.dump(rf, f)
    with open(cal_path, "wb") as f:
        pickle.dump(cal, f)
    return rf, cal


_model_pair = None


def load_model():
    global _model_pair
    if _model_pair is None:
        _model_pair = _get_model()
    return _model_pair


def predict_risk(result: dict) -> dict:
    """
    Run ML prediction on a rule-engine result dict.

    Returns:
        {
            "ml_verdict": "safe" | "suspicious" | "malicious",
            "ml_risk_score": int (0-100),
            "ml_confidence": int (0-100),
            "ml_probabilities": {"safe": float, "suspicious": float, "malicious": float},
            "top_features": [{"name": str, "importance": float}, ...],
        }
    """
    rf_model, cal_model = load_model()
    vec = extract_features(result).reshape(1, -1)
    classes = ["safe", "suspicious", "malicious"]
    proba = cal_model.predict_proba(vec)[0]

    probs = {cls: round(float(p) * 100, 1) for cls, p in zip(classes, proba)}
    pred_class = classes[np.argmax(proba)]
    pred_prob = max(proba) * 100

    ml_risk_score = int(round(probs.get("malicious", 0) * 0.7 + probs.get("suspicious", 0) * 0.3))
    ml_confidence = int(min(98, max(50, pred_prob)))

    # Feature importance from the base RandomForest
    importances = rf_model.feature_importances_
    vec_flat = vec[0]
    active_importances = [
        (FEATURE_NAMES[i], float(importances[i]))
        for i in np.argsort(importances)[::-1]
        if vec_flat[i] > 0 and importances[i] > 0.01
    ][:5]

    return {
        "ml_verdict": pred_class,
        "ml_risk_score": ml_risk_score,
        "ml_confidence": ml_confidence,
        "ml_probabilities": probs,
        "top_features": active_importances,
    }


def blend_scores(rule_result: dict, ml_result: dict, ml_weight: float = 0.35) -> dict:
    """
    Blend rule-based and ML scores. Returns updated verdict/risk/confidence.
    Controlled by `ml_weight` (0 = pure rules, 1 = pure ML).
    """
    rule_risk = rule_result.get("risk_score", 0)
    rule_conf = rule_result.get("confidence_score", 50)
    rule_verdict = rule_result.get("verdict", "safe")

    ml_risk = ml_result.get("ml_risk_score", 0)
    ml_conf = ml_result.get("ml_confidence", 50)
    ml_verdict = ml_result.get("ml_verdict", "safe")

    blended_risk = int(round(rule_risk * (1 - ml_weight) + ml_risk * ml_weight))
    blended_conf = int(round(rule_conf * (1 - ml_weight) + ml_conf * ml_weight))

    # Weighted voting for verdict
    verdict_score = 0
    verdict_map = {"safe": 0, "suspicious": 1, "malicious": 2}
    verdict_score += verdict_map.get(rule_verdict, 0) * (1 - ml_weight)
    verdict_score += verdict_map.get(ml_verdict, 0) * ml_weight

    if verdict_score >= 1.3:
        blended_verdict = "malicious"
    elif verdict_score >= 0.5:
        blended_verdict = "suspicious"
    else:
        blended_verdict = "safe"

    if blended_verdict != rule_verdict and ml_conf > 70:
        blended_verdict = ml_verdict

    return {
        "risk_score": blended_risk,
        "confidence_score": blended_conf,
        "verdict": blended_verdict,
    }
