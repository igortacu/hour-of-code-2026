"""
Serverul atelierului „Roboțelul care a învățat regula greșită”.

Pornire:   python3 server.py          (port implicit 8000)
           python3 server.py 8080     (alt port)

Nu are nevoie de pachete externe. Elevii deschid în browser adresa afișată.
"""

import json
import socket
import sys
import traceback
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
        # Un surogat din mesajul elevului trebuie transmis ca secvență JSON \u.
        corp = json.dumps(date, ensure_ascii=False).encode("utf-8", errors="backslashreplace")
        self.send_response(cod)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(corp)))
        self.end_headers()
        self.wfile.write(corp)

    def do_GET(self):
        if not self.path.startswith("/api/"):
            return super().do_GET()
        try:
            if self.path == "/api/variante":
                return self.trimite_json(variante())
            if self.path == "/api/model":
                fisiere = [{"nume": nume, "cod": (RADACINA / nume).read_text(encoding="utf-8")}
                           for nume in COD_MODEL]
                return self.trimite_json(fisiere)
            return super().do_GET()
        except Exception:
            return self.trimite_eroare_interna()

    def do_POST(self):
        if not self.path.startswith("/api/"):
            return self.send_error(404)
        try:
            if self.path != "/api/ruleaza":
                return self.send_error(404)
            return self.ruleaza_cererea()
        except Exception:
            return self.trimite_eroare_interna()

    def ruleaza_cererea(self):
        try:
            lungime = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            lungime = -1
        if lungime < 0 or lungime > 20_000:
            return self.trimite_json({"ok": False, "eroare": {"rand": 1, "mesaj": "Codul este prea lung."}}, 413)
        try:
            cerere = json.loads(self.rfile.read(lungime) or b"{}")
        except ValueError:
            cerere = None
        cod = cerere.get("cod", "") if isinstance(cerere, dict) else None
        if not isinstance(cod, str):
            return self.trimite_json({"ok": False, "eroare": {"rand": 1, "mesaj": "Cerere invalidă."}}, 400)
        return self.trimite_json(ruleaza(cod))

    def trimite_eroare_interna(self):
        traceback.print_exc()
        mesaj = "Ceva n-a mers pe server. Încearcă din nou sau cheamă mentorul."
        return self.trimite_json({"ok": False, "eroare": {"rand": 1, "mesaj": mesaj}}, 500)

    def list_directory(self, cale):
        self.send_error(404)
        return None

    def end_headers(self):
        if not getattr(self, "path", "").startswith("/api/"):
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, format_mesaj, *argumente):
        if not argumente or not isinstance(argumente[0], str):
            return
        if "/api/ruleaza" in argumente[0] and sys.stderr is not None:
            try:
                sys.stderr.write(f"{self.address_string()}  rulare\n")
            except (OSError, ValueError):
                # Un jurnal indisponibil nu trebuie să întrerupă răspunsul HTTP.
                pass


def adresa_locala():
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("10.255.255.255", 1))
            return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"


if __name__ == "__main__":
    # Unele console Windows nu pot afișa „ț”. Atunci punem „?” în loc, ca serverul să nu se oprească.
    sys.stdout.reconfigure(errors="replace")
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
