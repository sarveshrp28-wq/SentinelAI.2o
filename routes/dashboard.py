import ctypes
import importlib
import importlib.util
import os
import platform
import shutil
import time
from datetime import datetime, timezone

try:
    import resource
except ImportError:
    resource = None

from flask import Blueprint, jsonify, request

from config import Config
import database as db

dashboard_bp = Blueprint("dashboard", __name__, url_prefix="/api/dashboard")


@dashboard_bp.route("/history", methods=["GET"])
def history():
    limit = request.args.get("limit", default=50, type=int)
    scans = db.get_recent_scans(limit=limit)
    return jsonify({"scans": scans})


@dashboard_bp.route("/stats", methods=["GET"])
def stats():
    return jsonify(db.get_stats())


def _error_detail(exc):
    return "{}: {}".format(type(exc).__name__, str(exc)[:120])


def _cpu_metrics():
    if resource is None:
        return {"percent": None, "available": False, "label": "Application process CPU"}

    try:
        start = resource.getrusage(resource.RUSAGE_SELF)
        start_cpu = start.ru_utime + start.ru_stime
        started_at = time.monotonic()
        time.sleep(0.2)
        end = resource.getrusage(resource.RUSAGE_SELF)
        elapsed = time.monotonic() - started_at
        cpu_percent = 0.0
        if elapsed > 0:
            cpu_percent = ((end.ru_utime + end.ru_stime) - start_cpu) / elapsed * 100
        cpu_percent = round(float(max(0.0, min(100.0, cpu_percent))), 1)
        return {"percent": cpu_percent, "available": True, "label": "Application process CPU"}
    except Exception:
        return {"percent": None, "available": False, "label": "Application process CPU"}


def _memory_metrics():
    process_mb = None
    system_percent = None
    system_total_mb = None

    if resource is not None:
        try:
            max_rss = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
            divisor = 1024 * 1024 if platform.system() == "Darwin" else 1024
            process_mb = round(float(max_rss) / divisor, 1)
        except Exception:
            process_mb = None

    if platform.system() == "Windows":
        try:
            class MemoryStatus(ctypes.Structure):
                _fields_ = [
                    ("dwLength", ctypes.c_ulong),
                    ("dwMemoryLoad", ctypes.c_ulong),
                    ("ullTotalPhys", ctypes.c_ulonglong),
                    ("ullAvailPhys", ctypes.c_ulonglong),
                    ("ullTotalPageFile", ctypes.c_ulonglong),
                    ("ullAvailPageFile", ctypes.c_ulonglong),
                    ("ullTotalVirtual", ctypes.c_ulonglong),
                    ("ullAvailVirtual", ctypes.c_ulonglong),
                    ("ullAvailExtendedVirtual", ctypes.c_ulonglong),
                ]

            status = MemoryStatus()
            status.dwLength = ctypes.sizeof(MemoryStatus)
            if ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(status)):
                system_percent = round(float(max(0.0, min(100.0, status.dwMemoryLoad))), 1)
                system_total_mb = round(float(status.ullTotalPhys) / (1024 * 1024), 1)
        except Exception:
            system_percent = None
            system_total_mb = None
    else:
        try:
            info = {}
            with open("/proc/meminfo", "r") as meminfo:
                for line in meminfo:
                    key, separator, value = line.partition(":")
                    if not separator or key not in (
                        "MemTotal", "MemAvailable", "MemFree", "Buffers", "Cached"
                    ):
                        continue
                    parts = value.split()
                    if parts:
                        info[key] = int(parts[0]) * 1024

            total = info.get("MemTotal")
            if total:
                available = info.get("MemAvailable")
                if available is None:
                    available = sum(info.get(key, 0) for key in ("MemFree", "Buffers", "Cached"))
                if available is not None:
                    used_percent = (total - available) / total * 100
                    system_percent = round(float(max(0.0, min(100.0, used_percent))), 1)
                    system_total_mb = round(float(total) / (1024 * 1024), 1)
        except Exception:
            system_percent = None
            system_total_mb = None

    return {
        "process_mb": process_mb,
        "system_percent": system_percent,
        "system_total_mb": system_total_mb,
        "available": process_mb is not None or system_percent is not None,
        "label": "Application and system memory",
    }


def _disk_metrics():
    try:
        directory = os.path.dirname(Config.DATABASE_PATH) or str(Config.BASE_DIR)
        usage = shutil.disk_usage(directory)
        gigabyte = 1024 * 1024 * 1024
        percent = (usage.used / usage.total * 100) if usage.total else 0.0
        return {
            "total_gb": round(float(usage.total) / gigabyte, 1),
            "used_gb": round(float(usage.used) / gigabyte, 1),
            "free_gb": round(float(usage.free) / gigabyte, 1),
            "percent": round(float(max(0.0, min(100.0, percent))), 1),
            "available": True,
            "label": "Application storage",
        }
    except Exception:
        return {
            "total_gb": None,
            "used_gb": None,
            "free_gb": None,
            "percent": None,
            "available": False,
            "label": "Application storage",
        }


def _service(service_id, label, status, detail):
    return {"id": service_id, "label": label, "status": status, "detail": detail}


def _module_spec(module_name):
    try:
        return importlib.util.find_spec(module_name)
    except (ImportError, ValueError, AttributeError):
        return None


def _database_service():
    conn = None
    try:
        conn = db.get_connection()
        conn.execute("SELECT 1").fetchone()
        return _service("database", "Database", "operational", "SQLite connection OK")
    except Exception as exc:
        return _service("database", "Database", "degraded", "SQLite check failed: " + _error_detail(exc))
    finally:
        if conn is not None:
            try:
                conn.close()
            except Exception:
                pass


def _ml_classifier_service():
    try:
        spec = _module_spec("modules.ml_classifier")
        if spec is None:
            return _service("ml_classifier", "ML Classifier", "degraded", "Classifier module not found")
        if not spec.origin:
            return _service("ml_classifier", "ML Classifier", "operational", "Classifier module available")
        model_dir = os.path.dirname(spec.origin)
        model_files = [
            os.path.join(model_dir, "ml_model_rf.pkl"),
            os.path.join(model_dir, "ml_model_cal.pkl"),
        ]
        if all(os.path.isfile(path) for path in model_files):
            return _service("ml_classifier", "ML Classifier", "operational", "Cached classifier model files present")
        return _service("ml_classifier", "ML Classifier", "degraded", "Classifier model cache not present")
    except Exception as exc:
        return _service("ml_classifier", "ML Classifier", "degraded", "Classifier check failed: " + _error_detail(exc))


def _module_service(service_id, label, module_name, detail):
    try:
        if _module_spec(module_name) is None:
            return _service(service_id, label, "degraded", "Module not found: " + module_name)
        return _service(service_id, label, "operational", detail)
    except Exception as exc:
        return _service(service_id, label, "degraded", "Check failed: " + _error_detail(exc))


def _ssl_validator_service():
    try:
        latest = db.get_latest_website_scan()
    except Exception as exc:
        return _service("ssl_validator", "SSL Validator", "degraded", "Website scan lookup failed: " + _error_detail(exc))

    if latest is None:
        return _service("ssl_validator", "SSL Validator", "unavailable", "No website analysis recorded")

    domain = latest.get("domain")
    suffix = " for {}".format(domain) if domain else ""
    ssl_valid = latest.get("ssl_valid")
    if ssl_valid in (True, 1):
        return _service("ssl_validator", "SSL Validator", "operational", "Latest website analysis{}: SSL valid".format(suffix))
    if ssl_valid in (False, 0):
        return _service("ssl_validator", "SSL Validator", "degraded", "Latest website analysis{}: SSL invalid".format(suffix))
    return _service("ssl_validator", "SSL Validator", "degraded", "Latest website analysis{}: SSL status unknown".format(suffix))


def _report_generator_service():
    return _module_service("report_generator", "Report Generator", "reportlab", "reportlab package available")


def _rule_engine_service():
    return _module_service("rule_engine", "Rule Engine", "modules.url_analyzer", "URL and message rule engine available")


def _qr_decoder_service():
    try:
        if _module_spec("modules.qr_analyzer") is None:
            return _service("qr_decoder", "QR Decoder", "degraded", "QR analyzer module not found")
        if _module_spec("pyzbar.pyzbar") is None:
            return _service("qr_decoder", "QR Decoder", "degraded", "QR decoder dependency not installed")
        importlib.import_module("pyzbar.pyzbar")
        return _service("qr_decoder", "QR Decoder", "operational", "pyzbar decoder available")
    except Exception as exc:
        return _service("qr_decoder", "QR Decoder", "degraded", "QR decoder check failed: " + _error_detail(exc))


def _build_services():
    services = [
        _database_service(),
        _ml_classifier_service(),
        _module_service("ai_copilot", "AI Copilot", "modules.ai_copilot", "AI copilot module available"),
        _ssl_validator_service(),
        _report_generator_service(),
        _rule_engine_service(),
        _qr_decoder_service(),
    ]

    host_controls = [
        ("firewall", "Firewall"),
        ("ids", "IDS"),
        ("mfa", "MFA"),
        ("siem", "SIEM"),
        ("patch", "Patch Management"),
    ]
    for service_id, label in host_controls:
        services.append(_service(
            service_id,
            label,
            "unavailable",
            "This application has no telemetry source for the {} control.".format(label.lower()),
        ))

    return services


@dashboard_bp.route("/health", methods=["GET"])
def health():
    try:
        services = _build_services()
        out_of_scope = {"firewall", "ids", "mfa", "siem", "patch"}
        in_scope = [item for item in services if item["id"] not in out_of_scope]
        overall = "operational" if all(item["status"] == "operational" for item in in_scope) else "degraded"

        return jsonify({
            "cpu": _cpu_metrics(),
            "memory": _memory_metrics(),
            "disk": _disk_metrics(),
            "services": services,
            "generated_at": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
            "overall": overall,
        })
    except Exception as exc:
        try:
            return jsonify({"error": "Health check failed.", "detail": _error_detail(exc)}), 500
        except Exception:
            return {"error": "Health check failed."}, 500
