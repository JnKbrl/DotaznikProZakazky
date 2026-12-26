// Nabídne typ projektu, vykreslí jeho otázky ze souboru otazky.js, přepíná části,
// kontroluje odpovědi, ukáže souhrn a spustí odeslání.

const NECHAM_NA_VAS = "Nechám na vás";

const formular = document.getElementById("dotaznik");
const obalOtazek = document.getElementById("otazky");
const stav = document.getElementById("stav");
const uvod = document.getElementById("uvod");
const nadpisStranky = document.getElementById("nadpis");
const tlacitkoZpet = document.getElementById("zpet");
const tlacitkoPokracovat = document.getElementById("pokracovat");

// Kroky: 0 je výběr projektu, pak části zvoleného dotazníku, souhrn a poděkování.
const VYBER = 0;
let dotaznik = null;
let kroky = ["vyber"];
const jeSouhrn = (krok) => kroky[krok] === "souhrn";
const jeHotovo = (krok) => kroky[krok] === "hotovo";

const vykreslene = new Map(); // už vykreslené dotazníky, ať se při návratu neztratí odpovědi
let aktualniKrok = VYBER;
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

function tlacitko(text, trida, poKliknuti) {
  const nove = prvek("button", text, trida);
  nove.type = "button";
  nove.addEventListener("click", poKliknuti);
  return nove;
}

const jeVyber = (otazka) => otazka.typ === "jedna" || otazka.typ === "vice";
const jeJednoPole = (otazka) => otazka.typ === "text" || otazka.typ === "dlouhy";
const obalOtazky = (otazka) => document.getElementById(otazka.id + "-otazka");

// Možnosti v otazky.js můžou být jen text, tady je sjednotíme na { text, ... }.
const seznamMoznosti = (otazka) =>
  (otazka.moznosti || []).map((moznost) => (typeof moznost === "string" ? { text: moznost } : moznost));

const zvoleneMoznosti = (otazka) => {
  const zvolene = zaskrtnute(otazka, otazka.id);
  return seznamMoznosti(otazka).filter((moznost) => zvolene.includes(moznost.text));
};

// Otázky včetně doplňujících, které jsou právě vidět.
function viditelneOtazky(otazky) {
  return otazky.flatMap((otazka) => [
    otazka,
    ...zvoleneMoznosti(otazka).flatMap((moznost) => viditelneOtazky(moznost.doplneni || [])),
  ]);
}

// --- Čtení odpovědí ---

const zaskrtnute = (otazka, jmeno) =>
  [...obalOtazky(otazka).querySelectorAll(`input[name="${jmeno}"]:checked`)].map((pole) => pole.value);

// Textová pole otázky, bez polí doplňujících otázek.
const textovaPole = (otazka) => [...obalOtazky(otazka).querySelectorAll(`[name="${otazka.id}"]`)];

function prectiOdpoved(otazka) {
  const odpoved = { otazka, hodnota: "", nechava: false, rozvedeno: false };
  odpoved.nechava =
    zaskrtnute(otazka, otazka.id + "-necham").length > 0 || zaskrtnute(otazka, otazka.id).includes(NECHAM_NA_VAS);

  if (jeVyber(otazka)) {
    const zvolene = zvoleneMoznosti(otazka).filter(({ text }) => text !== NECHAM_NA_VAS);
    odpoved.hodnota = zvolene.map(({ text }) => text).join("; ");
    odpoved.rozvedeno = zvolene.some(({ doplneni }) => doplneni);
  } else if (otazka.typ === "kalendar") {
    const { kalendar } = document.getElementById(otazka.id);
    odpoved.hodnota = kalendar.popis();
    odpoved.kratce = kalendar.konec();
  } else {
    odpoved.hodnota = textovaPole(otazka).map((pole) => pole.value.trim()).filter(Boolean).join("\n");
  }
  return odpoved;
}

const prectiVsechnyOdpovedi = () =>
  dotaznik.casti.map((cast) => ({
    nazev: cast.nazev,
    odpovedi: viditelneOtazky(cast.otazky).map(prectiOdpoved),
  }));

// --- Vykreslení otázek ---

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
  pole.name = otazka.id;
  if (otazka.typ === "dlouhy") pole.rows = 3;
  else pole.type = otazka.email ? "email" : "text";
  if (otazka.doplnovani) pole.autocomplete = otazka.doplnovani;
  return pole;
}

// Seznam polí, do kterého jde tlačítkem + přidat další řádek.
function vykresliSeznam(otazka, popisy) {
  const obal = prvek("div", "", "seznam");
  const radky = prvek("div", "", "seznam-radky");

  function pridej() {
    const poradi = radky.children.length + 1;
    const radek = prvek("div", "", "seznam-radek");
    const pole = vykresliPole(otazka);
    pole.setAttribute("aria-label", poradi === 1 ? otazka.polozka : `${otazka.polozka}, další`);
    pole.setAttribute("aria-describedby", popisy);
    radek.append(pole);
    if (poradi === 1) {
      pole.id = otazka.id;
    } else {
      const odebrat = tlacitko("Odebrat", "vedlejsi maly", () => {
        const predchozi = radek.previousElementSibling;
        radek.remove();
        zaznamenejZmenu();
        nastavChybu(otazka, "");
        predchozi.querySelector("input").focus();
      });
      odebrat.setAttribute("aria-label", `Odebrat: ${otazka.polozka}`);
      radek.append(odebrat);
    }
    radky.append(radek);
    return pole;
  }

  pridej();
  obal.append(radky, tlacitko(`+ ${otazka.pridat}`, "pridat", () => pridej().focus()));
  return obal;
}

function vykresliOtazku(otazka) {
  const jednoPole = jeJednoPole(otazka);
  const obal = prvek(jednoPole ? "div" : "fieldset", "", "otazka");
  obal.id = otazka.id + "-otazka";

  const popisek = prvek(jednoPole ? "label" : "legend", otazka.popisek + (otazka.povinna ? " *" : ""), "popisek");
  popisek.id = otazka.id + "-popisek";
  if (jednoPole) popisek.htmlFor = otazka.id;
  obal.append(popisek);

  // Díky aria-describedby přečte čtečka u otázky i nápovědu a chybu.
  const chyba = prvek("p", "", "chyba");
  chyba.id = otazka.id + "-chyba";
  let popisy = chyba.id;
  if (otazka.napoveda) {
    const napoveda = prvek("p", otazka.napoveda, "napoveda");
    napoveda.id = otazka.id + "-napoveda";
    popisy = `${napoveda.id} ${chyba.id}`;
    obal.append(napoveda);
  }

  const doplneni = [];
  if (jednoPole) {
    const pole = vykresliPole(otazka);
    pole.id = otazka.id;
    pole.required = Boolean(otazka.povinna) && !otazka.nechamNaVas;
    pole.setAttribute("aria-describedby", popisy);
    obal.append(pole);
  } else {
    obal.setAttribute("aria-describedby", popisy);
  }

  if (otazka.typ === "seznam") obal.append(vykresliSeznam(otazka, popisy));
  if (otazka.typ === "kalendar") {
    obal.append(
      vytvorKalendar(otazka, () => {
        zaznamenejZmenu();
        nastavChybu(otazka, "");
      }),
    );
  }

  if (jeVyber(otazka)) {
    const typ = otazka.typ === "jedna" ? "radio" : "checkbox";
    seznamMoznosti(otazka).forEach((moznost, poradi) => {
      obal.append(vykresliZaskrtavaci(typ, otazka.id, `${otazka.id}-${poradi}`, moznost.text));
      if (moznost.doplneni) {
        const blok = prvek("div", "", "doplneni");
        blok.hidden = true;
        blok.append(...moznost.doplneni.map(vykresliOtazku));
        obal.append(blok);
        doplneni.push({ moznost, blok });
      }
    });
  }

  if (otazka.nechamNaVas) {
    const jedna = otazka.typ === "jedna";
    const volba = vykresliZaskrtavaci(
      jedna ? "radio" : "checkbox",
      jedna ? otazka.id : otazka.id + "-necham",
      otazka.id + "-necham",
      NECHAM_NA_VAS,
    );
    if (!jedna) {
      volba.classList.add("necham");
      volba.querySelector("input").setAttribute("aria-describedby", popisek.id);
    }
    obal.append(volba);
  }

  obal.append(chyba);

  obal.addEventListener("input", ({ target }) => {
    // Změny v doplňujících otázkách si hlídají ony samy.
    if (target.name !== otazka.id && target.name !== otazka.id + "-necham") return;
    nastavChybu(otazka, prekrocenyPocet(otazka));
    const zvolene = zvoleneMoznosti(otazka).map(({ text }) => text);
    for (const { moznost, blok } of doplneni) blok.hidden = !zvolene.includes(moznost.text);
  });

  return obal;
}

function vykresliCast(cast, poradi, casti) {
  const sekce = prvek("section");
  sekce.id = cast.id;
  sekce.hidden = true;

  const postup = prvek("p", `Část ${poradi + 1} z ${casti.length}`, "postup");
  postup.id = cast.id + "-postup";
  const nadpis = prvek("h2", cast.nazev);
  nadpis.id = cast.id + "-nadpis";
  nadpis.tabIndex = -1;
  nadpis.setAttribute("aria-describedby", postup.id);
  sekce.setAttribute("aria-labelledby", nadpis.id);

  sekce.append(postup, nadpis, ...cast.otazky.map(vykresliOtazku));
  return sekce;
}

// --- Kontrola odpovědí ---

function nastavChybu(otazka, text) {
  document.getElementById(otazka.id + "-chyba").textContent = text;
  if (jeVyber(otazka) || otazka.typ === "kalendar") return;
  const pole = textovaPole(otazka);
  const prazdne = pole.every((jedno) => !jedno.value.trim());
  pole.forEach((jedno, i) => {
    const spatne = pole.length === 1 || jedno.validity.typeMismatch || (prazdne && i === 0);
    jedno.setAttribute("aria-invalid", String(Boolean(text) && spatne));
  });
}

function prekrocenyPocet(otazka) {
  return otazka.nejvyse && zvoleneMoznosti(otazka).length > otazka.nejvyse
    ? `Vybrat jde nejvýše ${otazka.nejvyse} možnosti. Některou prosím zrušte.`
    : "";
}

// Vrátí text chyby, nebo prázdný text, když je odpověď v pořádku.
function najdiChybu(otazka) {
  const { hodnota, nechava } = prectiOdpoved(otazka);
  if (otazka.povinna && !hodnota && !nechava) {
    if (otazka.chyba) return otazka.chyba;
    if (otazka.typ === "jedna") return "Vyberte prosím jednu možnost.";
    const vyzva = otazka.typ === "vice" ? "Vyberte prosím aspoň jednu možnost" : "Doplňte prosím odpověď";
    return vyzva + (otazka.nechamNaVas ? `, případně zvolte „${NECHAM_NA_VAS}“.` : ".");
  }
  if (otazka.email && textovaPole(otazka).some((pole) => pole.validity.typeMismatch)) {
    return "Zkontrolujte prosím e-mail, měl by vypadat třeba takto: jana@example.cz.";
  }
  if (otazka.vzor && hodnota && !otazka.vzor.tvar.test(hodnota.replace(/\s/g, ""))) return otazka.vzor.chyba;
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

function zaostriOtazku(otazka) {
  if (otazka.typ === "kalendar") {
    document.getElementById(otazka.id).kalendar.zaostri();
    return;
  }
  const obal = obalOtazky(otazka);
  (obal.querySelector('[aria-invalid="true"]') || obal.querySelector("input, textarea")).focus();
}

// --- Souhrn ---

function vykresliSouhrn() {
  const casti = prectiVsechnyOdpovedi();

  const bloky = casti.map(({ nazev, odpovedi }, poradi) => {
    const blok = prvek("div", "", "souhrn-cast");
    const upravit = tlacitko("Upravit", "vedlejsi maly", () => prejdiNaKrok(poradi + 1, true));
    upravit.setAttribute("aria-label", `Upravit část ${nazev}`);

    const hlavicka = prvek("div", "", "souhrn-hlavicka");
    hlavicka.append(prvek("h3", nazev), upravit);

    const seznam = prvek("dl");
    for (const { otazka, hodnota, nechava } of odpovedi) {
      const text = [nechava && NECHAM_NA_VAS, hodnota].filter(Boolean).join("\n");
      seznam.append(prvek("dt", otazka.popisek), prvek("dd", text || "Nevyplněno", text ? "" : "nevyplneno"));
    }
    blok.append(hlavicka, seznam);
    return blok;
  });
  document.getElementById("souhrn-odpovedi").replaceChildren(...bloky);

  const { predmet, oddily } = sestavBrief(dotaznik, casti);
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
  odesilaSe = true;
  tlacitkoPokracovat.setAttribute("aria-disabled", "true");
  stav.textContent = "Odesílám…";

  try {
    await odesliBrief(sestavBrief(dotaznik, prectiVsechnyOdpovedi()));
    neulozeneOdpovedi = false;
    smazZalohu();
    const pripomenout = dotaznik.casti
      .flatMap((cast) => viditelneOtazky(cast.otazky))
      .flatMap(zvoleneMoznosti)
      .some((moznost) => moznost.pripomenout);
    document.getElementById("pripomenuti").hidden = !pripomenout;
    prejdiNaKrok(kroky.indexOf("hotovo"));
  } catch (chyba) {
    console.error(chyba);
    stav.textContent =
      "Odeslání se nepovedlo, vaše odpovědi ale zůstaly vyplněné. Zkuste to prosím znovu, nebo zkopírujte brief a pošlete mi ho e-mailem.";
  } finally {
    odesilaSe = false;
    tlacitkoPokracovat.removeAttribute("aria-disabled");
  }
}

// --- Záloha rozepsaných odpovědí ---
//
// Ukládá se jen v této kartě prohlížeče (sessionStorage), aby odpovědi přežily obnovení stránky.
// Po zavření karty nebo po odeslání zmizí.

const ZALOHA = "rozepsany-dotaznik";

function zaznamenejZmenu() {
  neulozeneOdpovedi = true;
  stav.textContent = "";
  ulozZalohu();
}

function ulozZalohu() {
  if (!dotaznik || jeHotovo(aktualniKrok)) return;
  const odpovedi = {};
  for (const [id, sekce] of vykreslene) {
    const ulozene = { zaskrtnute: [], texty: {}, kalendare: {} };
    for (const cast of sekce) {
      for (const pole of cast.querySelectorAll("input, textarea")) {
        if (pole.type === "radio" || pole.type === "checkbox") {
          if (pole.checked) ulozene.zaskrtnute.push(pole.id);
        } else {
          (ulozene.texty[pole.name] ??= []).push(pole.value);
        }
      }
      for (const obal of cast.querySelectorAll(".kalendar")) ulozene.kalendare[obal.id] = obal.kalendar.stav();
    }
    odpovedi[id] = ulozene;
  }
  try {
    sessionStorage.setItem(
      ZALOHA,
      JSON.stringify({ dotaznik: dotaznik.id, krok: aktualniKrok, uprava: upravaZeSouhrnu, neulozeneOdpovedi, odpovedi }),
    );
  } catch {
    // Prohlížeč ukládání nepovolil, dotazník funguje i bez zálohy.
  }
}

function smazZalohu() {
  try {
    sessionStorage.removeItem(ZALOHA);
  } catch {
    // Bez ukládání není co mazat.
  }
}

// Vrátí odpovědi ze zálohy do dotazníku. Když záloha není, vrátí null.
function obnovZalohu() {
  let zaloha = null;
  try {
    zaloha = JSON.parse(sessionStorage.getItem(ZALOHA));
  } catch {
    return null;
  }
  if (!DOTAZNIKY.some((jeden) => jeden.id === zaloha?.dotaznik)) return null;

  for (const [id, { zaskrtnute, texty, kalendare }] of Object.entries(zaloha.odpovedi)) {
    if (!DOTAZNIKY.some((jeden) => jeden.id === id)) continue;
    nactiDotaznik(id);
    for (const [jmeno, hodnoty] of Object.entries(texty)) {
      const pridat = document.getElementById(jmeno + "-otazka")?.querySelector(":scope > .seznam > .pridat");
      if (pridat) hodnoty.slice(1).forEach(() => pridat.click());
      document.getElementsByName(jmeno).forEach((pole, i) => {
        pole.value = hodnoty[i] ?? "";
      });
    }
    for (const [idKalendare, terminy] of Object.entries(kalendare)) {
      document.getElementById(idKalendare)?.kalendar.obnov(terminy);
    }
    for (const idPole of zaskrtnute) {
      const pole = document.getElementById(idPole);
      if (pole) pole.checked = true;
    }
    // Odkryje doplňující otázky u zaškrtnutých možností.
    obalOtazek.querySelectorAll("input:checked").forEach((pole) => {
      const blok = pole.closest(".moznost").nextElementSibling;
      if (blok?.classList.contains("doplneni")) blok.hidden = false;
    });
  }
  nactiDotaznik(zaloha.dotaznik);
  neulozeneOdpovedi = zaloha.neulozeneOdpovedi;
  return { krok: Math.min(zaloha.krok, kroky.indexOf("souhrn")), uprava: zaloha.uprava };
}

// --- Přepínání kroků ---

function nactiDotaznik(id) {
  if (dotaznik?.id === id) return;
  dotaznik = DOTAZNIKY.find((jeden) => jeden.id === id);
  if (!vykreslene.has(id)) vykreslene.set(id, dotaznik.casti.map(vykresliCast));
  obalOtazek.replaceChildren(...vykreslene.get(id));
  kroky = ["vyber", ...dotaznik.casti.map((cast) => cast.id), "souhrn", "hotovo"];
}

function ukazKrok(krok, uprava) {
  aktualniKrok = krok;
  upravaZeSouhrnu = uprava;
  if (jeSouhrn(krok)) vykresliSouhrn();
  kroky.forEach((id, i) => {
    document.getElementById(id).hidden = i !== krok;
  });
  const bezOdeslani = jeSouhrn(krok) && !ID_FORMULARE;
  nadpisStranky.textContent = krok === VYBER ? "Dotazník k zakázce" : dotaznik.nadpis;
  uvod.hidden = krok !== 1;
  tlacitkoZpet.hidden = krok === VYBER || jeHotovo(krok) || uprava;
  tlacitkoPokracovat.hidden = krok === VYBER || jeHotovo(krok) || bezOdeslani;
  tlacitkoPokracovat.textContent = jeSouhrn(krok)
    ? "Odeslat odpovědi"
    : uprava
      ? "Hotovo, zpět k souhrnu"
      : "Pokračovat";
  stav.textContent = bezOdeslani ? "Odeslání připravujeme, zatím se nic neodeslalo." : "";
  ulozZalohu();
}

function zobrazKrok(krok, uprava = false) {
  ukazKrok(krok, uprava);
  window.scrollTo(0, 0);
  document.getElementById(kroky[krok] + "-nadpis").focus({ preventScroll: true });
}

// Záznam v historii: tlačítko Zpět v prohlížeči se pak vrátí o krok, ne pryč z dotazníku.
function prejdiNaKrok(krok, uprava = false) {
  history.pushState({ dotaznik: dotaznik.id, krok, uprava }, "");
  zobrazKrok(krok, uprava);
}

formular.addEventListener("submit", (udalost) => {
  udalost.preventDefault();
  if (aktualniKrok === VYBER || jeHotovo(aktualniKrok) || odesilaSe) return;

  // Před souhrnem a před odesláním zkontrolujeme všechny části, jinak jen tu zobrazenou.
  const souhrn = kroky.indexOf("souhrn");
  const dalsi = upravaZeSouhrnu ? souhrn : aktualniKrok + 1;
  const kontrolovane = dalsi >= souhrn ? dotaznik.casti.map((_, i) => i + 1) : [aktualniKrok];
  // Zobrazenou část bereme první, ať klient zbytečně neskáče jinam.
  kontrolovane.sort((a, b) => (b === aktualniKrok) - (a === aktualniKrok));
  for (const krok of kontrolovane) {
    const chybna = zkontrolujCast(dotaznik.casti[krok - 1]);
    if (chybna) {
      if (krok !== aktualniKrok) prejdiNaKrok(krok, true);
      zaostriOtazku(chybna);
      return;
    }
  }
  if (jeHotovo(dalsi)) odesli();
  else prejdiNaKrok(dalsi);
});

formular.addEventListener("input", zaznamenejZmenu);
tlacitkoZpet.addEventListener("click", () => prejdiNaKrok(aktualniKrok - 1));
window.addEventListener("popstate", ({ state }) => {
  if (state?.dotaznik) nactiDotaznik(state.dotaznik);
  zobrazKrok(state?.krok ?? VYBER, state?.uprava);
});

// Po zavření karty odpovědi zmizí, proto se prohlížeč předtím zeptá.
window.addEventListener("beforeunload", (udalost) => {
  if (neulozeneOdpovedi) udalost.preventDefault();
});

// --- Start ---

document.getElementById("typy").append(
  ...DOTAZNIKY.map((jeden) => {
    const volba = tlacitko("", "vedlejsi typ", () => {
      nactiDotaznik(jeden.id);
      prejdiNaKrok(1);
    });
    volba.append(prvek("strong", jeden.nazev), prvek("span", jeden.popis));
    return volba;
  }),
);
const { krok: prvniKrok, uprava: prvniUprava } = obnovZalohu() || { krok: VYBER, uprava: false };
history.replaceState({ dotaznik: dotaznik?.id, krok: prvniKrok, uprava: prvniUprava }, "");
ukazKrok(prvniKrok, prvniUprava);
formular.hidden = false;
