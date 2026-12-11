"use strict";

// Pornirea paginii: variantele, taburile, rularea și bara misiunii.

const stare = {
  variante: [],
  varianta: null,
  rulari: [],
  regulaVizibila: localStorage.getItem("robotel.regula") === "1",
};

/* ---------- Variantele ---------- */

async function incarcaVariante() {
  const raspuns = await fetch("/api/variante");
  stare.variante = await raspuns.json();

  let butoane = "";
  for (let i = 0; i < stare.variante.length; i++) {
    butoane += `<button class="buton-varianta" data-id="${stare.variante[i].id}" title="${escapeaza(stare.variante[i].titlu)}">${i + 1}</button>`;
  }
  element("butoane-variante").innerHTML = butoane;

  // Mentorul poate da un link direct, de exemplu ?v=3.
  const dinLink = new URLSearchParams(location.search).get("v");
  const dorita = dinLink ? "varianta_" + dinLink : localStorage.getItem("robotel.varianta");
  const exista = stare.variante.some((varianta) => varianta.id === dorita);
  alegeVarianta(exista ? dorita : stare.variante[0].id);
}

element("butoane-variante").addEventListener("click", (eveniment) => {
  const buton = eveniment.target.closest("[data-id]");
  if (buton) alegeVarianta(buton.dataset.id);
});

function alegeVarianta(id) {
  stare.varianta = stare.variante.find((varianta) => varianta.id === id);
  stare.rulari = [];
  localStorage.setItem("robotel.varianta", id);
  for (const buton of document.querySelectorAll(".buton-varianta")) {
    buton.classList.toggle("ales", buton.dataset.id === id);
  }
  // Titlul vine din primul rând al fișierului: „Varianta 1: Schimbă doar culoarea”.
  element("titlu-varianta").textContent = stare.varianta.titlu.replace(/^Varianta \d+:\s*/, "");
  editor.setValue(localStorage.getItem("robotel.cod." + id) ?? stare.varianta.cod);
  element("rezultate").innerHTML = "";
  arataEroare(null);
  actualizeazaMisiunea(null);
  robotelSpune("neutru", "Scrie două teste și apasă <b>Rulează</b>. Îți spun ce cred despre fiecare obiect.");
}

editor.on("change", () => {
  if (stare.varianta) localStorage.setItem("robotel.cod." + stare.varianta.id, editor.getValue());
  marcheazaRandCuEroare(null);
});

element("reporneste").addEventListener("click", () => {
  if (!confirm("Revii la codul inițial al variantei? Modificările tale se pierd.")) return;
  localStorage.removeItem("robotel.cod." + stare.varianta.id);
  alegeVarianta(stare.varianta.id);
});

/* ---------- Taburile ---------- */

for (const tab of document.querySelectorAll(".tab")) {
  tab.addEventListener("click", () => alegeTab(tab));
}

async function alegeTab(tabAles) {
  for (const tab of document.querySelectorAll(".tab")) {
    tab.classList.toggle("activ", tab === tabAles);
  }
  element("tab-cod").hidden = tabAles.dataset.tab !== "cod";
  element("tab-model").hidden = tabAles.dataset.tab !== "model";
  if (tabAles.dataset.tab === "cod") editor.refresh();

  const fisiere = element("fisiere-model");
  if (tabAles.dataset.tab === "model" && !fisiere.innerHTML) {
    const raspuns = await fetch("/api/model");
    let html = "";
    for (const fisier of await raspuns.json()) {
      html += `<details><summary>${escapeaza(fisier.nume)}</summary><pre>${escapeaza(fisier.cod)}</pre></details>`;
    }
    fisiere.innerHTML = html;
  }
}

/* ---------- Rularea ---------- */

function arataEroare(eroare) {
  const caseta = element("eroare");
  caseta.hidden = !eroare;
  if (eroare) caseta.innerHTML = `<b>Rândul ${eroare.rand}:</b> ${escapeaza(eroare.mesaj)}`;
  marcheazaRandCuEroare(eroare ? eroare.rand : null);
}

async function ruleaza() {
  const buton = element("ruleaza");
  buton.disabled = true;
  robotelSpune("gandeste", "Mă gândesc…");
  try {
    const raspuns = await fetch("/api/ruleaza", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cod: editor.getValue() }),
    });
    const rezultat = await raspuns.json();
    if (!rezultat.ok) {
      arataEroare(rezultat.eroare);
      robotelSpune("confuz", `Nu înțeleg rândul ${rezultat.eroare.rand}. Uită-te la mesajul de sub cod.`);
      return;
    }
    arataEroare(null);
    stare.rulari.push(rezultat);
    afiseazaRezultate(rezultat);
  } catch {
    arataEroare({ rand: 1, mesaj: "Nu pot vorbi cu serverul. Întreabă mentorul dacă este pornit." });
    robotelSpune("confuz", "Nu ajung la server. Cheamă mentorul.");
  } finally {
    buton.disabled = false;
  }
}

element("ruleaza").addEventListener("click", ruleaza);

function afiseazaRezultate(rezultat) {
  element("rezultate").innerHTML = htmlRezultate(rezultat, stare.rulari, stare.regulaVizibila);
  const reactie = reactieRobotel(rezultat);
  robotelSpune(reactie.fata, reactie.text);
  actualizeazaMisiunea(rezultat);
}

// Butonul „Arată / Ascunde” e redesenat la fiecare rulare, așa că ascultăm clicul pe părinte.
element("rezultate").addEventListener("click", (eveniment) => {
  if (!eveniment.target.matches("[data-regula]")) return;
  stare.regulaVizibila = !stare.regulaVizibila;
  localStorage.setItem("robotel.regula", stare.regulaVizibila ? "1" : "0");
  element("rezultate").innerHTML = htmlRezultate(stare.rulari.at(-1), stare.rulari, stare.regulaVizibila);
});

/* ---------- Bara misiunii ---------- */

// Pasul 1: există două teste care diferă printr-un singur atribut.
function areTestePereche(teste) {
  for (let i = 0; i < teste.length; i++) {
    for (let j = i + 1; j < teste.length; j++) {
      if (atributeDiferite(teste[i], teste[j]).length === 1) return true;
    }
  }
  return false;
}

function actualizeazaMisiunea(rezultat) {
  const facute = { teste: false, predictii: false, bonus: false };
  if (rezultat) {
    const teste = rezultat.teste;
    facute.teste = areTestePereche(teste);
    facute.predictii = teste.length >= 2 && teste.every((test) => test.predictia_mea);
    facute.bonus = rezultat.antrenare.adaugate.length > 0;
  }
  for (const pas of document.querySelectorAll("#misiune li")) {
    pas.classList.toggle("facut", facute[pas.dataset.pas]);
  }
}

incarcaVariante();
