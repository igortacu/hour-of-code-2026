"""
Cum alege roboțelul regula.

Roboțelul antrenează câte o regresie logistică pentru fiecare indiciu
(doar culoare, doar conductivitate) și păstrează indiciul care separă
cel mai bine exemplele de antrenare. La egalitate, câștigă primul indiciu
din lista ORDINE. Culoarea este pusă prima.
"""

from .date import codifica, eticheta
from .model import LogisticRegression

ORDINE_IMPLICITA = ["culoare", "conductivitate"]


def antreneaza(exemple, atribute):
    """Antrenează o regresie logistică doar pe atributele date."""
    X = [codifica(o, atribute) for o in exemple]
    y = [eticheta(o) for o in exemple]
    model = LogisticRegression().fit(X, y)
    corecte = sum(model.predict(x) == t for x, t in zip(X, y))
    return {
        "atribute": list(atribute),
        "model": model,
        "corecte": corecte,
        "total": len(exemple),
    }


def prezice(antrenat, obiect):
    """Predicția unui model antrenat, cu tot calculul intermediar."""
    model = antrenat["model"]
    x = codifica(obiect, antrenat["atribute"])
    z = model.scor(x)
    p = model.predict_proba(x)
    return {
        "material": "metal" if p > 0.5 else "plastic",
        "p_metal": round(p, 3),
        "z": round(z, 3),
        "intrari": dict(zip(antrenat["atribute"], x)),
    }


def descrie(antrenat):
    """Greutățile modelului, ca să le putem arăta elevilor."""
    coef = antrenat["model"].coef_
    return {
        "atribute": antrenat["atribute"],
        "greutati": {a: round(w, 3) for a, w in zip(antrenat["atribute"], coef)},
        "bias": round(coef[-1], 3),
        "corecte": antrenat["corecte"],
        "total": antrenat["total"],
    }


class Robotel:
    def __init__(self, exemple, ordine=None):
        self.ordine = list(ordine or ORDINE_IMPLICITA)
        self.exemple = list(exemple)

        # Câte un model pentru fiecare indiciu, plus unul pe ambele.
        self.modele = {a: antreneaza(self.exemple, [a]) for a in self.ordine}
        self.modele["ambele"] = antreneaza(self.exemple, ["culoare", "conductivitate"])

        # Alegerea regulii: cel mai bun scor pe antrenare.
        # La egalitate rămâne primul indiciu din ORDINE.
        cel_mai_bun = self.ordine[0]
        for atribut in self.ordine[1:]:
            if self.modele[atribut]["corecte"] > self.modele[cel_mai_bun]["corecte"]:
                cel_mai_bun = atribut
        self.regula = cel_mai_bun

    def prezice(self, obiect):
        return prezice(self.modele[self.regula], obiect)

    def raport(self):
        egalitate = len({self.modele[a]["corecte"] for a in self.ordine}) == 1
        return {
            "regula": self.regula,
            "ordine": self.ordine,
            "egalitate": egalitate,
            "modele": {nume: descrie(m) for nume, m in self.modele.items()},
        }
