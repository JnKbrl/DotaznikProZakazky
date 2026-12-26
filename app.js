// Vykreslí otázky ze souboru otazky.js, přepíná části a kontroluje odpovědi.

const NEVIM = "Nevím";
const NECHAM_NA_VAS = "Nechám na vás";

const formular = document.getElementById("dotaznik");
const stav = document.getElementById("stav");
const uvod = document.getElementById("uvod");
const tlacitkoZpet = document.getElementById("zpet");

let aktualniCast = 0;
let neulozeneOdpovedi = false;

// --- Pomocníci ---

// Vytvoří HTML prvek s textem a třídou.
function prvek(znacka, text = "", trida = "") {
  const novy = document.createElement(znacka);
  novy.textContent = text;
  if (trida) novy.className = trida;
  return novy;
}

const jeVyber = (otazka) => otazka.typ === "jedna" || otazka.typ === "vice";
const obalOtazky = (otazka) => document.getElementById(otazka.id + "-otazka");

// Možnosti v otazky.js můžou být jen text, tady je sjednotíme na { text, ... }.
const seznamMoznosti = (otazka) =>
  (otazka.moznosti || []).map((moznost) => (typeof moznost === "string" ? { text: moznost } : moznost));

const zvlastniOdpovedi = (otazka) =>
  [otazka.nevim && NEVIM, otazka.nechamNaVas && NECHAM_NA_VAS].filter(Boolean);

// Otázky části včetně doplňujících, které jsou právě vidět.
function viditelneOtazky(otazky) {
  return otazky.flatMap((otazka) => [
    otazka,
    ...seznamMoznosti(otazka)
      .filter((moznost) => moznost.doplneni && zvoleneMoznosti(otazka).includes(moznost.text))
      .flatMap((moznost) => viditelneOtazky(moznost.doplneni)),
  ]);
}

// --- Čtení odpovědí ---

const zaskrtnute = (otazka, jmeno) =>
  [...obalOtazky(otazka).querySelectorAll(`input[name="${jmeno}"]:checked`)].map((pole) => pole.value);

const zvoleneMoznosti = (otazka) => zaskrtnute(otazka, otazka.id);
const zvolenaZvlastni = (otazka) => zaskrtnute(otazka, otazka.id + "-zvlastni");

function maOdpoved(otazka) {
  if (zvolenaZvlastni(otazka).length) return true;
  if (jeVyber(otazka)) return zvoleneMoznosti(otazka).length > 0;
  return document.getElementById(otazka.id).value.trim() !== "";
}

// --- Vykreslení ---

function vykresliZaskrtavaci(typ, jmeno, id, text) {
  const radek = prvek("label", "", "moznost");
  const pole = prvek("input");
  pole.type = typ;
  pole.name = jmeno;
  pole.id = id;
  pole.value = text;
  radek.append(pole, prvek("span", text));
  return radek;
}

function vykresliPole(otazka) {
  const pole = prvek(otazka.typ === "dlouhy" ? "textarea" : "input");
  pole.id = otazka.id;
  pole.name = otazka.id;
  if (otazka.typ === "dlouhy") pole.rows = 3;
  else pole.type = otazka.typ;
  if (otazka.doplnovani) pole.autocomplete = otazka.doplnovani;
  // S „Nevím“ nemusí být samotné pole vyplněné, proto ho jako povinné neoznačujeme.
  pole.required = Boolean(otazka.povinna) && !zvlastniOdpovedi(otazka).length;
  return pole;
}

// Vrátí otázku a za ní skryté doplňující otázky.
function vykresliOtazku(otazka) {
  const vyber = jeVyber(otazka);
  const obal = prvek(vyber ? "fieldset" : "div", "", "otazka");
  obal.id = otazka.id + "-otazka";

  const popisek = prvek(vyber ? "legend" : "label", otazka.popisek + (otazka.povinna ? " *" : ""), "popisek");
  popisek.id = otazka.id + "-popisek";
  if (!vyber) popisek.htmlFor = otazka.id;
  obal.append(popisek);

  // Díky aria-describedby přečte čtečka u otázky i nápovědu a chybu.
  const popisy = [];
  if (otazka.napoveda) {
    const napoveda = prvek("p", otazka.napoveda, "napoveda");
    napoveda.id = otazka.id + "-napoveda";
    popisy.push(napoveda.id);
    obal.append(napoveda);
  }
  popisy.push(otazka.id + "-chyba");

  const zvlastni = zvlastniOdpovedi(otazka);
  const doplneni = [];

  if (vyber) {
    obal.setAttribute("aria-describedby", popisy.join(" "));
    const typ = otazka.typ === "jedna" ? "radio" : "checkbox";
    seznamMoznosti(otazka).forEach((moznost, poradi) => {
      obal.append(vykresliZaskrtavaci(typ, otazka.id, `${otazka.id}-${poradi}`, moznost.text));
      if (moznost.doplneni) {
        const blok = prvek("div", "", "doplneni");
        blok.hidden = true;
        blok.append(...moznost.doplneni.flatMap(vykresliOtazku));
        doplneni.push({ moznost, blok });
      }
    });
  } else {
    const pole = vykresliPole(otazka);
    pole.setAttribute("aria-describedby", popisy.join(" "));
    obal.append(pole);
  }

  if (otazka.typ === "jedna") {
    // U výběru jedné možnosti je „Nevím“ prostě další možnost.
    zvlastni.forEach((text) => {
      obal.append(vykresliZaskrtavaci("radio", otazka.id, `${otazka.id}-${text === NEVIM ? "nevim" : "necham"}`, text));
    });
  } else if (zvlastni.length) {
    const skupina = prvek("div", "", "zvlastni");
    skupina.setAttribute("role", "group");
    skupina.setAttribute("aria-labelledby", popisek.id);
    zvlastni.forEach((text) => {
      skupina.append(
        vykresliZaskrtavaci("checkbox", otazka.id + "-zvlastni", `${otazka.id}-${text === NEVIM ? "nevim" : "necham"}`, text),
      );
    });
    obal.append(skupina);
  }

  const chyba = prvek("p", "", "chyba");
  chyba.id = otazka.id + "-chyba";
  obal.append(chyba);

  obal.addEventListener("input", (udalost) => {
    neulozeneOdpovedi = true;
    stav.textContent = "";
    zrusNeslucitelne(otazka, udalost.target);
    nastavChybu(otazka, prekrocenyPocet(otazka));
    for (const { moznost, blok } of doplneni) {
      blok.hidden = !zvoleneMoznosti(otazka).includes(moznost.text);
    }
  });

  return [obal, ...doplneni.map(({ blok }) => blok)];
}

// „Nevím“ s „Nechám na vás“ ani samostatná možnost s ostatními nejdou dohromady.
function zrusNeslucitelne(otazka, zmenene) {
  if (zmenene.type !== "checkbox" || !zmenene.checked) return;
  const jeZvlastni = zmenene.name !== otazka.id;
  const samostatne = seznamMoznosti(otazka).filter((m) => m.samostatna).map((m) => m.text);
  const jeSamostatna = (pole) => pole.name === otazka.id && samostatne.includes(pole.value);

  for (const pole of obalOtazky(otazka).querySelectorAll("input:checked")) {
    if (pole === zmenene) continue;
    const obeZvlastni = jeZvlastni && pole.name === zmenene.name;
    if (obeZvlastni || jeSamostatna(zmenene) || jeSamostatna(pole)) pole.checked = false;
  }
}

function vykresliCast(cast, poradi) {
  const sekce = prvek("section");
  sekce.id = cast.id;
  sekce.hidden = true;

  const postup = prvek("p", `Část ${poradi + 1} z ${DOTAZNIK.casti.length}`, "postup");
  postup.id = cast.id + "-postup";
  const nadpis = prvek("h2", cast.nazev);
  nadpis.id = cast.id + "-nadpis";
  nadpis.tabIndex = -1;
  nadpis.setAttribute("aria-describedby", postup.id);
  sekce.setAttribute("aria-labelledby", nadpis.id);

  sekce.append(postup, nadpis, ...cast.otazky.flatMap(vykresliOtazku));
  return sekce;
}

// --- Kontrola odpovědí ---

function nastavChybu(otazka, text) {
  document.getElementById(otazka.id + "-chyba").textContent = text;
  obalOtazky(otazka).classList.toggle("s-chybou", Boolean(text));
  if (!jeVyber(otazka)) document.getElementById(otazka.id).setAttribute("aria-invalid", String(Boolean(text)));
}

function prekrocenyPocet(otazka) {
  return otazka.nejvyse && zvoleneMoznosti(otazka).length > otazka.nejvyse
    ? `Vybrat jde nejvýše ${otazka.nejvyse} možnosti. Některou prosím zrušte.`
    : "";
}

// Vrátí text chyby, nebo prázdný text, když je odpověď v pořádku.
function najdiChybu(otazka) {
  if (otazka.povinna && !maOdpoved(otazka)) {
    if (otazka.chyba) return otazka.chyba;
    if (otazka.typ === "jedna") return "Vyberte prosím jednu možnost.";
    const nahrada = zvlastniOdpovedi(otazka).map((text) => `„${text}“`).join(" nebo ");
    const vyzva = otazka.typ === "vice" ? "Vyberte prosím aspoň jednu možnost" : "Doplňte prosím odpověď";
    return vyzva + (nahrada ? `, případně zvolte ${nahrada}.` : ".");
  }
  if (otazka.typ === "email" && document.getElementById(otazka.id).validity.typeMismatch) {
    return "Zkontrolujte prosím e-mail, měl by vypadat třeba takto: jana@example.cz.";
  }
  return prekrocenyPocet(otazka);
}

// Označí chyby v části a vrátí první otázku s chybou.
function zkontrolujCast(cast) {
  let prvni = null;
  for (const otazka of viditelneOtazky(cast.otazky)) {
    const chyba = najdiChybu(otazka);
    nastavChybu(otazka, chyba);
    if (chyba && !prvni) prvni = otazka;
  }
  return prvni;
}

// --- Přepínání částí ---

function ukazCast(poradi) {
  aktualniCast = poradi;
  DOTAZNIK.casti.forEach((cast, i) => {
    document.getElementById(cast.id).hidden = i !== poradi;
  });
  uvod.hidden = poradi > 0;
  tlacitkoZpet.hidden = poradi === 0;
  stav.textContent = "";
}

function prejdiNaCast(poradi) {
  ukazCast(poradi);
  window.scrollTo(0, 0);
  document.getElementById(DOTAZNIK.casti[poradi].id + "-nadpis").focus({ preventScroll: true });
}

formular.addEventListener("submit", (udalost) => {
  udalost.preventDefault();
  stav.textContent = "";

  // Na konci zkontrolujeme všechny části, jinak jen tu zobrazenou.
  const posledni = aktualniCast === DOTAZNIK.casti.length - 1;
  const kontrolovane = posledni ? DOTAZNIK.casti.map((_, i) => i) : [aktualniCast];
  for (const poradi of kontrolovane) {
    const chybna = zkontrolujCast(DOTAZNIK.casti[poradi]);
    if (chybna) {
      if (poradi !== aktualniCast) {
        history.pushState({ cast: poradi }, "");
        ukazCast(poradi);
      }
      obalOtazky(chybna).querySelector("input, textarea").focus();
      return;
    }
  }

  if (posledni) {
    // Dočasná hláška, než přibude souhrn a odeslání.
    stav.textContent = "Všechny části jsou vyplněné. Souhrn a odeslání připravujeme, zatím se nic neodeslalo.";
    return;
  }
  // Záznam v historii: tlačítko Zpět v prohlížeči se pak vrátí o část, ne pryč z dotazníku.
  history.pushState({ cast: aktualniCast + 1 }, "");
  prejdiNaCast(aktualniCast + 1);
});

tlacitkoZpet.addEventListener("click", () => {
  history.pushState({ cast: aktualniCast - 1 }, "");
  prejdiNaCast(aktualniCast - 1);
});
window.addEventListener("popstate", (udalost) => prejdiNaCast(udalost.state?.cast ?? 0));

// Odpovědi se nikam neukládají, proto se prohlížeč před zavřením stránky zeptá.
window.addEventListener("beforeunload", (udalost) => {
  if (neulozeneOdpovedi) udalost.preventDefault();
});

// --- Start ---

document.getElementById("otazky").append(...DOTAZNIK.casti.map(vykresliCast));
history.replaceState({ cast: 0 }, "");
ukazCast(0);
formular.hidden = false;
