# Varianta 1: Schimbă doar culoarea
#
# Misiune: află dacă roboțelul se uită la culoare.
# Fă două teste care diferă printr-un SINGUR lucru: culoarea.
# Scrie înainte ce crezi că va răspunde roboțelul (predictia_mea).

test("capac", "albastru", "plastic", predictia_mea="plastic")
test("capac", "rosu", "plastic", predictia_mea="...")

# Bonus: adaugă un exemplu de antrenare și rulează din nou.
# Se schimbă ceva la cele șase cazuri de evaluare?
# exemplu("capac", "rosu", "plastic")
