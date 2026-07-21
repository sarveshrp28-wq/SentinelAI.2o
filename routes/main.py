from flask import Blueprint, render_template

main_bp = Blueprint("main", __name__)


@main_bp.route("/")
def index():
    return render_template("index.html")


@main_bp.route("/website")
def website_page():
    return render_template("website.html")


@main_bp.route("/password")
def password_page():
    return render_template("password.html")


@main_bp.route("/dashboard")
def dashboard_page():
    return render_template("dashboard.html")


@main_bp.route("/history")
def history_page():
    return render_template("history.html")


@main_bp.route("/reports")
def reports_page():
    return render_template("reports.html")


@main_bp.route("/alerts")
def alerts_page():
    return render_template("alerts.html")


@main_bp.route("/api")
def api_page():
    return render_template("api.html")


@main_bp.route("/settings")
def settings_page():
    return render_template("settings.html")
