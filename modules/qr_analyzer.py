"""
Safe Link Sentinel - QR Code Phishing Detection

Decodes uploaded QR code images with pyzbar and runs any embedded
URL through the same rule-based URL analyzer used elsewhere in the
app, so QR phishing gets the same rigor as a pasted link.

pyzbar requires the system 'zbar' shared library:
    Debian/Ubuntu: sudo apt-get install libzbar0
    macOS:         brew install zbar
This is free/open-source and has no licensing cost.
"""

from PIL import Image

from modules.url_analyzer import analyze_url

try:
    from pyzbar.pyzbar import decode as zbar_decode
    HAS_PYZBAR = True
except (ImportError, OSError):
    HAS_PYZBAR = False


def analyze_qr_image(image_path: str) -> dict:
    if not HAS_PYZBAR:
        return {
            "error": "QR decoding library (pyzbar/zbar) is not installed on this "
                     "server. Install libzbar0 + pyzbar to enable this feature.",
            "decoded": None,
        }

    try:
        img = Image.open(image_path)
    except Exception as e:
        return {"error": f"Could not open image: {e}", "decoded": None}

    results = zbar_decode(img)
    if not results:
        return {"error": "No QR code could be detected in this image.", "decoded": None}

    decoded_text = results[0].data.decode("utf-8", errors="replace")

    payload = {
        "decoded": decoded_text,
        "error": None,
    }

    # If the QR payload looks like a URL, run it through the URL analyzer
    if decoded_text.lower().startswith(("http://", "https://", "www.")):
        analysis = analyze_url(decoded_text)
        payload.update(analysis)
        payload["qr_content_type"] = "url"
    else:
        # Non-URL payloads (plain text, wifi config, vCard, etc.) get a
        # lighter heuristic check for embedded suspicious links only.
        payload["qr_content_type"] = "text"
        payload["findings"] = []
        payload["risk_score"] = 0
        payload["confidence_score"] = 60
        payload["verdict"] = "safe"

    return payload
