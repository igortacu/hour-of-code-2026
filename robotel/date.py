"""
Datele atelierului. Toate obiectele sunt simulate.

Exemplele de antrenare sunt separate de cele șase cazuri de evaluare:
modelul învață doar din ANTRENARE, iar EVALUARE rămâne aceeași la fiecare
rulare, ca elevii să poată compara înainte și după reantrenare.
"""

# Fiecare obiect: (nume, culoare, material, conduce curentul?)
ANTRENARE = [
    ("doză", "rosu", "metal", True),
    ("șurub", "rosu", "metal", True),
    ("monedă", "rosu", "metal", True),
    ("pahar", "albastru", "plastic", False),
    ("jucărie", "albastru", "plastic", False),
    ("pieptene", "albastru", "plastic", False),
]

# Cele șase cazuri comune. Patru dintre ele rup asocierea culoare-material.
EVALUARE = [
    ("capac", "rosu", "plastic", False),
    ("cutie", "albastru", "metal", True),
    ("cheie", "rosu", "metal", True),
    ("sticlă", "albastru", "plastic", False),
    ("lingură", "rosu", "plastic", False),
    ("agrafă", "albastru", "metal", True),
]

CULORI = ("rosu", "albastru")
MATERIALE = ("metal", "plastic")
ATRIBUTE = ("culoare", "conductivitate")


def codifica(obiect, atribute):
    """Transformă un obiect în numere 0/1, doar pentru atributele cerute.

    culoare:        roșu = 1, albastru = 0
    conductivitate: conduce = 1, nu conduce = 0
    """
    _, culoare, _, conduce = obiect
    valori = {
        "culoare": 1 if culoare == "rosu" else 0,
        "conductivitate": 1 if conduce else 0,
    }
    return [valori[a] for a in atribute]


def eticheta(obiect):
    """Materialul real: metal = 1, plastic = 0."""
    return 1 if obiect[2] == "metal" else 0
