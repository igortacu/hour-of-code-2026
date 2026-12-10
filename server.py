"""
Serverul atelierului „Roboțelul care a învățat regula greșită”.

Pornire:   python3 server.py          (port implicit 8000)
           python3 server.py 8080     (alt port)

Nu are nevoie de pachete externe. Elevii deschid în browser adresa afișată.
"""

import json
import socket
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from robotel.rulare import ruleaza

RADACINA = Path(__file__).parent
STATIC = RADACINA / "static"
VARIANTE = RADACINA / "variante"
COD_MODEL = ["robotel/model.py", "robotel/robot.py", "robotel/date.py"]


def variante():
    rezultat = []
    for fisier in sorted(VARIANTE.glob("varianta_*.py")):
        cod = fisier.read_text(encoding="utf-8")
        titlu = cod.splitlines()[0].lstrip("# ").strip()
        rezultat.append({"id": fisier.stem, "titlu": titlu, "cod": cod})
    return rezultat


class Handler(SimpleHTTPRequestHandler):
    timeout = 10  # o conexiune blocată nu ține serverul ocupat la nesfârșit
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(STATIC), **kwargs)

    def trimite_json(self, date, cod=200):
        corp = json.dumps(date, ensure_ascii=False).encode("utf-8")
        self.send_response(cod)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(corp)))
        self.end_headers()
        self.wfile.write(corp)

    def do_GET(self):
        if self.path == "/api/variante":
            return self.trimite_json(variante())
        if self.path == "/api/model":
            fisiere = [{"nume": n, "cod": (RADACINA / n).read_text(encoding="utf-8")} for n in COD_MODEL]
            return self.trimite_json(fisiere)
        return super().do_GET()

    def do_POST(self):
        if self.path != "/api/ruleaza":
            return self.send_error(404)
        try:
            lungime = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            lungime = -1
        if lungime < 0 or lungime > 20_000:
            return self.trimite_json({"ok": False, "eroare": {"rand": 1, "mesaj": "Codul este prea lung."}}, 413)
        try:
            cod = json.loads(self.rfile.read(lungime) or b"{}").get("cod", "")
        except (ValueError, AttributeError):
            return self.trimite_json({"ok": False, "eroare": {"rand": 1, "mesaj": "Cerere invalidă."}}, 400)
        return self.trimite_json(ruleaza(str(cod)))

    def end_headers(self):
        if not self.path.startswith("/api/"):
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, fmt, *args):
        if "/api/ruleaza" in (args[0] if args else ""):
            sys.stderr.write(f"{self.address_string()}  rulare\n")


def adresa_locala():
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("10.255.255.255", 1))
            return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    server = ThreadingHTTPServer(("0.0.0.0", port), Handler)
    print("Roboțelul este pornit.")
    print(f"  Pe acest laptop:   http://localhost:{port}")
    print(f"  Pentru elevi:      http://{adresa_locala()}:{port}")
    print("Oprire: Ctrl+C")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nOprit.")
