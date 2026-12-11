"""
Rulează codul scris de elev.

Codul NU este executat cu exec(). Îl citim cu modulul `ast` și acceptăm
doar câteva instrucțiuni simple:

    test("capac", "rosu", "plastic", predictia_mea="metal")
    exemplu("capac", "rosu", "plastic")
    ordine = ["culoare", "conductivitate"]
    ipoteza = "culoare"
    arata_modele = True

Orice altceva primește un mesaj de eroare prietenos, cu numărul rândului.
"""

import ast
import unicodedata

from .date import ANTRENARE, ATRIBUTE, CULORI, EVALUARE, MATERIALE
from .robot import Robotel, prezice

MAX_TESTE = 6
MAX_EXEMPLE = 2
MAX_CARACTERE = 4000

SINONIME = {
    "rosu": "rosu", "rosie": "rosu", "red": "rosu",
    "albastru": "albastru", "albastra": "albastru", "blue": "albastru",
    "metal": "metal", "metalic": "metal", "metalica": "metal",
    "plastic": "plastic",
    "culoare": "culoare", "culoarea": "culoare", "color": "culoare",
    "conductivitate": "conductivitate", "conductivitatea": "conductivitate",
    "conduce": "conductivitate",
}


class EroareElev(Exception):
    def __init__(self, rand, mesaj):
        super().__init__(mesaj)
        self.rand = rand
        self.mesaj = mesaj


def normalizeaza(text):
    """„Roșu” → „rosu”: fără diacritice, litere mici, fără spații."""
    text = unicodedata.normalize("NFKD", str(text).strip().lower())
    return "".join(c for c in text if not unicodedata.combining(c))


def cuvant(valoare, permise, ce, rand):
    if not isinstance(valoare, str):
        raise EroareElev(rand, f"{ce} trebuie scrisă între ghilimele, de exemplu \"{permise[0]}\".")
    v = SINONIME.get(normalizeaza(valoare), normalizeaza(valoare))
    if v in ("", "...", "…"):
        optiuni = " sau ".join(f'"{p}"' for p in permise)
        raise EroareElev(rand, f"Completează {ce}: înlocuiește ... cu {optiuni}.")
    if v not in permise:
        optiuni = " sau ".join(f'"{p}"' for p in permise)
        raise EroareElev(rand, f'Nu cunosc {ce} "{valoare}". Folosește {optiuni}.')
    return v


def literal(nod, rand):
    try:
        return ast.literal_eval(nod)
    except (SyntaxError, ValueError, TypeError, RecursionError, MemoryError):
        raise EroareElev(rand, "Aici pot fi doar valori simple: text între ghilimele, True/False sau o listă.")


def nume_obiect(valoare, rand):
    try:
        nume = str(valoare).strip()
    except (ValueError, RecursionError, MemoryError):
        raise EroareElev(rand, "Scrie un nume simplu pentru obiect.")
    caractere = []
    for caracter in nume:
        if unicodedata.category(caracter) not in ("Cc", "Cf", "Cs"):
            caractere.append(caracter)
    nume = "".join(caractere).strip()
    if nume in ("", "...", "…"):
        raise EroareElev(rand, 'Dă un nume obiectului, de exemplu "capac", "cheie" sau "lingură".')
    return nume[:24]


def obiect_din_apel(apel, rand, cu_predictie):
    """Citește argumentele din test(...) sau exemplu(...)."""
    nume_functie = apel.func.id
    pozitionale = ["obiect", "culoare", "material"]
    if len(apel.args) > 3:
        raise EroareElev(rand, f"{nume_functie}() primește trei valori: obiectul, culoarea și materialul.")
    valori = {pozitionale[i]: literal(a, rand) for i, a in enumerate(apel.args)}

    permise = set(pozitionale) | {"conduce"} | ({"predictia_mea"} if cu_predictie else set())
    for argument in apel.keywords:
        parametru = argument.arg
        if parametru not in permise:
            raise EroareElev(rand, f"{nume_functie}() nu cunoaște parametrul \"{parametru}\". Poți folosi: {', '.join(sorted(permise))}.")
        if parametru in valori:
            raise EroareElev(rand, f'Parametrul "{parametru}" apare de două ori.')
        valori[parametru] = literal(argument.value, rand)

    for camp in pozitionale:
        if camp not in valori:
            articulat = {"obiect": "obiectul", "culoare": "culoarea", "material": "materialul"}[camp]
            raise EroareElev(rand, f"Lipsește {articulat}. Ai pus virgulă între valori? Exemplu: {nume_functie}(\"capac\", \"rosu\", \"plastic\")")

    nume = nume_obiect(valori["obiect"], rand)
    culoare = cuvant(valori["culoare"], CULORI, "culoarea", rand)
    material = cuvant(valori["material"], MATERIALE, "materialul", rand)

    # Dacă elevul nu spune altfel, metalul conduce curentul, iar plasticul nu.
    conduce = valori.get("conduce", material == "metal")
    if not isinstance(conduce, bool):
        raise EroareElev(rand, "conduce trebuie să fie True sau False (cu literă mare).")

    predictia = valori.get("predictia_mea")
    if predictia is not None:
        predictia = cuvant(predictia, MATERIALE, "predicția", rand)

    return (nume, culoare, material, conduce), predictia


def citeste(cod):
    """Transformă codul elevului într-o configurație. Ridică EroareElev."""
    if len(cod) > MAX_CARACTERE:
        raise EroareElev(1, "Codul este prea lung pentru acest experiment.")
    try:
        arbore = ast.parse(cod)
    except SyntaxError as exceptie:
        raise EroareElev(exceptie.lineno or 1, f"Python nu înțelege rândul acesta ({exceptie.msg}). Verifică ghilimelele, virgulele și parantezele.")
    except (RecursionError, MemoryError, ValueError):
        raise EroareElev(1, "Python nu poate citi codul. Încearcă să-l simplifici.")

    config = {"teste": [], "exemple": [], "ordine": None, "ipoteza": None, "arata_modele": False}

    for instr in arbore.body:
        rand = instr.lineno

        if isinstance(instr, ast.Expr) and isinstance(instr.value, ast.Call) and isinstance(instr.value.func, ast.Name):
            functie = instr.value.func.id
            if functie == "test":
                if len(config["teste"]) >= MAX_TESTE:
                    raise EroareElev(rand, f"Ajung {MAX_TESTE} teste. Alege-le pe cele mai bune.")
                obiect, predictia = obiect_din_apel(instr.value, rand, cu_predictie=True)
                config["teste"].append({"rand": rand, "obiect": obiect, "predictia_mea": predictia})
                continue
            if functie == "exemplu":
                if len(config["exemple"]) >= MAX_EXEMPLE:
                    raise EroareElev(rand, f"Poți adăuga cel mult {MAX_EXEMPLE} exemple de antrenare. Scoate unul ca să compari corect.")
                obiect, _ = obiect_din_apel(instr.value, rand, cu_predictie=False)
                config["exemple"].append({"rand": rand, "obiect": obiect})
                continue
            raise EroareElev(rand, f"Nu cunosc funcția {functie}(). Poți folosi test(...) și exemplu(...).")

        if isinstance(instr, ast.Assign) and len(instr.targets) == 1 and isinstance(instr.targets[0], ast.Name):
            variabila = instr.targets[0].id
            valoare = literal(instr.value, rand)
            if variabila == "ordine":
                if not isinstance(valoare, list) or not valoare:
                    raise EroareElev(rand, 'ordine trebuie să fie o listă, de exemplu ["conductivitate", "culoare"].')
                ordine = [cuvant(v, ATRIBUTE, "indiciul", rand) for v in valoare]
                if sorted(ordine) != sorted(ATRIBUTE):
                    raise EroareElev(rand, 'ordine trebuie să conțină o singură dată "culoare" și "conductivitate".')
                config["ordine"] = ordine
            elif variabila == "ipoteza":
                config["ipoteza"] = cuvant(valoare, ATRIBUTE, "ipoteza", rand)
            elif variabila == "arata_modele":
                if not isinstance(valoare, bool):
                    raise EroareElev(rand, "arata_modele trebuie să fie True sau False.")
                config["arata_modele"] = valoare
            else:
                raise EroareElev(rand, f"Variabila {variabila} nu este folosită de roboțel. Poți schimba: ordine, ipoteza, arata_modele.")
            continue

        raise EroareElev(rand, "Pe acest rând poți scrie doar test(...), exemplu(...) sau o setare (ordine, ipoteza, arata_modele).")

    return config


def ca_dict(obiect):
    nume, culoare, material, conduce = obiect
    return {"obiect": nume, "culoare": culoare, "material": material, "conduce": conduce}


def toate_modelele(robot, obiect):
    return {nume: prezice(m, obiect) for nume, m in robot.modele.items()}


def ruleaza(cod):
    try:
        config = citeste(cod)
    except EroareElev as e:
        return {"ok": False, "eroare": {"rand": e.rand, "mesaj": e.mesaj}}

    ordine = config["ordine"]
    inainte = Robotel(ANTRENARE, ordine)
    adaugate = [e["obiect"] for e in config["exemple"]]
    dupa = Robotel(ANTRENARE + adaugate, ordine) if adaugate else None

    def rezultat(obiect, extra=None):
        r = ca_dict(obiect)
        r.update(extra or {})
        r["inainte"] = inainte.prezice(obiect)
        r["dupa"] = dupa.prezice(obiect) if dupa else None
        r["modele_inainte"] = toate_modelele(inainte, obiect)
        r["modele_dupa"] = toate_modelele(dupa, obiect) if dupa else None
        return r

    teste = [rezultat(t["obiect"], {"rand": t["rand"], "predictia_mea": t["predictia_mea"]}) for t in config["teste"]]
    evaluare = [rezultat(o) for o in EVALUARE]

    def scor(cheie):
        return sum(1 for r in evaluare if r[cheie] and r[cheie]["material"] == r["material"])

    return {
        "ok": True,
        "config": {
            "ordine": inainte.ordine,
            "ipoteza": config["ipoteza"],
            "arata_modele": config["arata_modele"],
        },
        "antrenare": {
            "initiale": [ca_dict(o) for o in ANTRENARE],
            "adaugate": [dict(ca_dict(e["obiect"]), rand=e["rand"]) for e in config["exemple"]],
        },
        "inainte": inainte.raport(),
        "dupa": dupa.raport() if dupa else None,
        "teste": teste,
        "evaluare": evaluare,
        "scor": {"inainte": scor("inainte"), "dupa": scor("dupa") if dupa else None, "total": len(evaluare)},
    }
