# Ghid pentru mentori: Roboțelul care a învățat regula greșită

Atelier de o oră, individual, pentru adolescenți de la 14 ani.
Întrebarea centrală: **Cum dovedești ce indiciu folosește roboțelul?**

## Pornire (2 minute)

Pe laptopul mentorului, cu Python 3.8 sau mai nou. Nu trebuie instalat nimic altceva.

```bash
python3 server.py
```

Terminalul afișează două adrese:

- `http://localhost:8000` pentru laptopul mentorului;
- `http://192.168.x.x:8000` pentru elevi. Scrie-o pe tablă.

Laptopurile elevilor trebuie să fie în aceeași rețea Wi-Fi cu mentorul. Dacă portul 8000 e ocupat: `python3 server.py 8080`.

**Verificare înainte de atelier:** `python3 -m unittest discover tests` trebuie să afișeze `OK`.

## Împărțirea variantelor

Fiecare elev primește o variantă printr-un link direct. Numărați în sală 1, 2, 3, 4, 5, 1, 2…

| Link | Provocare | Nivel |
|---|---|---|
| `…:8000/?v=1` | Schimbă doar culoarea | începător |
| `…:8000/?v=2` | Două ipoteze, test care le deosebește | începător+ |
| `…:8000/?v=3` | Un exemplu nou de antrenare | intermediar |
| `…:8000/?v=4` | Exemple repetitive contra variate | intermediar |
| `…:8000/?v=5` | Modelul pe culoare contra modelul pe conductivitate | avansat |

Elevul poate schimba varianta din meniu. Codul se salvează în browser.

## Structura orei

| Timp | Ce facem |
|---|---|
| 0–12 min | **La tablă, fără cod.** Povestea roboțelului. Arătăm cele 6 exemple de antrenare: roșu = metal, albastru = plastic. Întrebăm sala: „Ce regulă a învățat?” Explicăm regresia logistică în patru pași (vezi mai jos). |
| 12–17 min | Elevii deschid linkul. Arătăm un `test(...)` și butonul Rulează. |
| 17–35 min | **Investigație.** Două teste care diferă printr-un singur atribut. Întâi predicția, apoi rularea. |
| 35–50 min | **Reparare.** `exemplu(...)`, reantrenare, comparație înainte/după pe aceleași 6 cazuri. Apoi butonul „Arată cum gândește roboțelul”. |
| 50–60 min | Concluzii la tablă: cine a dovedit regula și cu ce test. |

Un mentor vorbește la tablă, celălalt circulă prin sală.

## Ce explicăm la tablă: regresia logistică în patru pași

Același conținut apare în aplicație, la tab-ul „Cum lucrează modelul”.

1. **Obiect → numere.** roșu = 1, albastru = 0, conduce = 1, nu conduce = 0.
2. **Scor.** `z = w · x + b`. Greutatea `w` spune cât contează indiciul.
3. **Probabilitate.** `p = sigmoid(z) = 1 / (1 + e^(−z))`. Peste 0,5 înseamnă metal.
4. **Antrenare.** Modelul își ajustează greutățile de 500 de ori, ca să greșească tot mai puțin pe exemple (gradient descent).

Exemplu de calcul la tablă, pentru un capac roșu, cu modelul antrenat pe culoare:
`z = 7,75 · 1 − 3,67 = 4,08`, iar `p = sigmoid(4,08) ≈ 0,98`, deci metal. Greșit: capacul e din plastic.

**Cum își alege roboțelul regula.** Antrenează un model doar pe culoare și unul doar pe conductivitate. Îl păstrează pe cel care greșește mai puțin pe exemplele de antrenare. La început, amândouă au 6/6, deci e egalitate. Câștigă primul din listă, adică culoarea.

## Rezultate așteptate (pentru mentor)

Scorul este măsurat pe cele 6 cazuri de evaluare, care nu sunt folosite la antrenare.

| Situație | Regula aleasă | Scor |
|---|---|---|
| Datele inițiale | culoare (egalitate) | 2/6 |
| + capac roșu din plastic | conductivitate | 6/6 |
| + cutie albastră din metal | conductivitate | 6/6 |
| + 2 exemple repetitive (ex. pahar albastru din plastic) | culoare | 2/6, dar probabilitățile se mișcă puțin |
| `ordine = ["conductivitate", "culoare"]`, fără exemple | conductivitate | 6/6 |

Cel mai bun test de investigație: același obiect, aceeași conductivitate, culoare diferită.
De exemplu, un capac din plastic albastru și unul roșu. Roboțelul spune plastic, apoi metal. Asta dovedește că se uită la culoare.

**Mesajul de final.** Două modele pot avea același scor pe datele de antrenare și totuși să răspundă diferit pe obiecte noi. Testele bine alese și exemplele variate arată ce a învățat de fapt modelul.

## Probleme frecvente

- **„Completează predicția”**: elevul a lăsat `"..."`. Trebuie scris `"metal"` sau `"plastic"`.
- **„Python nu înțelege rândul acesta”**: de obicei lipsește o ghilimea, o virgulă sau o paranteză.
- **„Nu pot vorbi cu serverul”**: serverul s-a oprit sau elevul nu e în aceeași rețea.
- **Elevul vrea să scrie alt Python**: platforma acceptă doar `test`, `exemplu`, `ipoteza`, `ordine`, `arata_modele`. E intenționat: codul elevilor nu este executat, ci doar citit.

## Fișiere

- `robotel/model.py`: regresia logistică (după Sigmoid ML Handbook, cap. 6), fără numpy.
- `robotel/robot.py`: alegerea regulii (cel mai bun model pe antrenare, departajare după `ordine`).
- `robotel/date.py`: cele 6 exemple de antrenare și cele 6 cazuri de evaluare.
- `robotel/rulare.py`: citirea sigură a codului elevului.
- `variante/`: cele cinci variante de pornire.
- `static/`: interfața web.
