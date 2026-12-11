"use strict";

// Funcții mici folosite de toate celelalte fișiere.

const CULOARE_AFISATA = { rosu: "roșu", albastru: "albastru" };

function element(id) {
  return document.getElementById(id);
}

// Numele obiectelor vin de la elevi, deci le scriem ca text, nu ca HTML.
function escapeaza(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function procent(probabilitate) {
  return Math.round(probabilitate * 100) + "%";
}

function sigmoid(z) {
  return 1 / (1 + Math.exp(-z));
}

// Un grup de butoane din care alegi unul singur, de exemplu roșu / albastru.
function valoareComutator(camp) {
  return document.querySelector(`.comutator[data-camp="${camp}"] .ales`)?.dataset.valoare ?? null;
}

function alegeInComutator(camp, valoare) {
  for (const buton of document.querySelectorAll(`.comutator[data-camp="${camp}"] button`)) {
    buton.classList.toggle("ales", buton.dataset.valoare === valoare);
  }
}

// Un singur ascultător pentru toate comutatoarele din pagină.
document.addEventListener("click", (eveniment) => {
  const buton = eveniment.target.closest(".comutator button");
  if (!buton) return;
  eveniment.preventDefault();
  const camp = buton.parentElement.dataset.camp;
  alegeInComutator(camp, buton.dataset.valoare);
  document.dispatchEvent(new CustomEvent("comutator", { detail: { camp, valoare: buton.dataset.valoare } }));
});
