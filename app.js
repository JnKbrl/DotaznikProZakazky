// Vykreslí otázky ze souboru otazky.js a zkontroluje odpovědi.

const formular = document.getElementById("dotaznik");
const stav = document.getElementById("stav");
const vsechnyOtazky = DOTAZNIK.casti.flatMap((cast) => cast.otazky);

// Pomocník: vytvoří HTML prvek s textem a třídou.
function prvek(znacka, text = "", trida = "") {
  const novy = document.createElement(znacka);
  novy.textContent = text;
  if (trida) novy.className = trida;
  return novy;
}

function vykresliOtazku(otazka) {
  const obal = prvek("div", "", "otazka");

  const popisek = prvek("label", otazka.popisek + (otazka.povinna ? " *" : ""));
  popisek.htmlFor = otazka.id;
  obal.append(popisek);

  const pole = prvek("input");
  pole.id = otazka.id;
  pole.name = otazka.id;
  pole.type = otazka.typ;
  pole.required = otazka.povinna;
  if (otazka.doplnovani) pole.autocomplete = otazka.doplnovani;

  // Díky aria-describedby přečte čtečka u pole i nápovědu a chybu.
  const popisy = [];
  if (otazka.napoveda) {
    const napoveda = prvek("p", otazka.napoveda, "napoveda");
    napoveda.id = otazka.id + "-napoveda";
    popisy.push(napoveda.id);
    obal.append(napoveda);
  }
  const chyba = prvek("p", "", "chyba");
  chyba.id = otazka.id + "-chyba";
  popisy.push(chyba.id);
  pole.setAttribute("aria-describedby", popisy.join(" "));

  pole.addEventListener("input", () => {
    nastavChybu(otazka, "");
    stav.textContent = "";
  });

  obal.append(pole, chyba);
  return obal;
}

function vykresliCast(cast) {
  const sekce = prvek("section");
  const nadpis = prvek("h2", cast.nazev);
  nadpis.id = cast.id;
  sekce.setAttribute("aria-labelledby", cast.id);
  sekce.append(nadpis, ...cast.otazky.map(vykresliOtazku));
  return sekce;
}

function nastavChybu(otazka, text) {
  document.getElementById(otazka.id + "-chyba").textContent = text;
  document.getElementById(otazka.id).setAttribute("aria-invalid", text ? "true" : "false");
}

// Vrátí text chyby, nebo prázdný text, když je odpověď v pořádku.
function najdiChybu(otazka) {
  const pole = document.getElementById(otazka.id);
  if (otazka.povinna && !pole.value.trim()) return otazka.chyba;
  if (pole.validity.typeMismatch) return "Zkontrolujte prosím e-mail, měl by vypadat třeba takto: jana@example.cz.";
  return "";
}

formular.addEventListener("submit", (udalost) => {
  udalost.preventDefault();
  stav.textContent = "";

  let prvniChybna = null;
  for (const otazka of vsechnyOtazky) {
    const chyba = najdiChybu(otazka);
    nastavChybu(otazka, chyba);
    if (chyba && !prvniChybna) prvniChybna = otazka;
  }

  if (prvniChybna) {
    document.getElementById(prvniChybna.id).focus();
    return;
  }
  // Dočasná hláška, než přibudou další části.
  stav.textContent = "Tato část je vyplněná. Další části dotazníku připravujeme, zatím se nic neodeslalo.";
});

document.getElementById("otazky").append(...DOTAZNIK.casti.map(vykresliCast));
formular.hidden = false;
