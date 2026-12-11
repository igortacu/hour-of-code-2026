"use strict";

// Transformă răspunsul serverului în HTML. Serverul face toate calculele de ML; aici doar afișăm.

/* ---------- Bucăți mici ---------- */

function atributeObiect(obiect) {
  const curent = obiect.conduce ? "conduce" : "nu conduce";
  return `<span class="atribute"><i class="pata ${obiect.culoare}"></i>${CULOARE_AFISATA[obiect.culoare]} · ${curent}</span>`;
}

function semn(corect) {
  return corect ? `<span class="semn corect">✓</span>` : `<span class="semn gresit">✗</span>`;
}

// Bara arată cât de sigur e roboțelul: stânga plastic, dreapta metal.
function baraProbabilitate(inainte, dupa) {
  let marcaje = `<i class="marcaj inainte" style="left:${inainte.p_metal * 100}%"></i>`;
  let legenda = `${procent(inainte.p_metal)} metal`;
  if (dupa) {
    marcaje += `<i class="marcaj dupa" style="left:${dupa.p_metal * 100}%"></i>`;
    legenda = `înainte ${procent(inainte.p_metal)} → după ${procent(dupa.p_metal)} metal`;
  }
  return `<div class="bara-probabilitate">
      <span>plastic</span><div class="pista">${marcaje}</div><span>metal</span>
    </div><p class="legenda">${legenda}</p>`;
}

// Ce s-a întâmplat cu răspunsul după reantrenare.
function textDupa(obiect) {
  if (obiect.dupa.material !== obiect.inainte.material) {
    return `<p class="dupa schimbat"><span class="eticheta">S-a răzgândit</span>
      După reantrenare zice <b>${obiect.dupa.material}</b> ${semn(obiect.dupa.material === obiect.material)}</p>`;
  }
  return `<p class="dupa">După reantrenare zice tot <b>${obiect.dupa.material}</b>,
    dar probabilitatea s-a mutat: ${procent(obiect.inainte.p_metal)} → ${procent(obiect.dupa.p_metal)} metal.</p>`;
}

function intarziere(index) {
  return `style="--intarziere:${index * 0.12}s"`;
}

/* ---------- Testele elevului ---------- */

function cardTest(test, reantrenat, index) {
  const robotul = test.inainte.material;
  let ghicit = "";
  if (test.predictia_mea) {
    ghicit = test.predictia_mea === robotul
      ? `<p class="verdict corect">Ai ghicit ce zice roboțelul.</p>`
      : `<p class="verdict gresit">Roboțelul a zis altceva decât credeai.</p>`;
  }
  const tuAiZis = test.predictia_mea ?? `<span class="lipsa">nu ai scris</span>`;

  return `<article class="card" ${intarziere(index)}>
    <header><h3>${escapeaza(test.obiect)}</h3>${atributeObiect(test)}<span class="rand">rândul ${test.rand}</span></header>
    <div class="predictii">
      <div><small>Tu ai zis</small><b>${tuAiZis}</b></div>
      <div class="robotul"><small>Roboțelul zice</small><b>${robotul}</b></div>
      <div><small>Real</small><b>${test.material} ${semn(robotul === test.material)}</b></div>
    </div>
    ${baraProbabilitate(test.inainte, reantrenat ? test.dupa : null)}
    ${ghicit}
    ${reantrenat ? textDupa(test) : ""}
  </article>`;
}

function atributeDiferite(a, b) {
  const diferite = [];
  if (a.culoare !== b.culoare) diferite.push("culoare");
  if (a.conduce !== b.conduce) diferite.push("conductivitate");
  if (a.material !== b.material) diferite.push("material");
  return diferite;
}

// Concluziile pe care le-ar trage un mentor din testele elevului.
function concluzii(rezultat) {
  const teste = rezultat.teste;
  const mesaje = [];

  // Experimentul corect: două teste care diferă printr-un singur atribut.
  for (let i = 0; i < teste.length; i++) {
    for (let j = i + 1; j < teste.length; j++) {
      const diferite = atributeDiferite(teste[i], teste[j]);
      if (diferite.length !== 1) continue;
      const raspunsuriDiferite = teste[i].inainte.material !== teste[j].inainte.material;
      const urmare = raspunsuriDiferite
        ? "Am dat răspunsuri diferite, deci acest atribut contează pentru mine."
        : "Am dat același răspuns, deci schimbarea asta nu m-a influențat.";
      mesaje.push(`Testele de pe rândurile ${teste[i].rand} și ${teste[j].rand} diferă doar prin <b>${diferite[0]}</b>. ${urmare}`);
    }
  }

  // Un test e decisiv dacă modelul „doar culoare” și modelul „doar conductivitate” răspund diferit.
  const decisive = teste.filter((test) => test.modele_inainte.culoare.material !== test.modele_inainte.conductivitate.material);
  if (decisive.length > 0) {
    const randuri = decisive.map((test) => test.rand).join(", ");
    mesaje.push(`Testul de pe rândul ${randuri} poate deosebi ipotezele: un roboțel atent la culoare și unul atent la conductivitate ar răspunde diferit.`);
  } else if (teste.length > 0) {
    mesaje.push("Niciun test nu deosebește ipotezele. La obiectele tale, culoarea și conductivitatea arată spre același material. Încearcă un obiect care rupe asocierea, de exemplu ceva roșu din plastic.");
  }

  const ipoteza = rezultat.config.ipoteza;
  if (ipoteza && decisive.length) {
    const sustinuta = decisive.every((test) => test.inainte.material === test.modele_inainte[ipoteza].material);
    const verdict = sustinuta
      ? "Testele care deosebesc ipotezele o susțin."
      : "Testele care deosebesc ipotezele o contrazic. Schimbă ipoteza și rulează din nou.";
    mesaje.push(`Ipoteza ta este <b>${ipoteza}</b>. ${verdict}`);
  }
  return mesaje;
}

function sectiuneTeste(rezultat) {
  const teste = rezultat.teste;
  if (!teste.length) {
    return `<section><h2>Testele tale</h2>
      <p class="nota">Nu ai scris încă niciun <code>test(...)</code>. Folosește butoanele din stânga sau scrie direct în cod.</p></section>`;
  }
  const reantrenat = rezultat.dupa !== null;
  let carduri = "";
  for (let i = 0; i < teste.length; i++) carduri += cardTest(teste[i], reantrenat, i);

  let lista = "";
  for (const mesaj of concluzii(rezultat)) lista += `<li>${mesaj}</li>`;

  return `<section><h2>Testele tale</h2>
    <div class="carduri">${carduri}</div>
    <h3>Ce am aflat</h3><ul class="concluzii">${lista}</ul></section>`;
}

/* ---------- Cele șase cazuri de evaluare ---------- */

function cardEvaluare(obiect, reantrenat, index) {
  const schimbat = reantrenat && obiect.dupa.material !== obiect.inainte.material;
  let dupa = "";
  if (reantrenat) {
    dupa = `<p><small>După</small> ${obiect.dupa.material} ${semn(obiect.dupa.material === obiect.material)}
      <span class="procent">${procent(obiect.dupa.p_metal)}</span></p>`;
  }
  return `<article class="card mic ${schimbat ? "schimbat" : ""}" ${intarziere(index)}>
    ${schimbat ? `<span class="eticheta">S-a răzgândit</span>` : ""}
    <h3>${escapeaza(obiect.obiect)}</h3>${atributeObiect(obiect)}
    <p><small>Real</small> <b>${obiect.material}</b></p>
    <p><small>Înainte</small> ${obiect.inainte.material} ${semn(obiect.inainte.material === obiect.material)}
      <span class="procent">${procent(obiect.inainte.p_metal)}</span></p>
    ${dupa}
  </article>`;
}

function sectiuneEvaluare(rezultat) {
  const scor = rezultat.scor;
  const reantrenat = rezultat.dupa !== null;
  let carduri = "";
  for (let i = 0; i < rezultat.evaluare.length; i++) carduri += cardEvaluare(rezultat.evaluare[i], reantrenat, i);

  let tabla = `<span class="scor-mare">${scor.inainte}<small>/${scor.total}</small></span>`;
  if (reantrenat) tabla += `<span class="sageata">→</span><span class="scor-mare scor-dupa">${scor.dupa}<small>/${scor.total}</small></span>`;

  const nota = reantrenat
    ? "Procentul arată cât de sigur e roboțelul că obiectul e din metal."
    : `Adaugă un <code>exemplu(...)</code> ca să vezi scorul după reantrenare.`;

  return `<section><div class="titlu-scor"><h2>Cele 6 cazuri de evaluare</h2><div class="scor">${tabla}</div></div>
    <p class="nota">Aceleași șase obiecte la fiecare rulare. Roboțelul nu le-a văzut la antrenare. ${nota}</p>
    <div class="carduri grila">${carduri}</div></section>`;
}

/* ---------- Datele de antrenare ---------- */

function sectiuneAntrenare(rezultat) {
  let lista = "";
  for (const obiect of rezultat.antrenare.initiale) {
    lista += `<li><i class="pata ${obiect.culoare}"></i>${escapeaza(obiect.obiect)} <small>${obiect.material}</small></li>`;
  }
  for (const obiect of rezultat.antrenare.adaugate) {
    lista += `<li class="adaugat"><i class="pata ${obiect.culoare}"></i>${escapeaza(obiect.obiect)} <small>${obiect.material}, adăugat de tine</small></li>`;
  }
  return `<section><h2>Exemplele din care învață</h2><ul class="exemple">${lista}</ul></section>`;
}

/* ---------- Trei modele ---------- */

const INTRARI_MODEL = {
  culoare: "culoare",
  conductivitate: "conductivitate",
  ambele: "culoare și conductivitate",
};

function sectiuneModele(rezultat) {
  const reantrenat = rezultat.dupa !== null;
  const modele = ["culoare", "conductivitate", "ambele"];

  let antet = "<th>Obiect</th>";
  for (const model of modele) {
    let scorAntrenare = `${rezultat.inainte.modele[model].corecte}/${rezultat.inainte.modele[model].total}`;
    if (reantrenat) scorAntrenare += ` → ${rezultat.dupa.modele[model].corecte}/${rezultat.dupa.modele[model].total}`;
    const nume = model === "ambele" ? "Ambele" : "Doar " + model;
    antet += `<th>${nume}<br><small>intrări: ${INTRARI_MODEL[model]}<br>antrenare ${scorAntrenare}</small></th>`;
  }

  let randuri = "";
  for (const obiect of [...rezultat.teste, ...rezultat.evaluare]) {
    randuri += `<tr><td><b>${escapeaza(obiect.obiect)}</b><br>${atributeObiect(obiect)}</td>`;
    for (const model of modele) {
      const inainte = obiect.modele_inainte[model].material;
      const dupa = reantrenat ? obiect.modele_dupa[model].material : inainte;
      randuri += inainte === dupa
        ? `<td>${inainte} ${semn(inainte === obiect.material)}</td>`
        : `<td class="schimbat"><b>${inainte} → ${dupa}</b> ${semn(dupa === obiect.material)}</td>`;
    }
    randuri += "</tr>";
  }

  return `<section><h2>Trei modele, aceleași obiecte</h2>
    <p class="nota">Pe exemplele de antrenare, modelul pe culoare și cel pe conductivitate au același scor. Pe obiecte noi pot răspunde diferit.${reantrenat ? " Lime: modelul s-a răzgândit după reantrenare." : ""}</p>
    <div class="tabel"><table><thead><tr>${antet}</tr></thead><tbody>${randuri}</tbody></table></div></section>`;
}

/* ---------- Cum gândește roboțelul ---------- */

function blocRegula(raport, titlu, regulaAnterioara) {
  const schimbata = regulaAnterioara && regulaAnterioara !== raport.regula;
  let randuri = "";
  for (const indiciu of raport.ordine) {
    const model = raport.modele[indiciu];
    const ales = indiciu === raport.regula;
    randuri += `<tr class="${ales ? "ales" : ""}"><td>doar ${indiciu}</td><td>${model.corecte}/${model.total}</td>
      <td class="mono">w = ${model.greutati[indiciu].toFixed(2)}, b = ${model.bias.toFixed(2)}</td></tr>`;
  }
  const ambele = raport.modele.ambele;
  randuri += `<tr><td>ambele</td><td>${ambele.corecte}/${ambele.total}</td>
    <td class="mono">w culoare = ${ambele.greutati.culoare.toFixed(2)}, w curent = ${ambele.greutati.conductivitate.toFixed(2)}</td></tr>`;

  const egalitate = raport.egalitate ? `<p class="nota">Egalitate. Câștigă primul din ordine: <b>${raport.ordine[0]}</b>.</p>` : "";
  return `<div><h3>${titlu}</h3>
    <p>Se uită la <span class="regula ${schimbata ? "schimbata" : ""}">${raport.regula}</span>${schimbata ? " (s-a schimbat)" : ""}</p>
    <div class="tabel"><table><thead><tr><th>Model</th><th>Corecte</th><th>Greutăți</th></tr></thead><tbody>${randuri}</tbody></table></div>${egalitate}</div>`;
}

// Pașii regresiei logistice, cu numerele reale ale obiectului.
function calcul(obiect, raport, predictie, titlu) {
  const indiciu = raport.regula;
  const model = raport.modele[indiciu];
  const x = predictie.intrari[indiciu];
  const w = model.greutati[indiciu];
  const b = model.bias;
  const sens = indiciu === "culoare" ? (x ? "roșu" : "albastru") : (x ? "conduce" : "nu conduce");
  const concluzie = predictie.p_metal > 0.5 ? "peste 0,5, deci metal" : "sub 0,5, deci plastic";

  return `<div class="calcul"><p class="mono"><b>${titlu}</b>, se uită la ${indiciu}<br>
    ${escapeaza(obiect.obiect)}: ${indiciu} = <b>${x}</b> (${sens})<br>
    z = ${w.toFixed(2)} · ${x} + (${b.toFixed(2)}) = <b>${predictie.z.toFixed(2)}</b><br>
    p = <b>${predictie.p_metal.toFixed(3)}</b>, ${concluzie}</p>${graficSigmoid(predictie.z)}</div>`;
}

function sectiuneRegula(rezultat, regulaVizibila) {
  if (!regulaVizibila) {
    return `<section class="ascuns"><button class="buton" data-regula>Arată cum gândește roboțelul</button>
      <p class="nota">Încearcă întâi să afli singur din teste. Apoi verifică aici regula, greutățile și calculul.</p></section>`;
  }

  const reantrenat = rezultat.dupa !== null;
  const dupa = reantrenat
    ? blocRegula(rezultat.dupa, "După reantrenare", rezultat.inainte.regula)
    : `<div><h3>După reantrenare</h3><p class="nota">Adaugă un <code>exemplu(...)</code> ca să vezi dacă se schimbă regula.</p></div>`;

  const obiecte = rezultat.teste.length ? rezultat.teste : rezultat.evaluare.slice(0, 1);
  let calcule = "";
  for (const obiect of obiecte) {
    calcule += `<div class="doua-coloane">${calcul(obiect, rezultat.inainte, obiect.inainte, "Înainte")}${
      reantrenat ? calcul(obiect, rezultat.dupa, obiect.dupa, "După") : ""}</div>`;
  }

  return `<section><div class="titlu-scor"><h2>Cum gândește roboțelul</h2><button class="buton mic" data-regula>Ascunde</button></div>
    <div class="doua-coloane">${blocRegula(rezultat.inainte, "Înainte de reantrenare")}${dupa}</div>
    <h3>Calculul pentru ${rezultat.teste.length ? "testele tale" : "un caz de evaluare"}</h3>${calcule}</section>`;
}

/* ---------- Istoricul rulărilor ---------- */

function sectiuneRulari(rulari, regulaVizibila) {
  if (rulari.length < 2) return "";
  let lista = "";
  for (const rulare of rulari) {
    const adaugate = rulare.antrenare.adaugate;
    let text = adaugate.length
      ? adaugate.map((obiect) => `${escapeaza(obiect.obiect)} ${CULOARE_AFISATA[obiect.culoare]} (${obiect.material})`).join(", ")
      : "fără exemple noi";
    text += `. Scor ${rulare.scor.inainte}/6`;
    if (rulare.scor.dupa !== null) text += ` → ${rulare.scor.dupa}/6`;
    if (regulaVizibila) {
      text += `. Regula: ${rulare.inainte.regula}`;
      if (rulare.dupa) text += ` → ${rulare.dupa.regula}`;
    }
    lista += `<li>${text}</li>`;
  }
  return `<section><h2>Rulările tale</h2><ol class="rulari">${lista}</ol></section>`;
}

/* ---------- Ce spune roboțelul în balon ---------- */

function numaraSchimbari(obiecte) {
  let schimbate = 0;
  for (const obiect of obiecte) {
    if (obiect.dupa && obiect.dupa.material !== obiect.inainte.material) schimbate += 1;
  }
  return schimbate;
}

// Alege fața roboțelului și o propoziție scurtă despre rulare.
function reactieRobotel(rezultat) {
  const teste = rezultat.teste;
  const primaConcluzie = concluzii(rezultat)[0] ?? "";

  if (!teste.length) {
    return { fata: "neutru", text: "Am rulat, dar nu ai niciun test. Adaugă două obiecte care diferă printr-un singur atribut." };
  }
  if (rezultat.dupa !== null) {
    const schimbate = numaraSchimbari([...teste, ...rezultat.evaluare]);
    if (schimbate > 0) {
      return { fata: "surprins", text: `Exemplele tale noi m-au făcut să mă răzgândesc la <b>${schimbate}</b> obiecte. Scor: ${rezultat.scor.inainte} → ${rezultat.scor.dupa} din 6.` };
    }
  }

  const cuPredictie = teste.filter((test) => test.predictia_mea);
  const ghicite = cuPredictie.filter((test) => test.predictia_mea === test.inainte.material);
  if (cuPredictie.length && ghicite.length === cuPredictie.length) {
    return { fata: "fericit", text: `Ai ghicit tot ce am zis. ${primaConcluzie}` };
  }
  if (cuPredictie.length) {
    return { fata: "confuz", text: `Te-am surprins la ${cuPredictie.length - ghicite.length} din ${cuPredictie.length} teste. ${primaConcluzie}` };
  }
  return { fata: "neutru", text: `${primaConcluzie} Scrie și <code>predictia_mea</code>, ca să vezi dacă mă cunoști.` };
}

/* ---------- Toată coloana din dreapta ---------- */

function htmlRezultate(rezultat, rulari, regulaVizibila) {
  return [
    sectiuneTeste(rezultat),
    sectiuneEvaluare(rezultat),
    sectiuneAntrenare(rezultat),
    rezultat.config.arata_modele ? sectiuneModele(rezultat) : "",
    sectiuneRegula(rezultat, regulaVizibila),
    sectiuneRulari(rulari, regulaVizibila),
  ].join("");
}
