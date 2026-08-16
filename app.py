"""
Safe Link Sentinel - Application Entrypoint

Run locally:
    python app.py

Run in production (WSGI):
    gunicorn app:app
"""

import os
from flask import Flask, send_from_directory

try:
    from flask_cors import CORS
    HAS_CORS = True
except ImportError:
    HAS_CORS = False

from config import Config
import database as db


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    if HAS_CORS:
        CORS(app)

    os.makedirs(os.path.dirname(Config.DATABASE_PATH), exist_ok=True)
    os.makedirs(Config.REPORTS_DIR, exist_ok=True)
    os.makedirs(Config.UPLOAD_DIR, exist_ok=True)

    with app.app_context():
        db.init_db()

    from routes.main import main_bp
    from routes.scan import scan_bp
    from routes.dashboard import dashboard_bp

    app.register_blueprint(scan_bp)
    app.register_blueprint(dashboard_bp)

    # Frontend SPA serving (takes precedence)
    frontend_dist = os.path.join(os.path.dirname(__file__), 'frontend', 'dist')
    if os.path.isdir(frontend_dist):
        @app.route('/', defaults={'path': ''})
        @app.route('/<path:path>')
        def serve_react(path):
            full = os.path.join(frontend_dist, path)
            if path and os.path.isfile(full):
                return send_from_directory(frontend_dist, path)
            return send_from_directory(frontend_dist, 'index.html')
    else:
        # Fallback: register main_bp if frontend/dist doesn't exist
        app.register_blueprint(main_bp)

    @app.errorhandler(404)
    def not_found(e):
        return {"error": "Not found"}, 404

    @app.errorhandler(413)
    def too_large(e):
        return {"error": "File too large."}, 413

    @app.errorhandler(500)
    def server_error(e):
        return {"error": "Internal server error."}, 500

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)), debug=Config.DEBUG)
