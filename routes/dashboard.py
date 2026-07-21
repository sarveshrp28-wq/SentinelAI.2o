from flask import Blueprint, jsonify, request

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
