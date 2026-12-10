# Varianta 5: Modelul pe culoare contra modelul pe conductivitate
#
# Am antrenat separat trei modele: doar pe culoare, doar pe
# conductivitate și pe ambele. Pe exemplele de antrenare,
# primele două au același scor. Găsește două obiecte noi
# la care dau răspunsuri diferite.

arata_modele = True

test("capac", "rosu", "plastic", predictia_mea="...")
test("...", "...", "...", predictia_mea="...")

# Bonus: adaugă două exemple care schimbă modelul „ambele”.
# Ce greutate crește? Ce greutate scade?
# exemplu("capac", "rosu", "plastic")
# exemplu("cutie", "albastru", "metal")
