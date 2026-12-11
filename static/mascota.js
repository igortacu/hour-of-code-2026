"use strict";

// Roboțelul desenat în SVG. Doar fața de pe ecran se schimbă după rezultat.

const FETE = {
  neutru: `
    <ellipse cx="67" cy="79" rx="5" ry="7"/>
    <ellipse cx="93" cy="79" rx="5" ry="7"/>
    <path class="linie" d="M75 93 Q80 98 85 93"/>`,
  gandeste: `
    <ellipse cx="71" cy="75" rx="5" ry="6"/>
    <ellipse cx="97" cy="75" rx="5" ry="6"/>
    <path class="linie" d="M73 95 L87 95"/>`,
  fericit: `
    <path class="linie" d="M60 81 Q67 69 74 81"/>
    <path class="linie" d="M86 81 Q93 69 100 81"/>
    <rect x="71" y="90" width="18" height="7" rx="2"/>`,
  confuz: `
    <circle cx="67" cy="79" r="4"/>
    <path class="linie" d="M88 76 L98 82 M98 76 L88 82"/>
    <path class="linie" d="M70 96 Q75 91 80 96 Q85 101 90 96"/>`,
  surprins: `
    <circle cx="67" cy="78" r="7"/>
    <circle cx="93" cy="78" r="7"/>
    <ellipse cx="80" cy="97" rx="5" ry="6"/>`,
};

function deseneazaRobotel(fata) {
  return `<svg class="robotel" viewBox="0 0 160 150" role="img" aria-label="Roboțelul">
    <path class="stea" d="M138 8 L141 26 L156 30 L141 34 L138 52 L135 34 L120 30 L135 26 Z"/>
    <path class="tulpina" d="M80 40 L80 20"/>
    <ellipse class="frunza" cx="68" cy="17" rx="13" ry="6" transform="rotate(-20 68 17)"/>
    <ellipse class="frunza" cx="93" cy="15" rx="13" ry="6" transform="rotate(18 93 15)"/>
    <circle class="ureche" cx="26" cy="82" r="16"/>
    <circle class="ureche" cx="134" cy="82" r="16"/>
    <rect class="cap" x="30" y="36" width="100" height="90" rx="38"/>
    <rect class="ecran" x="46" y="56" width="68" height="52" rx="12"/>
    <g class="fata">${FETE[fata]}</g>
  </svg>`;
}

// Schimbă fața și textul din balon. Textul poate conține HTML deja escapat.
function robotelSpune(fata, text) {
  const mascota = element("mascota");
  mascota.innerHTML = deseneazaRobotel(fata);
  mascota.className = "mascota " + fata;
  element("balon").innerHTML = text;
}

robotelSpune("neutru", element("balon").innerHTML);
