import json
import random
import unittest
from pathlib import Path
from unittest.mock import patch

from robotel.rulare import ruleaza


class GreseliElev(unittest.TestCase):
    def verifica_eroare(self, cod):
        rezultat = ruleaza(cod)
        self.assertIs(rezultat["ok"], False)
        eroare = rezultat["eroare"]
        self.assertIs(type(eroare["rand"]), int)
        self.assertGreaterEqual(eroare["rand"], 1)
        self.assertIsInstance(eroare["mesaj"], str)
        self.assertTrue(eroare["mesaj"].strip())
        self.assertEqual(json.loads(json.dumps(rezultat)), rezultat)
        return eroare

    def test_coduri_gresite(self):
        cazuri = {
            "imbricare adâncă": "(" * 10_000 + ")" * 10_000,
            "prea lung": "#" + "a" * 4000,
            "caracter nul": "test()\x00",
            "surogat izolat": 'test("\ud800", "rosu", "plastic")',
            "surogat în literal": r'test("\ud800", "rosu", "plastic")',
            "culoare numerică": 'test("capac", 7, "plastic")',
            "conductivitate text": 'test("capac", "rosu", "plastic", conduce="da")',
            "ordine de tip text": 'ordine = "culoare"',
            "număr zecimal uriaș": 'test("capac", ' + "9" * 3500 + ', "plastic")',
            "număr uriaș în baza 16": 'test("capac", 0x' + "f" * 3800 + ', "plastic")',
            "nume invizibil": r'test(" \x07 \u200b \ud800 ", "rosu", "plastic")',
            "nume incomplet": 'test("...", "rosu", "plastic")',
            "culoare incompletă": 'test("capac", "...", "plastic")',
            "material incomplet": 'test("capac", "rosu", "...")',
            "predicție incompletă": 'test("capac", "rosu", "plastic", predictia_mea="...")',
            "ipoteză incompletă": 'ipoteza = "..."',
            "ordine incompletă": 'ordine = ["...", "culoare"]',
        }
        for nume, cod in cazuri.items():
            with self.subTest(nume=nume):
                self.verifica_eroare(cod)

    def test_argumente_repetate(self):
        cazuri = [
            ('test("capac", "rosu", "plastic", conduce=True, conduce=False)', "conduce"),
            ('exemplu(obiect="capac", obiect="cutie", culoare="rosu", material="plastic")', "obiect"),
            ('test("capac", "rosu", "plastic", culoare="albastru")', "culoare"),
        ]
        for cod, parametru in cazuri:
            with self.subTest(cod=cod):
                self.assertIn(parametru, self.verifica_eroare(cod)["mesaj"])

    def test_erori_din_ast(self):
        for functie in ("parse", "literal_eval"):
            for exceptie in (RecursionError, MemoryError, ValueError):
                with self.subTest(functie=functie, exceptie=exceptie.__name__):
                    with patch(f"robotel.rulare.ast.{functie}", side_effect=exceptie):
                        self.verifica_eroare('ipoteza = "culoare"')

    def test_nume_curatat(self):
        rezultat = ruleaza(r'test("  li\x07ngu\u200bră\ud800  ", "rosu", "plastic")')
        self.assertIs(rezultat["ok"], True)
        self.assertEqual(rezultat["teste"][0]["obiect"], "lingură")
        self.assertEqual(json.loads(json.dumps(rezultat)), rezultat)

    def test_coduri_aleatoare(self):
        random.seed(2026)
        valide = [
            'test("capac", "rosu", "plastic")',
            'exemplu("cutie", "albastru", "metal")',
            'ipoteza = "culoare"',
            'ordine = ["culoare", "conductivitate"]',
            "# observație",
        ]
        invalide = [
            "test(,)",
            "test()\x00",
            "import os",
            'exemplu([], "verde", "metal")',
            'test("capac", "rosu", "plastic", conduce=[])',
            "arata_modele = 1",
        ]
        for numar in range(1000):
            fragmente = random.choices(valide + invalide, k=random.randint(1, 8))
            fragmente.insert(random.randrange(len(fragmente) + 1), random.choice(invalide))
            cod = "\n".join(fragmente)
            with self.subTest(numar=numar, cod=cod):
                self.verifica_eroare(cod)

    def test_variante_necompletate_si_completate(self):
        dosar = Path(__file__).resolve().parents[1] / "variante"
        fisiere = sorted(dosar.glob("*.py"))
        self.assertTrue(fisiere)
        for fisier in fisiere:
            with self.subTest(fisier=fisier.name):
                cod = fisier.read_text(encoding="utf-8")
                self.verifica_eroare(cod)
                cod = cod.replace('test("...", "...", "..."', 'test("cutie", "albastru", "metal"')
                cod = cod.replace('predictia_mea="..."', 'predictia_mea="metal"')
                rezultat = ruleaza(cod)
                self.assertIs(rezultat["ok"], True, rezultat.get("eroare"))
                self.assertEqual(json.loads(json.dumps(rezultat)), rezultat)
