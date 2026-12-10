"use strict";

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const state = {
  variante: [],
  curenta: null,
  revelat: localStorage.getItem("robotel.revelat") === "1",
  istoric: [],
  ultim: null,
  eroareRand: null,
};

const NUME_ATRIBUT = { culoare: "culoare", conductivitate: "conductivitate", ambele: "ambele" };
const CULOARE = { rosu: "roșu", albastru: "albastru" };
const HEX = { rosu: "#d64a3b", albastru: "#2f6bd1" };

/* ---------- Iconițe pentru obiecte ---------- */

function icon(nume, culoare) {
  const c = HEX[culoare] || "#888";
  const n = (nume || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");
  const s = `stroke="#1f2a37" stroke-width="1.4" stroke-linejoin="round"`;
  let body;
  if (n.includes("capac")) body = `<ellipse cx="16" cy="20" rx="11" ry="5" fill="${c}" ${s}/><path d="M5 20v-5c0-3 5-5 11-5s11 2 11 5v5" fill="${c}" ${s}/><ellipse cx="16" cy="15" rx="11" ry="5" fill="${c}" ${s} opacity=".85"/>`;
  else if (n.includes("cutie")) body = `<path d="M5 11l11-5 11 5v12l-11 5-11-5z" fill="${c}" ${s}/><path d="M5 11l11 5 11-5M16 16v12" fill="none" ${s}/>`;
  else if (n.includes("cheie")) body = `<circle cx="10" cy="16" r="6" fill="${c}" ${s}/><circle cx="10" cy="16" r="2" fill="#fff" ${s}/><path d="M16 14.5h12v3h-2v3h-3v-3h-7z" fill="${c}" ${s}/>`;
  else if (n.includes("sticl")) body = `<path d="M13 4h6v4l3 4v15a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2V12l3-4z" fill="${c}" ${s}/><rect x="12.5" y="3" width="7" height="3" rx="1" fill="#1f2a37"/>`;
  else if (n.includes("lingur")) body = `<ellipse cx="11" cy="11" rx="6" ry="7.5" fill="${c}" ${s} transform="rotate(-40 11 11)"/><path d="M15 15l12 12" stroke="#1f2a37" stroke-width="4.6" stroke-linecap="round"/><path d="M15 15l12 12" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>`;
  else if (n.includes("agraf")) body = `<path d="M11 26V9a4 4 0 0 1 8 0v14a2.5 2.5 0 0 1-5 0V11" fill="none" stroke="#1f2a37" stroke-width="4.2" stroke-linecap="round"/><path d="M11 26V9a4 4 0 0 1 8 0v14a2.5 2.5 0 0 1-5 0V11" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>`;
  else if (n.includes("doz")) body = `<rect x="9" y="5" width="14" height="22" rx="3" fill="${c}" ${s}/><path d="M9 9h14M9 23h14" ${s}/>`;
  else if (n.includes("surub")) body = `<rect x="9" y="4" width="14" height="6" rx="2" fill="${c}" ${s}/><path d="M13 10h6v16l-3 3-3-3z" fill="${c}" ${s}/><path d="M13 14l6 2M13 18l6 2M13 22l6 2" ${s}/>`;
  else if (n.includes("moned")) body = `<circle cx="16" cy="16" r="11" fill="${c}" ${s}/><circle cx="16" cy="16" r="7.5" fill="none" ${s} opacity=".6"/>`;
  else if (n.includes("pahar")) body = `<path d="M8 6h16l-2 21H10z" fill="${c}" ${s}/><path d="M8.6 11h14.8" ${s} opacity=".6"/>`;
  else if (n.includes("pieptene")) body = `<rect x="4" y="9" width="24" height="6" rx="2" fill="${c}" ${s}/><path d="M7 15v9M10.5 15v9M14 15v9M17.5 15v9M21 15v9M24.5 15v9" stroke="#1f2a37" stroke-width="1.6" stroke-linecap="round"/>`;
  else if (n.includes("jucar")) body = `<circle cx="10" cy="9" r="4" fill="${c}" ${s}/><circle cx="22" cy="9" r="4" fill="${c}" ${s}/><circle cx="16" cy="18" r="9" fill="${c}" ${s}/><circle cx="13" cy="17" r="1.2" fill="#1f2a37"/><circle cx="19" cy="17" r="1.2" fill="#1f2a37"/>`;
  else body = `<path d="M7 9c3-5 15-5 18 0s3 12-2 16-13 3-16-2-3-10 0-14z" fill="${c}" ${s}/>`;
  return `<svg viewBox="0 0 32 32" aria-hidden="true">${body}</svg>`;
}

function obiectHTML(o, mic) {
  const conduce = o.conduce ? "⚡ conduce" : "nu conduce";
  return `<div class="obj">${icon(o.obiect, o.culoare)}<div><div class="name">${esc(o.obiect)}</div>${
    mic ? "" : `<div class="attrs"><span class="chip ${o.culoare}"><span class="dot" style="background:${HEX[o.culoare]}"></span>${CULOARE[o.culoare]}</span><span class="chip">${conduce}</span><span class="chip ${o.material}">${o.material}</span></div>`
  }</div></div>`;
}

const pct = (p) => `${Math.round(p * 100)}%`;
const nesigur = (p) => p > 0.35 && p < 0.65;

function pill(pred, real) {
  if (!pred) return `<span class="muted">—</span>`;
  const cls = nesigur(pred.p_metal) ? "unsure" : pred.material === real ? "ok" : "bad";
  return `<span class="pill ${cls}">${pred.material}</span><span class="pmini">${pct(pred.p_metal)} metal</span>`;
}

/* ---------- Editor ---------- */

const code = $("#code");
const highlight = $("#highlight");
const gutter = $("#gutter");

function coloreaza(text) {
  return text.split("\n").map((linie, i) => {
    let out = "";
    let rest = linie;
    const com = (() => {
      let inStr = null;
      for (let k = 0; k < rest.length; k++) {
        const ch = rest[k];
        if (inStr) { if (ch === inStr) inStr = null; }
        else if (ch === '"' || ch === "'") inStr = ch;
        else if (ch === "#") return k;
      }
      return -1;
    })();
    let comentariu = "";
    if (com >= 0) { comentariu = rest.slice(com); rest = rest.slice(0, com); }
    out = esc(rest)
      .replace(/(&quot;.*?&quot;|&#39;.*?&#39;)/g, '<span class="tk-str">$1</span>')
      .replace(/\b(test|exemplu)(?=\()/g, '<span class="tk-fn">$1</span>')
      .replace(/^(\s*)(ordine|ipoteza|arata_modele)\b/g, '$1<span class="tk-var">$2</span>')
      .replace(/\b(True|False|None)\b/g, '<span class="tk-kw">$1</span>')
      .replace(/\b(predictia_mea|conduce)(?==)/g, '<span class="tk-var">$1</span>');
    if (comentariu) out += `<span class="tk-com">${esc(comentariu)}</span>`;
    const cls = state.eroareRand === i + 1 ? "line-err" : "";
    return cls ? `<span class="${cls}">${out || " "}</span>` : out;
  }).join("\n") + "\n";
}

function actualizeazaEditor() {
  const text = code.value;
  highlight.innerHTML = coloreaza(text);
  const n = text.split("\n").length;
  gutter.innerHTML = Array.from({ length: n }, (_, i) => `<div class="${state.eroareRand === i + 1 ? "err" : ""}">${i + 1}</div>`).join("");
  code.style.height = highlight.scrollHeight + "px";
  code.style.width = Math.max(highlight.scrollWidth, highlight.parentElement.clientWidth) + "px";
  if (state.curenta) localStorage.setItem("robotel.cod." + state.curenta.id, text);
}

code.addEventListener("input", () => { state.eroareRand = null; actualizeazaEditor(); });
code.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); ruleaza(); return; }
  if (e.key === "Tab") {
    e.preventDefault();
    const { selectionStart: a, selectionEnd: b } = code;
    code.setRangeText("    ", a, b, "end");
    actualizeazaEditor();
  }
});

/* ---------- Variante ---------- */

async function incarcaVariante() {
  state.variante = await (await fetch("/api/variante")).json();
  const select = $("#variant");
  select.innerHTML = state.variante.map((v, i) => `<option value="${v.id}">${esc(v.titlu)}</option>`).join("");
  const salvata = localStorage.getItem("robotel.varianta");
  const din_url = new URLSearchParams(location.search).get("v");
  const id = din_url ? `varianta_${din_url}` : salvata;
  alegeVarianta(state.variante.find((v) => v.id === id) ? id : state.variante[0].id);
  select.addEventListener("change", () => alegeVarianta(select.value));
}

function alegeVarianta(id) {
  state.curenta = state.variante.find((v) => v.id === id);
  localStorage.setItem("robotel.varianta", id);
  $("#variant").value = id;
  $("#variant-title").textContent = state.curenta.titlu;
  code.value = localStorage.getItem("robotel.cod." + id) ?? state.curenta.cod;
  state.eroareRand = null;
  state.istoric = [];
  arataEroare(null);
  $("#output").hidden = true;
  $("#empty").hidden = false;
  actualizeazaEditor();
}

$("#reset").addEventListener("click", () => {
  if (!state.curenta) return;
  if (!confirm("Revii la codul inițial al variantei? Modificările tale se pierd.")) return;
  localStorage.removeItem("robotel.cod." + state.curenta.id);
  alegeVarianta(state.curenta.id);
});

/* ---------- Tab-uri ---------- */

document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", async () => {
  document.querySelectorAll(".tab").forEach((x) => x.classList.toggle("active", x === t));
  $("#tab-cod").hidden = t.dataset.tab !== "cod";
  $("#tab-model").hidden = t.dataset.tab !== "model";
  if (t.dataset.tab === "model" && !$("#model-files").dataset.loaded) {
    const fisiere = await (await fetch("/api/model")).json();
    $("#model-files").innerHTML = fisiere.map((f, i) =>
      `<details ${i === 0 ? "open" : ""}><summary>${esc(f.nume)}</summary><pre>${coloreazaPython(f.cod)}</pre></details>`).join("");
    $("#model-files").dataset.loaded = "1";
  }
}));

function coloreazaPython(text) {
  const re = /("""[\s\S]*?"""|"[^"\n]*"|'[^'\n]*'|#[^\n]*|\b(?:def|class|return|for|in|if|else|import|from|and|not|self|None|True|False)\b|\b(?:sigmoid|fit|predict_proba|predict|scor|antreneaza|codifica|eticheta|prezice|descrie)\b(?=\())/g;
  let out = "", last = 0, m;
  while ((m = re.exec(text))) {
    out += esc(text.slice(last, m.index));
    const tok = m[0];
    const cls = tok.startsWith("#") ? "tk-com" : /^["']/.test(tok) ? "tk-str" : /^[a-z_]+$/.test(tok) && /\($/.test(text.slice(m.index + tok.length, m.index + tok.length + 1)) ? "tk-fn" : "tk-kw";
    out += `<span class="${cls}">${esc(tok)}</span>`;
    last = m.index + tok.length;
  }
  return out + esc(text.slice(last));
}

/* ---------- Rulare ---------- */

function arataEroare(err) {
  const box = $("#error");
  if (!err) { box.hidden = true; state.eroareRand = null; actualizeazaEditor(); return; }
  box.hidden = false;
  box.innerHTML = `<b>Rândul ${err.rand}:</b> ${esc(err.mesaj)}`;
  state.eroareRand = err.rand;
  actualizeazaEditor();
}

async function ruleaza() {
  const btn = $("#run");
  btn.disabled = true;
  try {
    const r = await fetch("/api/ruleaza", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cod: code.value }),
    });
    const date = await r.json();
    if (!date.ok) { arataEroare(date.eroare); return; }
    arataEroare(null);
    state.ultim = date;
    state.istoric.push(date);
    randeaza(date);
  } catch (e) {
    arataEroare({ rand: 1, mesaj: "Nu pot vorbi cu serverul. Întreabă mentorul dacă este pornit." });
  } finally {
    btn.disabled = false;
  }
}
$("#run").addEventListener("click", ruleaza);

/* ---------- Rezultate ---------- */

function randeaza(d) {
  $("#empty").hidden = true;
  const out = $("#output");
  out.hidden = false;
  out.innerHTML = [
    cardTeste(d),
    cardEvaluare(d),
    cardAntrenare(d),
    d.config.arata_modele ? cardModele(d) : "",
    cardRegula(d),
    cardIstoric(),
  ].join("");
  out.querySelectorAll(".card").forEach((c) => c.classList.add("flash"));
  const btn = out.querySelector("[data-reveal]");
  if (btn) btn.addEventListener("click", () => {
    state.revelat = !state.revelat;
    localStorage.setItem("robotel.revelat", state.revelat ? "1" : "0");
    randeaza(d);
  });
}

function cardTeste(d) {
  const reantrenat = !!d.dupa;
  if (!d.teste.length) {
    return `<div class="card"><div class="card-head"><h2>Testele tale</h2></div>
      <p class="muted">Nu ai scris încă niciun <code>test(...)</code>. Adaugă două teste în stânga.</p></div>`;
  }
  const rows = d.teste.map((t) => {
    const ghicit = t.predictia_mea ? t.predictia_mea === t.inainte.material : null;
    const cellTa = t.predictia_mea
      ? `<div class="cell ${ghicit ? "ok" : "bad"}"><span class="lbl">Predicția ta</span><span class="val">${t.predictia_mea}<span class="mark">${ghicit ? "✓" : "✗"}</span></span><span class="p">${ghicit ? "ai ghicit" : "roboțelul a zis altceva"}</span></div>`
      : `<div class="cell none"><span class="lbl">Predicția ta</span><span class="val">—</span><span class="p">adaugă predictia_mea</span></div>`;
    const cellRobot = (pred, lbl) => {
      if (!pred) return `<div class="cell none"><span class="lbl">${lbl}</span><span class="val">—</span><span class="p">fără exemple noi</span></div>`;
      const corect = pred.material === t.material;
      return `<div class="cell ${corect ? "ok" : "bad"}"><span class="lbl">${lbl}</span><span class="val">${pred.material}<span class="mark">${corect ? "✓" : "✗"}</span></span><span class="p">${pct(pred.p_metal)} metal</span></div>`;
    };
    return `<div class="test">${obiectHTML(t)}${cellTa}${cellRobot(t.inainte, "Roboțel înainte")}${cellRobot(t.dupa, "Roboțel după")}<div class="cell"><span class="lbl">Real</span><span class="val">${t.material}</span><span class="p">rândul ${t.rand}</span></div></div>`;
  }).join("");

  return `<div class="card"><div class="card-head"><h2>Testele tale</h2>
    <span class="hint">Verde la „predicția ta” = ai ghicit ce zice roboțelul. Verde la roboțel = a nimerit materialul real.</span></div>
    <div class="headrow"><span>Obiect</span><span>Tu</span><span>Înainte</span><span>După${reantrenat ? "" : " (fără)"}</span><span>Real</span></div>
    <div class="tests">${rows}</div>${feedback(d)}</div>`;
}

function feedback(d) {
  const msg = [];
  const t = d.teste;
  const atrib = (x) => ({ culoare: x.culoare, conduce: x.conduce, material: x.material });
  for (let i = 0; i < t.length; i++) {
    for (let j = i + 1; j < t.length; j++) {
      const a = atrib(t[i]), b = atrib(t[j]);
      const dif = Object.keys(a).filter((k) => a[k] !== b[k]);
      if (dif.length === 1) {
        const ce = { culoare: "culoare", conduce: "conductivitate", material: "material" }[dif[0]];
        const schimbat = t[i].inainte.material !== t[j].inainte.material;
        msg.push(["good", "✓", `Testele de pe rândurile ${t[i].rand} și ${t[j].rand} diferă doar prin <b>${ce}</b>. ${
          schimbat ? "Roboțelul a dat răspunsuri diferite, deci acest atribut contează pentru el." : "Roboțelul a dat același răspuns, deci schimbarea asta nu l-a influențat."}`]);
      }
    }
  }
  const deosebesc = t.filter((x) => x.modele_inainte.culoare.material !== x.modele_inainte.conductivitate.material);
  if (deosebesc.length) {
    msg.push(["good", "✓", `${deosebesc.length === 1 ? "Testul de pe rândul " + deosebesc[0].rand + " poate" : "Testele de pe rândurile " + deosebesc.map((x) => x.rand).join(", ") + " pot"} deosebi cele două ipoteze: un roboțel atent la culoare și unul atent la conductivitate ar răspunde diferit.`]);
  } else if (t.length) {
    msg.push(["info", "!", "Niciun test nu deosebește ipotezele. La obiectele tale, culoarea și conductivitatea arată spre același material. Încearcă un obiect care rupe asocierea, de exemplu ceva roșu din plastic."]);
  }
  if (d.config.ipoteza && deosebesc.length) {
    const h = d.config.ipoteza;
    const sustine = deosebesc.every((x) => x.inainte.material === x.modele_inainte[h].material);
    msg.push([sustine ? "good" : "info", sustine ? "✓" : "✗",
      `Ipoteza ta este <b>${h}</b>. ${sustine ? "Testele care deosebesc ipotezele o susțin." : "Testele care deosebesc ipotezele o contrazic. Schimbă ipoteza și rulează din nou."}`]);
  }
  if (!msg.length) return "";
  return `<div class="feedback">${msg.map(([c, i, m]) => `<div class="fb ${c}"><span class="ico">${i}</span><span>${m}</span></div>`).join("")}</div>`;
}

function cardEvaluare(d) {
  const s = d.scor;
  const rows = d.evaluare.map((e) => {
    const schimbat = e.dupa && (e.dupa.material !== e.inainte.material);
    return `<tr class="${schimbat ? "changed" : ""}"><td>${obiectHTML(e, true)}</td>
      <td><span class="chip ${e.culoare}"><span class="dot" style="background:${HEX[e.culoare]}"></span>${CULOARE[e.culoare]}</span></td>
      <td><span class="chip">${e.conduce ? "⚡ conduce" : "nu conduce"}</span></td>
      <td><span class="chip ${e.material}">${e.material}</span></td>
      <td class="res">${pill(e.inainte, e.material)}</td>
      <td class="res">${e.dupa ? pill(e.dupa, e.material) : '<span class="muted">—</span>'}</td></tr>`;
  }).join("");
  return `<div class="card"><div class="card-head"><h2>Cele 6 cazuri de evaluare</h2>
    <div class="score-line"><span class="score">${s.inainte}<small>/${s.total}</small></span>${
      s.dupa !== null ? `<span class="arrow">→</span><span class="score">${s.dupa}<small>/${s.total}</small></span>` : ""}</div></div>
    <p class="muted" style="margin:-4px 0 8px">Aceleași șase obiecte la fiecare rulare. Roboțelul nu le-a văzut la antrenare.</p>
    <table><thead><tr><th>Obiect</th><th>Culoare</th><th>Curent</th><th>Real</th><th>Înainte</th><th>După</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function cardAntrenare(d) {
  const t = (o, nou) => `<div class="t ${nou ? "new" : ""}">${icon(o.obiect, o.culoare)}<span>${esc(o.obiect)}</span><span class="chip ${o.material}">${o.material}</span>${o.conduce ? "⚡" : ""}${nou ? '<span class="new-tag">nou</span>' : ""}</div>`;
  return `<div class="card"><div class="card-head"><h2>Exemplele din care învață</h2>
    <span class="hint">${d.antrenare.initiale.length} inițiale${d.antrenare.adaugate.length ? ` + ${d.antrenare.adaugate.length} adăugate de tine` : ""}</span></div>
    <div class="train">${d.antrenare.initiale.map((o) => t(o, false)).join("")}${d.antrenare.adaugate.map((o) => t(o, true)).join("")}</div></div>`;
}

function cardModele(d) {
  const nume = ["culoare", "conductivitate", "ambele"];
  const etapa = d.dupa ? ["inainte", "dupa"] : ["inainte"];
  const scor = (rap, n) => `${rap.modele[n].corecte}/${rap.modele[n].total}`;
  const head = nume.map((n) => `<th>${n === "ambele" ? "Ambele" : "Doar " + n}<span class="sub">antrenare ${etapa.map((e) => scor(d[e], n)).join(" → ")}</span></th>`).join("");
  const rows = [...d.teste, ...d.evaluare.map((e) => ({ ...e, evaluare: true }))].map((t) => `<tr><td>${obiectHTML(t, true)}${t.evaluare ? '<span class="muted" style="font-size:11px">evaluare</span>' : ""}</td>${
    nume.map((n) => `<td class="res">${etapa.map((e) => pill(t["modele_" + e][n], t.material)).join("<br>")}</td>`).join("")}</tr>`).join("");
  return `<div class="card"><div class="card-head"><h2>Trei modele, aceleași obiecte</h2>
    <span class="hint">${d.dupa ? "Rândul de sus: înainte. Rândul de jos: după." : "Același scor pe antrenare, răspunsuri diferite pe obiecte noi."}</span></div>
    <table class="models"><thead><tr><th>Obiect</th>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

function regula(rap, titlu, anterioara) {
  const m = rap.modele;
  const schimbat = anterioara && anterioara !== rap.regula;
  const rows = rap.ordine.map((a) => {
    const w = m[a].greutati[a];
    return `<span class="${a === rap.regula ? "win" : ""}">${a === rap.regula ? "▸ " : ""}doar ${a}</span><span class="${a === rap.regula ? "win" : ""}">${m[a].corecte}/${m[a].total}</span><span class="w">w = ${w.toFixed(2)}, b = ${m[a].bias.toFixed(2)}</span>`;
  }).join("");
  const amb = m.ambele;
  return `<div class="rule"><h3>${titlu}</h3><div class="big">Se uită la <span class="${schimbat ? "switch" : ""}">${rap.regula}</span></div>
    <div class="cand">${rows}<span>ambele</span><span>${amb.corecte}/${amb.total}</span><span class="w">w culoare = ${amb.greutati.culoare.toFixed(2)}, w curent = ${amb.greutati.conductivitate.toFixed(2)}</span></div>
    ${rap.egalitate ? `<div class="tie">Egalitate. Câștigă primul din ordine: <b>${rap.ordine[0]}</b>.</div>` : ""}</div>`;
}

function sigmoidSVG(z) {
  const W = 160, H = 84, zx = (v) => ((v + 8) / 16) * (W - 10) + 5, py = (p) => H - 12 - p * (H - 22);
  let d = "";
  for (let v = -8; v <= 8; v += 0.25) d += `${v === -8 ? "M" : "L"}${zx(v).toFixed(1)} ${py(1 / (1 + Math.exp(-v))).toFixed(1)}`;
  const zc = Math.max(-8, Math.min(8, z)), p = 1 / (1 + Math.exp(-z));
  const col = p > 0.5 ? "#374151" : "#b07a1f";
  return `<svg class="sig" viewBox="0 0 ${W} ${H}" aria-hidden="true"><line class="axis" x1="5" y1="${H - 12}" x2="${W - 5}" y2="${H - 12}"/>
    <line class="half" x1="5" y1="${py(0.5)}" x2="${W - 5}" y2="${py(0.5)}"/><path class="curve" d="${d}"/>
    <circle cx="${zx(zc)}" cy="${py(p)}" r="4.5" fill="${col}" stroke="#fff" stroke-width="1.5"/>
    <text x="${W - 5}" y="${py(0.5) - 3}" text-anchor="end">0,5</text><text x="5" y="${H - 2}">z = −8</text><text x="${W - 5}" y="${H - 2}" text-anchor="end">+8</text></svg>`;
}

function calcul(t, rap, pred, eticheta) {
  const m = rap.modele[rap.regula];
  const a = rap.regula;
  const x = pred.intrari[a];
  const w = m.greutati[a];
  return `<div class="calc-row"><div class="formula">
    <span class="r">${eticheta}, se uită la ${a}</span><br>
    ${esc(t.obiect)}: ${a} = <b>${x}</b> <span class="r">(${a === "culoare" ? (x ? "roșu" : "albastru") : (x ? "conduce" : "nu conduce")})</span><br>
    z = w·x + b = ${w.toFixed(2)}·${x} ${m.bias < 0 ? "−" : "+"} ${Math.abs(m.bias).toFixed(2)} = <b>${pred.z.toFixed(2)}</b><br>
    p = sigmoid(z) = 1 / (1 + e<sup>${(-pred.z).toFixed(2)}</sup>) = <b>${pred.p_metal.toFixed(3)}</b><br>
    <span class="r">${pred.p_metal > 0.5 ? "peste 0,5 → metal" : "sub 0,5 → plastic"}</span></div>${sigmoidSVG(pred.z)}</div>`;
}

function cardRegula(d) {
  if (!state.revelat) {
    return `<div class="card"><button class="reveal-btn" data-reveal>Arată cum gândește roboțelul<span>Încearcă întâi să afli singur din teste. Apoi verifică aici regula, greutățile și calculul.</span></button></div>`;
  }
  const obiecte = d.teste.length ? d.teste : d.evaluare.slice(0, 1);
  const calc = obiecte.map((t) =>
    `<div class="calc-obj">${calcul(t, d.inainte, t.inainte, "Înainte")}${d.dupa ? calcul(t, d.dupa, t.dupa, "După reantrenare") : ""}</div>`).join("");
  return `<div class="card"><div class="card-head"><h2>Cum gândește roboțelul</h2><button class="ghost" data-reveal style="padding:4px 10px;font-size:12.5px">Ascunde</button></div>
    <div class="rules">${regula(d.inainte, "Înainte de reantrenare")}${d.dupa ? regula(d.dupa, "După reantrenare", d.inainte.regula) : `<div class="rule"><h3>După reantrenare</h3><p class="muted" style="margin:0">Adaugă un <code>exemplu(...)</code> ca să vezi dacă se schimbă regula.</p></div>`}</div>
    <div class="calc"><h3>Calculul pentru ${d.teste.length ? "testele tale" : "un caz de evaluare"}</h3>${calc}</div></div>`;
}

function cardIstoric() {
  if (state.istoric.length < 2) return "";
  const rows = state.istoric.map((d, i) => {
    const ex = d.antrenare.adaugate.length ? d.antrenare.adaugate.map((o) => `${o.obiect} ${CULOARE[o.culoare]} (${o.material})`).join(", ") : "fără exemple noi";
    const reg = state.revelat ? `${d.inainte.regula}${d.dupa ? " → " + d.dupa.regula : ""}` : "";
    const sc = `${d.scor.inainte}/6${d.scor.dupa !== null ? " → " + d.scor.dupa + "/6" : ""}`;
    return `<div class="hist"><span class="n">#${i + 1}</span><span class="ex">${esc(ex)}</span><span class="muted">${reg}</span><span class="sc">${sc}</span></div>`;
  }).reverse().join("");
  return `<div class="card"><div class="card-head"><h2>Rulările tale</h2><span class="hint">scor pe cele 6 cazuri</span></div><div class="history">${rows}</div></div>`;
}

incarcaVariante();
