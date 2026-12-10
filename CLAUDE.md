# CLAUDE.md

Platformă pentru atelierul Hour of Code „Roboțelul care a învățat regula greșită”.
Codul îl citesc adolescenți de la 14 ani și mentori care trebuie să-l explice la tablă.

## Regula principală: cel mai simplu cod posibil

Scriem mereu codul cel mai simplu care funcționează, ca oricine să-l poată înțelege dintr-o citire.

- Funcții scurte, cu un singur rol. Fără clase dacă o funcție ajunge.
- Nume clare, în română, fără prescurtări: `probabilitate`, nu `p` sau `prob`.
- Un `for` simplu este mai bun decât o expresie „deșteaptă” pe un rând.
- Fără abstracții, straturi sau configurări „pentru mai târziu”. Le adăugăm doar când sunt nevoie.
- Fără biblioteci externe, dacă se poate face cu Python sau JavaScript standard.
- Comentariile explică *de ce* sau pasul de ML din spate, nu repetă codul.
- Dacă o schimbare face codul mai greu de explicat la tablă, căutăm altă cale.

## Proiect

- `robotel/model.py`: regresia logistică (după Sigmoid ML Handbook, cap. 6), fără numpy.
- `robotel/robot.py`: alege indiciul (culoare sau conductivitate) cu cel mai bun scor pe antrenare.
- `robotel/date.py`: exemplele de antrenare și cele 6 cazuri de evaluare, ținute separat.
- `robotel/rulare.py`: citește codul elevului cu `ast`. Nu îl execută niciodată.
- `variante/`: cele cinci variante de pornire pentru elevi.
- `static/`: interfața web (HTML, CSS și JS, fără dependențe).

## Comenzi

```bash
python3 server.py                    # pornește platforma pe portul 8000
python3 -m unittest discover tests   # verifică scenariul înainte de atelier
```

## Git

- Nu adăuga `Co-Authored-By` sau alte linii de atribuire în commituri și PR-uri.
