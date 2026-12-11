"use strict";

// Graficul funcției sigmoid și laboratorul cu glisoare din tabul „Cum lucrează modelul”.

function graficSigmoid(z) {
  const latime = 240;
  const inaltime = 120;
  const x = (valoare) => ((valoare + 8) / 16) * (latime - 20) + 10;
  const y = (probabilitate) => inaltime - 18 - probabilitate * (inaltime - 32);

  let curba = "";
  for (let valoare = -8; valoare <= 8; valoare += 0.25) {
    curba += (valoare === -8 ? "M" : "L") + x(valoare).toFixed(1) + " " + y(sigmoid(valoare)).toFixed(1);
  }
  const zPeGrafic = Math.max(-8, Math.min(8, z));
  const metal = sigmoid(z) > 0.5;

  return `<svg class="sigmoid" viewBox="0 0 ${latime} ${inaltime}" aria-hidden="true">
    <rect class="zona-metal" x="10" y="${y(1)}" width="${latime - 20}" height="${y(0.5) - y(1)}"/>
    <line class="ax" x1="10" y1="${y(0)}" x2="${latime - 10}" y2="${y(0)}"/>
    <line class="jumatate" x1="10" y1="${y(0.5)}" x2="${latime - 10}" y2="${y(0.5)}"/>
    <path class="curba" d="${curba}"/>
    <circle class="${metal ? "punct metal" : "punct"}" cx="${x(zPeGrafic)}" cy="${y(sigmoid(z))}" r="6"/>
    <text x="${latime - 12}" y="${y(1) + 12}" text-anchor="end">metal</text>
    <text x="${latime - 12}" y="${y(0) - 4}" text-anchor="end">plastic</text>
    <text x="12" y="${y(0.5) - 4}">0,5</text>
    <text x="10" y="${inaltime - 3}">z = −8</text>
    <text x="${latime - 10}" y="${inaltime - 3}" text-anchor="end">z = +8</text></svg>`;
}

// Laboratorul: elevul mută w și b și vede imediat calculul.
function actualizeazaLaborator() {
  const w = Number(element("glisor-w").value);
  const b = Number(element("glisor-b").value);
  const x = Number(valoareComutator("x"));
  const z = w * x + b;
  const probabilitate = sigmoid(z);

  element("valoare-w").textContent = w.toFixed(2);
  element("valoare-b").textContent = b.toFixed(2);
  element("laborator-rezultat").innerHTML = `
    <p class="mono">z = ${w.toFixed(2)} · ${x} + (${b.toFixed(2)}) = <b>${z.toFixed(2)}</b><br>
    p = 1 / (1 + e<sup>${(-z).toFixed(2)}</sup>) = <b>${probabilitate.toFixed(3)}</b><br>
    Răspuns: <b class="raspuns-mare">${probabilitate > 0.5 ? "metal" : "plastic"}</b></p>
    ${graficSigmoid(z)}`;
}

element("glisor-w").addEventListener("input", actualizeazaLaborator);
element("glisor-b").addEventListener("input", actualizeazaLaborator);
document.addEventListener("comutator", (eveniment) => {
  if (eveniment.detail.camp === "x") actualizeazaLaborator();
});

actualizeazaLaborator();
