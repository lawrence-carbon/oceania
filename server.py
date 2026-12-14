#!/usr/bin/env python3
"""Petit serveur local pour Océania (aucune dépendance).
Usage : python3 server.py [port]   (port 8765 par défaut)
"""
import http.server
import os
import socketserver
import sys
import webbrowser

ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
NO_OPEN = "--no-open" in sys.argv
PORT = int(ARGS[0]) if ARGS else 8765
ROOT = os.path.dirname(os.path.abspath(__file__))


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        # Pas de cache pendant le développement : les modifications sont visibles au rechargement.
        self.send_header("Cache-Control", "no-store, max-age=0")
        self.send_header("Service-Worker-Allowed", "/")
        super().end_headers()

    def log_message(self, fmt, *args):
        pass


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


if __name__ == "__main__":
    with Server(("0.0.0.0", PORT), Handler) as httpd:
        url = f"http://127.0.0.1:{PORT}/"
        print(f"Océania est lancé sur {url}  (Ctrl+C pour arrêter)")
        print("Sur le Wi-Fi, utilise l'adresse IP de cet ordinateur avec le même port.")
        if not NO_OPEN:
            try:
                webbrowser.open(url)
            except Exception:
                pass
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nÀ bientôt sur Océania !")
