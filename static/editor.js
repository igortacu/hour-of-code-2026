"use strict";

// Editorul de cod: CodeMirror 5, copiat local în static/vendor, ca să meargă fără internet.

const editor = CodeMirror.fromTextArea(element("cod"), {
  mode: "python",
  lineNumbers: true,
  indentUnit: 4,
  autoCloseBrackets: true,
  viewportMargin: Infinity,
  extraKeys: {
    "Ctrl-Enter": () => ruleaza(),
    "Cmd-Enter": () => ruleaza(),
    Tab: (cm) => cm.replaceSelection("    "),
  },
});

let randCuEroare = null;

function marcheazaRandCuEroare(rand) {
  if (randCuEroare !== null) editor.removeLineClass(randCuEroare - 1, "background", "linie-eroare");
  randCuEroare = rand;
  if (rand !== null) {
    editor.addLineClass(rand - 1, "background", "linie-eroare");
    editor.scrollIntoView({ line: rand - 1, ch: 0 }, 80);
  }
}

// Adaugă un rând nou după ultimul rând care începe cu același cuvânt (test sau exemplu).
// Dacă nu există niciunul, îl pune la sfârșit.
function adaugaRandInEditor(randNou, cuvantInitial) {
  let pozitie = editor.lineCount();
  for (let i = 0; i < editor.lineCount(); i++) {
    if (editor.getLine(i).startsWith(cuvantInitial + "(")) pozitie = i + 1;
  }
  if (pozitie === editor.lineCount()) {
    editor.replaceRange("\n" + randNou, { line: pozitie, ch: 0 });
    pozitie += 1;
  } else {
    editor.replaceRange(randNou + "\n", { line: pozitie, ch: 0 });
  }
  editor.setCursor({ line: pozitie, ch: randNou.length });
  editor.focus();

  // O clipire scurtă arată unde a apărut rândul.
  editor.addLineClass(pozitie, "background", "linie-noua");
  setTimeout(() => editor.removeLineClass(pozitie, "background", "linie-noua"), 1200);
}
