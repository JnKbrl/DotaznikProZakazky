// Vykreslí otázky ze souboru otazky.js, přepíná části, kontroluje odpovědi, ukáže souhrn a spustí odeslání.

const NEVIM = "Nevím";
const NECHAM_NA_VAS = "Nechám na vás";

const formular = document.getElementById("dotaznik");
const stav = document.getElementById("stav");
const uvod = document.getElementById("uvod");
const tlacitkoZpet = document.getElementById("zpet");
const tlacitkoPokracovat = document.getElementById("pokracovat");

// Kroky jsou jednotlivé části dotazníku, za nimi souhrn a poděkování.
const SOUHRN = DOTAZNIK.casti.length;
const HOTOVO = SOUHRN + 1;
const kroky = [...DOTAZNIK.casti.map((cast) => cast.id), "souhrn", "hotovo"];

let aktualniKrok = 0;
let upravaZeSouhrnu = false;
let odesilaSe = false;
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

// Vrátí odpověď jako text a zvlášť případné „Nevím“ nebo „Nechám na vás“.
function prectiOdpoved(otazka) {
  if (!jeVyber(otazka)) {
    const hodnota = document.getElementById(otazka.id).value.trim();
    return { otazka, hodnota, zvlastni: zvolenaZvlastni(otazka)[0] || "" };
  }
  const zvlastni = zvlastniOdpovedi(otazka);
  const zvolene = [...zvoleneMoznosti(otazka), ...zvolenaZvlastni(otazka)];
  return {
    otazka,
    hodnota: zvolene.filter((text) => !zvlastni.includes(text)).join("; "),
    zvlastni: zvolene.find((text) => zvlastni.includes(text)) || "",
  };
}

const prectiVsechnyOdpovedi = () =>
  DOTAZNIK.casti.map((cast) => ({
    nazev: cast.nazev,
    odpovedi: viditelneOtazky(cast.otazky).map(prectiOdpoved),
  }));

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

// --- Souhrn ---

function vykresliSouhrn() {
  const casti = prectiVsechnyOdpovedi();

  const bloky = casti.map(({ nazev, odpovedi }, poradi) => {
    const blok = prvek("div", "", "souhrn-cast");
    const upravit = prvek("button", "Upravit", "vedlejsi maly");
    upravit.type = "button";
    upravit.setAttribute("aria-label", `Upravit část ${nazev}`);
    upravit.addEventListener("click", () => prejdiNaKrok(poradi, true));

    const hlavicka = prvek("div", "", "souhrn-hlavicka");
    hlavicka.append(prvek("h3", nazev), upravit);

    const seznam = prvek("dl");
    for (const { otazka, hodnota, zvlastni } of odpovedi) {
      const text = [zvlastni, hodnota].filter(Boolean).join("\n");
      seznam.append(prvek("dt", otazka.popisek), prvek("dd", text || "Nevyplněno", text ? "" : "nevyplneno"));
    }
    blok.append(hlavicka, seznam);
    return blok;
  });
  document.getElementById("souhrn-odpovedi").replaceChildren(...bloky);

  const { predmet, oddily } = sestavBrief(casti);
  document.getElementById("brief").textContent = [
    `Předmět: ${predmet}`,
    ...oddily.map(({ nadpis, text }) => `${nadpis}\n${text}`),
  ].join("\n\n");
}

document.getElementById("kopirovat").addEventListener("click", async () => {
  const brief = document.getElementById("brief");
  try {
    await navigator.clipboard.writeText(brief.textContent);
    stav.textContent = "Brief je zkopírovaný, můžete ho vložit třeba do e-mailu.";
  } catch {
    // Prohlížeč kopírování nepovolil: brief ukážeme a označíme.
    brief.closest("details").open = true;
    getSelection().selectAllChildren(brief);
    stav.textContent = "Kopírování se nepovedlo. Text briefu je označený, zkopírujte ho prosím ručně.";
  }
});

// --- Odeslání ---

async function odesli() {
  if (odesilaSe) return;
  odesilaSe = true;
  tlacitkoPokracovat.setAttribute("aria-disabled", "true");
  stav.textContent = "Odesílám…";

  try {
    await odesliBrief(sestavBrief(prectiVsechnyOdpovedi()));
    neulozeneOdpovedi = false;
    const podklady = document.querySelector('input[name="podklady"][value="Pošlu je e-mailem"]');
    document.getElementById("pripomenuti").hidden = !podklady?.checked;
    prejdiNaKrok(HOTOVO);
  } catch (chyba) {
    console.error(chyba);
    stav.textContent =
      "Odeslání se nepovedlo, vaše odpovědi ale zůstaly vyplněné. Zkuste to prosím znovu, nebo zkopírujte brief a pošlete mi ho e-mailem.";
  } finally {
    odesilaSe = false;
    tlacitkoPokracovat.removeAttribute("aria-disabled");
  }
}

// --- Přepínání kroků ---

function ukazKrok(krok, uprava) {
  aktualniKrok = krok;
  upravaZeSouhrnu = uprava;
  if (krok === SOUHRN) vykresliSouhrn();
  kroky.forEach((id, i) => {
    document.getElementById(id).hidden = i !== krok;
  });
  uvod.hidden = krok > 0;
  const bezOdeslani = krok === SOUHRN && !ID_FORMULARE;
  tlacitkoZpet.hidden = krok === 0 || krok === HOTOVO || uprava;
  tlacitkoPokracovat.hidden = krok === HOTOVO || bezOdeslani;
  tlacitkoPokracovat.textContent =
    krok === SOUHRN ? "Odeslat odpovědi" : uprava ? "Hotovo, zpět k souhrnu" : "Pokračovat";
  stav.textContent = bezOdeslani ? "Odeslání připravujeme, zatím se nic neodeslalo." : "";
}

function zobrazKrok(krok, uprava = false) {
  ukazKrok(krok, uprava);
  window.scrollTo(0, 0);
  document.getElementById(kroky[krok] + "-nadpis").focus({ preventScroll: true });
}

// Záznam v historii: tlačítko Zpět v prohlížeči se pak vrátí o krok, ne pryč z dotazníku.
function prejdiNaKrok(krok, uprava = false) {
  history.pushState({ krok, uprava }, "");
  zobrazKrok(krok, uprava);
}

formular.addEventListener("submit", (udalost) => {
  udalost.preventDefault();
  if (aktualniKrok === HOTOVO || odesilaSe) return;

  // Před souhrnem a před odesláním zkontrolujeme všechny části, jinak jen tu zobrazenou.
  const dalsi = upravaZeSouhrnu ? SOUHRN : aktualniKrok + 1;
  const kontrolovane = dalsi >= SOUHRN ? DOTAZNIK.casti.map((_, i) => i) : [aktualniKrok];
  // Zobrazenou část bereme první, ať klient zbytečně neskáče jinam.
  kontrolovane.sort((a, b) => (b === aktualniKrok) - (a === aktualniKrok));
  for (const krok of kontrolovane) {
    const chybna = zkontrolujCast(DOTAZNIK.casti[krok]);
    if (chybna) {
      if (krok !== aktualniKrok) prejdiNaKrok(krok, true);
      obalOtazky(chybna).querySelector("input, textarea").focus();
      return;
    }
  }
  if (dalsi === HOTOVO) odesli();
  else prejdiNaKrok(dalsi);
});

tlacitkoZpet.addEventListener("click", () => prejdiNaKrok(aktualniKrok - 1));
window.addEventListener("popstate", ({ state }) => zobrazKrok(state?.krok ?? 0, state?.uprava));

// Odpovědi se nikam neukládají, proto se prohlížeč před zavřením stránky zeptá.
window.addEventListener("beforeunload", (udalost) => {
  if (neulozeneOdpovedi) udalost.preventDefault();
});

// --- Start ---

document.getElementById("otazky").append(...DOTAZNIK.casti.map(vykresliCast));
history.replaceState({ krok: 0, uprava: false }, "");
ukazKrok(0, false);
formular.hidden = false;
