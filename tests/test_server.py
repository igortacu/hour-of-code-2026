import http.client
import io
import json
import threading
import unittest
import uuid
from contextlib import redirect_stderr
from http.server import ThreadingHTTPServer
from pathlib import Path
from unittest.mock import patch

from server import Handler, RADACINA


class ServerAtelier(unittest.TestCase):
    def setUp(self):
        self.jurnal = io.StringIO()
        redirectionare = redirect_stderr(self.jurnal)
        redirectionare.__enter__()
        self.addCleanup(redirectionare.__exit__, None, None, None)

        server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        self.port = server.server_port
        self.addCleanup(server.server_close)
        fir = threading.Thread(target=server.serve_forever, kwargs={"poll_interval": 0.01})
        fir.start()
        self.addCleanup(fir.join)
        self.addCleanup(server.shutdown)

    def cerere(self, metoda, ruta, corp=None, antete=None):
        conexiune = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5)
        try:
            conexiune.request(metoda, ruta, body=corp, headers=antete or {})
            raspuns = conexiune.getresponse()
            return raspuns.status, raspuns.getheader("Content-Type"), raspuns.read()
        finally:
            conexiune.close()

    def verifica_json(self, raspuns, cod_asteptat):
        cod, tip, continut = raspuns
        self.assertEqual(cod, cod_asteptat)
        self.assertEqual(tip, "application/json; charset=utf-8")
        return json.loads(continut)

    def verifica_post_valid(self):
        corp = json.dumps({"cod": 'test("capac", "rosu", "plastic")'})
        rezultat = self.verifica_json(self.cerere("POST", "/api/ruleaza", corp), 200)
        self.assertIs(rezultat["ok"], True)
        self.assertEqual(rezultat["teste"][0]["obiect"], "capac")

    def test_cereri_obisnuite(self):
        cod, tip, continut = self.cerere("GET", "/")
        self.assertEqual(cod, 200)
        self.assertTrue(tip.startswith("text/html"))
        self.assertTrue(continut)
        self.assertEqual(self.cerere("GET", "/favicon.ico")[0], 404)
        variante = self.verifica_json(self.cerere("GET", "/api/variante"), 200)
        self.assertEqual(
            [varianta["id"] for varianta in variante],
            [fisier.stem for fisier in sorted((RADACINA / "variante").glob("varianta_*.py"))],
        )
        self.verifica_post_valid()

        corp = json.dumps({"cod": r'test("capac", "\ud800", "plastic")'})
        rezultat = self.verifica_json(self.cerere("POST", "/api/ruleaza", corp), 200)
        self.assertIs(rezultat["ok"], False)

        cazuri = [
            ("JSON stricat", "{", {}, 400),
            ("JSON listă", "[]", {}, 400),
            ("cod numeric", '{"cod": 7}', {}, 400),
            ("lungime negativă", b"", {"Content-Length": "-1"}, 413),
            ("lungime prea mare", b"", {"Content-Length": "20001"}, 413),
        ]
        for nume, corp, antete, cod_asteptat in cazuri:
            with self.subTest(nume=nume):
                raspuns = self.cerere("POST", "/api/ruleaza", corp, antete)
                rezultat = self.verifica_json(raspuns, cod_asteptat)
                mesaj = "Cerere invalidă." if cod_asteptat == 400 else "Codul este prea lung."
                self.assertEqual(rezultat, {"ok": False, "eroare": {"rand": 1, "mesaj": mesaj}})

        sursa_serverului = (RADACINA / "server.py").read_bytes()
        for ruta in ("/../server.py", "/%2e%2e/server.py"):
            with self.subTest(ruta=ruta):
                cod, _, continut = self.cerere("GET", ruta)
                self.assertEqual(cod, 404)
                self.assertNotIn(sursa_serverului, continut)

        dosar = Path(__file__).resolve().parent / f"static-{uuid.uuid4().hex}"
        dosar.mkdir()
        self.addCleanup(dosar.rmdir)
        director_fara_index = dosar / "fara-index"
        director_fara_index.mkdir()
        self.addCleanup(director_fara_index.rmdir)
        with patch("server.STATIC", dosar):
            self.assertEqual(self.cerere("GET", "/fara-index/")[0], 404)

        self.verifica_post_valid()
        self.assertNotIn("Traceback", self.jurnal.getvalue())

    def test_antete_si_jurnal_inainte_de_stabilirea_rutei(self):
        gestionar = Handler.__new__(Handler)
        gestionar.request_version = "HTTP/1.1"
        gestionar.wfile = io.BytesIO()
        gestionar.end_headers()
        self.assertIn(b"Cache-Control: no-cache", gestionar.wfile.getvalue())
        gestionar.log_message("Request timed out: %r", TimeoutError())
        self.assertEqual(self.jurnal.getvalue(), "")

    def test_exceptiile_api_ajung_in_jurnal(self):
        cazuri = [
            ("GET", "/api/variante", None, "server.variante"),
            ("POST", "/api/ruleaza", '{"cod": ""}', "server.ruleaza"),
        ]
        for metoda, ruta, corp, tinta in cazuri:
            with self.subTest(metoda=metoda):
                self.jurnal.seek(0)
                self.jurnal.truncate()
                with patch(tinta, side_effect=RuntimeError("defect simulat")):
                    raspuns = self.cerere(metoda, ruta, corp)
                rezultat = self.verifica_json(raspuns, 500)
                self.assertEqual(rezultat, {
                    "ok": False,
                    "eroare": {
                        "rand": 1,
                        "mesaj": "Ceva n-a mers pe server. Încearcă din nou sau cheamă mentorul.",
                    },
                })
                self.assertIn("Traceback (most recent call last)", self.jurnal.getvalue())
                self.assertIn("RuntimeError: defect simulat", self.jurnal.getvalue())
        self.verifica_post_valid()
