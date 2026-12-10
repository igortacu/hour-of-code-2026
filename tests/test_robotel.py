"""
Verificări înainte de atelier:  python3 -m unittest discover tests

Confirmă că predicțiile se schimbă exact cum se așteaptă scenariul.
"""

import unittest
from pathlib import Path

from robotel.date import ANTRENARE, EVALUARE
from robotel.robot import Robotel
from robotel.rulare import ruleaza

CAPAC_ROSU_PLASTIC = ("capac", "rosu", "plastic", False)
CUTIE_ALBASTRA_METAL = ("cutie", "albastru", "metal", True)


def scor(robot):
    return sum(robot.prezice(o)["material"] == o[2] for o in EVALUARE)


class Scenariu(unittest.TestCase):
    def test_initial_egalitate_castiga_culoarea(self):
        r = Robotel(ANTRENARE)
        self.assertEqual(r.regula, "culoare")
        self.assertTrue(r.raport()["egalitate"])
        self.assertEqual(r.prezice(CAPAC_ROSU_PLASTIC)["material"], "metal")
        self.assertEqual(scor(r), 2)

    def test_ambele_modele_simple_au_acelasi_scor_initial(self):
        r = Robotel(ANTRENARE)
        self.assertEqual(r.modele["culoare"]["corecte"], 6)
        self.assertEqual(r.modele["conductivitate"]["corecte"], 6)

    def test_un_capac_rosu_din_plastic_schimba_regula(self):
        r = Robotel(ANTRENARE + [CAPAC_ROSU_PLASTIC])
        self.assertEqual(r.regula, "conductivitate")
        self.assertEqual(scor(r), 6)

    def test_exemple_repetitive_nu_schimba_regula_dar_misca_probabilitatea(self):
        inainte = Robotel(ANTRENARE)
        dupa = Robotel(ANTRENARE + [("pahar", "albastru", "plastic", False)] * 2)
        self.assertEqual(dupa.regula, "culoare")
        self.assertEqual(scor(dupa), 2)
        self.assertNotEqual(inainte.prezice(CAPAC_ROSU_PLASTIC)["p_metal"], dupa.prezice(CAPAC_ROSU_PLASTIC)["p_metal"])

    def test_exemple_variate_repara_modelul_pe_ambele(self):
        r = Robotel(ANTRENARE + [CAPAC_ROSU_PLASTIC, CUTIE_ALBASTRA_METAL])
        g = r.raport()["modele"]["ambele"]["greutati"]
        self.assertGreater(g["conductivitate"], g["culoare"])

    def test_ordinea_schimba_departajarea(self):
        r = Robotel(ANTRENARE, ordine=["conductivitate", "culoare"])
        self.assertEqual(r.regula, "conductivitate")
        self.assertEqual(scor(r), 6)


class CodElev(unittest.TestCase):
    def test_toate_variantele_ruleaza_dupa_completare(self):
        for fisier in sorted(Path("variante").glob("varianta_*.py")):
            cod = fisier.read_text(encoding="utf-8")
            cod = cod.replace('predictia_mea="..."', 'predictia_mea="metal"')
            cod = cod.replace('test("...", "...", "..."', 'test("cutie", "albastru", "metal"')
            with self.subTest(fisier.name):
                r = ruleaza(cod)
                self.assertTrue(r["ok"], r.get("eroare"))
                self.assertGreaterEqual(len(r["teste"]), 2)

    def test_variantele_nemodificate_cer_predictia(self):
        r = ruleaza(Path("variante/varianta_1.py").read_text(encoding="utf-8"))
        self.assertFalse(r["ok"])
        self.assertIn("Completează", r["eroare"]["mesaj"])

    def test_cod_periculos_este_refuzat(self):
        for cod in ['import os', '__import__("os").system("ls")', 'open("x")', 'test(*[1])', 'x = [i for i in range(9)]']:
            with self.subTest(cod):
                self.assertFalse(ruleaza(cod)["ok"])

    def test_diacritice_si_sinonime(self):
        r = ruleaza('test("capac", "Roșu", "plastic", predictia_mea="Metal")')
        self.assertTrue(r["ok"])
        self.assertEqual(r["teste"][0]["culoare"], "rosu")


if __name__ == "__main__":
    unittest.main()
