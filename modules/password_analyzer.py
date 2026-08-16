"""
Safe Link Sentinel - Password Strength Analyzer & Secure Password Generator

Uses only the Python standard library (re, math, secrets, string) —
zero external dependencies, zero paid APIs. Passwords are analyzed
in-memory only and are never logged or stored.
"""

import math
import re
import secrets
import string

COMMON_PASSWORDS = {
    "123456", "password", "123456789", "12345678", "12345", "qwerty",
    "abc123", "111111", "123123", "admin", "letmein", "welcome",
    "monkey", "login", "iloveyou", "password1", "1234567", "sunshine",
}


def _entropy_bits(password: str) -> float:
    pool = 0
    if re.search(r"[a-z]", password):
        pool += 26
    if re.search(r"[A-Z]", password):
        pool += 26
    if re.search(r"\d", password):
        pool += 10
    if re.search(r"[^\w\s]", password):
        pool += 32
    if pool == 0:
        return 0.0
    return len(password) * math.log2(pool)


def analyze_password(password: str) -> dict:
    issues = []
    suggestions = []

    length = len(password)
    if length < 8:
        issues.append("Too short (fewer than 8 characters).")
        suggestions.append("Use at least 12 characters.")
    elif length < 12:
        suggestions.append("Consider 12+ characters for stronger protection.")

    if password.lower() in COMMON_PASSWORDS:
        issues.append("This is one of the most commonly breached passwords in the world.")
        suggestions.append("Avoid common/dictionary passwords entirely.")

    has_lower = bool(re.search(r"[a-z]", password))
    has_upper = bool(re.search(r"[A-Z]", password))
    has_digit = bool(re.search(r"\d", password))
    has_symbol = bool(re.search(r"[^\w\s]", password))

    variety = sum([has_lower, has_upper, has_digit, has_symbol])
    if not has_upper:
        suggestions.append("Add uppercase letters.")
    if not has_lower:
        suggestions.append("Add lowercase letters.")
    if not has_digit:
        suggestions.append("Add numbers.")
    if not has_symbol:
        suggestions.append("Add special characters (e.g. !@#$%).")

    if re.search(r"(.)\1{2,}", password):
        issues.append("Contains repeated character sequences (e.g. 'aaa').")
    if re.search(r"(0123|1234|2345|3456|4567|5678|6789|abcd|qwerty)", password.lower()):
        issues.append("Contains a predictable sequential pattern.")

    entropy = _entropy_bits(password)

    # Score 0-100 combining entropy + variety + length, penalized by issues
    base_score = min(70, entropy / 100 * 70)  # entropy contributes up to 70 pts
    variety_score = variety * 5  # up to 20 pts
    length_bonus = min(10, max(0, (length - 8)) * 1.2)  # up to 10 pts
    score = base_score + variety_score + length_bonus
    score -= len(issues) * 15
    score = max(0, min(100, round(score)))

    if score >= 80:
        strength = "very strong"
    elif score >= 60:
        strength = "strong"
    elif score >= 40:
        strength = "moderate"
    elif score >= 20:
        strength = "weak"
    else:
        strength = "very weak"

    return {
        "length": length,
        "entropy_bits": round(entropy, 1),
        "score": score,
        "strength": strength,
        "issues": issues,
        "suggestions": suggestions,
        "has_lower": has_lower,
        "has_upper": has_upper,
        "has_digit": has_digit,
        "has_symbol": has_symbol,
    }


def generate_secure_password(length: int = 16, use_symbols: bool = True) -> str:
    """Cryptographically secure password generator using `secrets` (stdlib)."""
    length = max(8, min(64, length))
    alphabet = string.ascii_letters + string.digits
    if use_symbols:
        alphabet += "!@#$%^&*()-_=+"

    while True:
        pwd = "".join(secrets.choice(alphabet) for _ in range(length))
        # Ensure at least one of each required class for a guaranteed strong result
        if (re.search(r"[a-z]", pwd) and re.search(r"[A-Z]", pwd)
                and re.search(r"\d", pwd)
                and (not use_symbols or re.search(r"[^\w\s]", pwd))):
            return pwd
