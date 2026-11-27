#!/usr/bin/env python3
"""
AQ3d Interactive 3D Web Viewer Server.

Serves the Three.js + React viewer application (with all benchmark datasets,
point clouds, 3D meshes, camera frustums, and videos) without needing Node.js or npm!

Usage:
  python scripts/run_viewer.py
  python scripts/run_viewer.py --port 5173 --open
"""

import argparse
import http.server
import mimetypes
import os
import socketserver
import sys
import webbrowser
from pathlib import Path

AQ3D_ROOT = Path(__file__).resolve().parent.parent
VIEWER_DIST = AQ3D_ROOT / "viewer" / "dist"
VIEWER_PUBLIC = AQ3D_ROOT / "viewer" / "public"


class ViewerHTTPHandler(http.server.SimpleHTTPRequestHandler):
    """Custom HTTP handler with proper MIME types for 3D PLY, JSON, and video files."""

    def __init__(self, *args, directory=None, **kwargs):
        # Register custom MIME types
        mimetypes.add_type("application/octet-stream", ".ply")
        mimetypes.add_type("application/json", ".json")
        mimetypes.add_type("application/javascript", ".js")
        mimetypes.add_type("text/css", ".css")
        mimetypes.add_type("video/mp4", ".mp4")
        mimetypes.add_type("image/jpeg", ".jpg")
        mimetypes.add_type("image/jpeg", ".jpeg")
        mimetypes.add_type("image/png", ".png")
        super().__init__(*args, directory=directory, **kwargs)

    def end_headers(self):
        # Add CORS and caching headers
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Cache-Control", "no-cache, no-store, must-revalidate")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()


def run_server(port: int = 5173, host: str = "0.0.0.0", open_browser: bool = False):
    serve_dir = VIEWER_DIST if VIEWER_DIST.exists() else VIEWER_PUBLIC
    if not serve_dir.exists():
        print(f"[Error] Neither {VIEWER_DIST} nor {VIEWER_PUBLIC} found.")
        sys.exit(1)

    url = f"http://localhost:{port}"

    print("=================================================================")
    print(" AQ3d: Interactive Three.js 3D Underwater Viewer Server")
    print("=================================================================")
    print(f" Serving Directory : {serve_dir.resolve()}")
    print(f" Local URL         : {url}")
    print(f" Network URL       : http://{host}:{port}")
    print(" Press Ctrl+C anytime to stop.")
    print("=================================================================")

    handler = lambda *args, **kwargs: ViewerHTTPHandler(*args, directory=str(serve_dir), **kwargs)

    # Allow socket address reuse to prevent 'Address already in use' errors on quick restarts
    socketserver.TCPServer.allow_reuse_address = True
    try:
        with socketserver.TCPServer((host, port), handler) as httpd:
            if open_browser:
                try:
                    webbrowser.open(url)
                except Exception:
                    pass
            httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n[Info] Server stopped cleanly.")
    except Exception as e:
        print(f"\n[Error] Could not start server on port {port}: {e}")
        print("Try using a different port: python scripts/run_viewer.py --port 8080")


def main():
    parser = argparse.ArgumentParser(description="AQ3d 3D Viewer Standalone Server")
    parser.add_argument("--port", "-p", type=int, default=5173, help="Port to listen on (default: 5173)")
    parser.add_argument("--host", type=str, default="0.0.0.0", help="Host interface (default: 0.0.0.0)")
    parser.add_argument("--open", "-o", action="store_true", help="Automatically open browser")

    args = parser.parse_args()
    run_server(port=args.port, host=args.host, open_browser=args.open)


if __name__ == "__main__":
    main()
