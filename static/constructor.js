"use strict";

// Constructorul de obiecte: elevul alege atributele cu butoane, iar noi scriem rândul Python.
// Rândul ajunge în editor, ca elevul să vadă legătura dintre butoane și cod.

function numeObiect() {
  // Ghilimelele și backslash-ul ar strica rândul Python, așa că le scoatem.
  const nume = element("nume-obiect").value.replace(/["\\]/g, "").trim();
  return nume || "obiect";
}

function randPython() {
  const tip = valoareComutator("tip");
  const material = valoareComutator("material");
  const conduce = valoareComutator("conduce") === "da";
  let rand = `${tip}("${numeObiect()}", "${valoareComutator("culoare")}", "${material}"`;

  // Scriem conduce doar când e neobișnuit: metalul conduce, plasticul nu.
  if (conduce !== (material === "metal")) rand += `, conduce=${conduce ? "True" : "False"}`;

  if (tip === "test") {
    const predictie = valoareComutator("predictie");
    rand += `, predictia_mea="${predictie ?? "..."}"`;
  }
  return rand + ")";
}

function actualizeazaConstructor() {
  element("camp-predictie").hidden = valoareComutator("tip") !== "test";
  element("rand-nou").textContent = randPython();
}

document.addEventListener("comutator", (eveniment) => {
  // Când alegi materialul, conductivitatea se potrivește singură. O poți schimba după.
  if (eveniment.detail.camp === "material") {
    alegeInComutator("conduce", eveniment.detail.valoare === "metal" ? "da" : "nu");
  }
  actualizeazaConstructor();
});

element("nume-obiect").addEventListener("input", actualizeazaConstructor);

element("adauga-in-cod").addEventListener("click", () => {
  adaugaRandInEditor(randPython(), valoareComutator("tip"));
});

actualizeazaConstructor();
