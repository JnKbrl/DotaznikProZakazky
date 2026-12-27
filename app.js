// Nabídne typ projektu, vykreslí jeho otázky ze souboru otazky.js, přepíná části,
// kontroluje odpovědi, ukáže souhrn a spustí odeslání.

const NECHAM_NA_VAS = "Nechám na vás";
const V_PODKLADECH = "Je v podkladech";
const ODESLAT = "Odeslat odpovědi";
const CHYBA_EMAILU = "Zkontrolujte prosím e-mail, měl by vypadat třeba takto: jana@example.cz.";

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
let vyplnuje = false; // klient už něco vyplnil a ještě neodeslal
let neulozeneOdpovedi = false; // prohlížeč nepovolil zálohu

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

// Zpráva nad hlavními tlačítky.
function ukazStav(text, jeChyba = false) {
  stav.textContent = text;
  stav.classList.toggle("stav-chyba", jeChyba);
}

const naMale = (text) => text.charAt(0).toLowerCase() + text.slice(1);
const jeVyber = (otazka) => otazka.typ === "jedna" || otazka.typ === "vice";
const jeJednoPole = (otazka) => ["text", "dlouhy", "datum"].includes(otazka.typ);
const jeKomponenta = (otazka) => otazka.typ === "kalendar" || otazka.typ === "produkty";
const komponenta = (otazka) => document.getElementById(otazka.id).komponenta;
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

// --- Nápověda u otázky ---
//
// Otazník vpravo nahoře. Myší stačí najet, na mobilu a klávesnici se nápověda otevře kliknutím.

let otevrenaPomoc = null; // funkce, která zavře právě otevřenou nápovědu
let cisloPomoci = 0;

function pridejPomoc(obal, text, kCemu) {
  if (!text) return;
  const okno = prvek("p", text, "pomoc-text");
  okno.id = `pomoc-${++cisloPomoci}`;
  okno.hidden = true;
  let pripnuta = false; // otevřená kliknutím, zůstane i po odjetí myši

  const zavri = () => {
    okno.hidden = true;
    pripnuta = false;
    znak.setAttribute("aria-expanded", "false");
    if (otevrenaPomoc === zavri) otevrenaPomoc = null;
  };
  const otevri = () => {
    if (otevrenaPomoc !== zavri) otevrenaPomoc?.();
    otevrenaPomoc = zavri;
    okno.hidden = false;
    znak.setAttribute("aria-expanded", "true");
  };
  const znak = tlacitko("?", "pomoc", () => {
    if (pripnuta) return zavri();
    otevri();
    pripnuta = true;
  });
  znak.setAttribute("aria-label", `Nápověda: ${kCemu}`);
  znak.setAttribute("aria-expanded", "false");
  znak.setAttribute("aria-controls", okno.id);
  znak.addEventListener("pointerenter", ({ pointerType }) => pointerType === "mouse" && otevri());
  znak.addEventListener("pointerleave", ({ pointerType }) => pointerType === "mouse" && !pripnuta && zavri());

  obal.classList.add("ma-pomoc");
  obal.querySelector(":scope > .popisek").after(znak, okno);
}

document.addEventListener("keydown", ({ key }) => key === "Escape" && otevrenaPomoc?.());
document.addEventListener("click", ({ target }) => {
  if (!target.closest(".pomoc, .pomoc-text")) otevrenaPomoc?.();
});

// --- Čtení odpovědí ---

const zaskrtnute = (otazka, jmeno) =>
  [...obalOtazky(otazka).querySelectorAll(`input[name="${jmeno}"]:checked`)].map((pole) => pole.value);

// Textová pole otázky, bez polí doplňujících otázek.
const textovaPole = (otazka) => [...obalOtazky(otazka).querySelectorAll(`[name="${otazka.id}"]`)];

// Pole seznamu po řádcích.
function radkySeznamu(otazka) {
  const pole = textovaPole(otazka);
  const sirka = otazka.sloupce.length;
  return Array.from({ length: pole.length / sirka }, (_, i) => pole.slice(i * sirka, (i + 1) * sirka));
}

function prectiOdpoved(otazka) {
  const odpoved = { otazka, hodnota: "", nechava: false, rozvedeno: false };
  odpoved.nechava =
    zaskrtnute(otazka, otazka.id + "-necham").length > 0 || zaskrtnute(otazka, otazka.id).includes(NECHAM_NA_VAS);

  if (jeVyber(otazka)) {
    const zvolene = zvoleneMoznosti(otazka).filter(({ text }) => text !== NECHAM_NA_VAS);
    odpoved.hodnota = zvolene.map(({ text }) => text).join("; ");
    odpoved.rozvedeno = zvolene.some(({ doplneni }) => doplneni);
  } else if (jeKomponenta(otazka)) {
    Object.assign(odpoved, komponenta(otazka).precti());
  } else if (otazka.typ === "seznam") {
    odpoved.radky = radkySeznamu(otazka).map((radek) => radek.map((pole) => pole.value.trim())).filter((radek) => radek.some(Boolean));
    odpoved.hodnota = odpoved.radky.map((radek) => radek.filter(Boolean).join(", ")).join("\n");
  } else {
    const [pole] = textovaPole(otazka);
    const vPodkladech = zaskrtnute(otazka, otazka.id + "-podklady").length > 0;
    const text = otazka.typ === "datum" && pole.value ? formatDne(Date.parse(pole.value) / DEN, { day: "numeric", month: "numeric", year: "numeric" }) : pole.value.trim();
    odpoved.hodnota = [text, vPodkladech && V_PODKLADECH].filter(Boolean).join("\n");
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
  const radek = prvek("label", "", `moznost moznost-${typ}`);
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
  else pole.type = otazka.typ === "datum" ? "date" : "text";
  if (otazka.typ === "datum") pole.min = naDatum(dnesniDen()).toISOString().slice(0, 10);
  return pole;
}

// Seznam polí, do kterého jde tlačítkem + přidat další řádek.
function vykresliSeznam(otazka, popisy) {
  const obal = prvek("div", "", "seznam");
  const radky = prvek("div", "", "seznam-radky");
  let cisloPole = 0;

  function pridej() {
    const poradi = radky.children.length + 1;
    const radek = prvek("div", "", "seznam-radek");
    const vicSloupcu = otazka.sloupce.length > 1;
    const pole = otazka.sloupce.map((sloupec, i) => {
      const jedno = vykresliPole(otazka);
      if (sloupec.email) jedno.type = "email";
      if (sloupec.doplnovani && poradi === 1) jedno.autocomplete = sloupec.doplnovani;
      jedno.setAttribute("aria-describedby", popisy);
      jedno.setAttribute("aria-label", poradi === 1 ? sloupec.popisek : `${sloupec.popisek}, řádek ${poradi}`);
      if (poradi === 1 && i === 0) jedno.id = otazka.id;
      if (!vicSloupcu) return jedno;
      // Každé pole má vlastní chybu hned pod sebou.
      const chyba = prvek("p", "", "chyba");
      chyba.id = `${otazka.id}-chyba-${++cisloPole}`;
      jedno.setAttribute("aria-describedby", `${popisy} ${chyba.id}`);
      const popisek = prvek("label");
      popisek.append(prvek("span", sloupec.popisek), jedno);
      const obalPole = prvek("div", "", "sloupec");
      obalPole.append(popisek, chyba);
      return obalPole;
    });
    radek.append(...pole);
    if (vicSloupcu) radek.classList.add("vic-sloupcu");
    if (poradi > 1) {
      const odebrat = tlacitko("Odebrat", "vedlejsi maly", () => {
        const predchozi = radek.previousElementSibling;
        radek.remove();
        zaznamenejZmenu();
        nastavChybu(otazka, "");
        predchozi.querySelector("input").focus();
      });
      odebrat.setAttribute("aria-label", `Odebrat řádek ${poradi}`);
      radek.append(odebrat);
    }
    radky.append(radek);
    return radek.querySelector("input");
  }

  pridej();
  obal.append(radky, tlacitko(`+ ${otazka.pridat}`, "pridat", () => pridej().focus()));
  return obal;
}

function vykresliOtazku(otazka) {
  const jednoPole = jeJednoPole(otazka);
  const obal = prvek(jednoPole ? "div" : "fieldset", "", "otazka");
  obal.id = otazka.id + "-otazka";

  const popisek = prvek(jednoPole ? "label" : "legend", otazka.popisek + (otazka.povinna ? "\u00a0*" : ""), "popisek");
  popisek.id = otazka.id + "-popisek";
  if (jednoPole) popisek.htmlFor = otazka.id;
  obal.append(popisek);
  pridejPomoc(obal, otazka.pomoc, otazka.popisek);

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
    pole.required = Boolean(otazka.povinna) && !otazka.nechamNaVas && !otazka.vPodkladech;
    pole.setAttribute("aria-describedby", popisy);
    obal.append(pole, chyba);
  } else {
    obal.setAttribute("aria-describedby", popisy);
    // U výběru a kalendáře patří chyba nad možnosti, jinak by byla daleko pod nimi.
    if (jeVyber(otazka) || otazka.typ === "kalendar") obal.append(chyba);
  }

  if (otazka.typ === "seznam") obal.append(vykresliSeznam(otazka, popisy));
  if (jeKomponenta(otazka)) {
    const vytvor = otazka.typ === "kalendar" ? vytvorKalendar : vytvorProdukty;
    obal.classList.toggle("bez-karty", otazka.typ === "produkty");
    obal.append(
      vytvor(otazka, () => {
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

  if (otazka.vPodkladech) {
    const volba = vykresliZaskrtavaci("checkbox", otazka.id + "-podklady", otazka.id + "-podklady", V_PODKLADECH);
    volba.querySelector("input").setAttribute("aria-describedby", popisek.id);
    obal.append(volba);
  }

  if (!obal.contains(chyba)) obal.append(chyba);

  obal.addEventListener("input", ({ target }) => {
    // Změny v doplňujících otázkách si hlídají ony samy.
    if (![otazka.id, otazka.id + "-necham", otazka.id + "-podklady"].includes(target.name)) return;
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

  // Pruh postupu je jen pro oko, čtečkám stačí text „Část 1 z 5“.
  const pruh = prvek("div", "", "postup-pruh");
  pruh.setAttribute("aria-hidden", "true");
  pruh.append(...casti.map((_, i) => prvek("span", "", i <= poradi ? "hotova" : "")));

  sekce.append(postup, pruh, nadpis, ...cast.otazky.map(vykresliOtazku));
  return sekce;
}

// --- Kontrola odpovědí ---

function nastavChybu(otazka, text) {
  const vicPoli = otazka.typ === "seznam" && otazka.sloupce.length > 1; // chyby jsou u jednotlivých polí
  document.getElementById(otazka.id + "-chyba").textContent = vicPoli ? "" : text;
  if (jeVyber(otazka) || jeKomponenta(otazka)) return;
  const radky = otazka.typ === "seznam" ? radkySeznamu(otazka) : [textovaPole(otazka)];
  const vsePrazdne = radky.flat().every((pole) => !pole.value.trim());
  radky.forEach((radek, i) => {
    const vyplnovat = radek.some((pole) => pole.value.trim()) || (vsePrazdne && i === 0);
    radek.forEach((pole, sloupec) => {
      const spatne = pole.validity.typeMismatch || (vyplnovat && !pole.value.trim());
      pole.setAttribute("aria-invalid", String(Boolean(text) && spatne));
      if (!vicPoli) return;
      const vyzva = pole.value.trim() ? CHYBA_EMAILU : `Doplňte prosím ${naMale(otazka.sloupce[sloupec].popisek)}.`;
      pole.closest(".sloupec").querySelector(".chyba").textContent = text && spatne ? vyzva : "";
    });
  });
}

function prekrocenyPocet(otazka) {
  return otazka.nejvyse && zvoleneMoznosti(otazka).length > otazka.nejvyse
    ? `Vybrat jde nejvýše ${otazka.nejvyse} možnosti. Některou prosím zrušte.`
    : "";
}

// Vrátí text chyby, nebo prázdný text, když je odpověď v pořádku.
function najdiChybu(otazka) {
  if (otazka.typ === "produkty") return komponenta(otazka).zkontroluj();
  const { hodnota, nechava, radky } = prectiOdpoved(otazka);
  if (otazka.povinna && !hodnota && !nechava) {
    if (otazka.chyba) return otazka.chyba;
    if (otazka.typ === "jedna") return "Vyberte prosím jednu možnost.";
    const vyzva = otazka.typ === "vice" ? "Vyberte prosím aspoň jednu možnost" : "Doplňte prosím odpověď";
    return vyzva + (otazka.nechamNaVas ? `, případně zvolte „${NECHAM_NA_VAS}“.` : ".");
  }
  if (radky?.some((radek) => radek.some((text) => !text))) return "Doplňte prosím v řádku všechny údaje.";
  if (radky && textovaPole(otazka).some((pole) => pole.validity.typeMismatch)) {
    return CHYBA_EMAILU;
  }
  if (otazka.typ === "datum" && !textovaPole(otazka)[0].validity.valid) return "Vyberte prosím dnešní nebo pozdější den.";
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
  if (jeKomponenta(otazka)) {
    komponenta(otazka).zaostri();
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

let casovacKopirovani;

document.getElementById("kopirovat").addEventListener("click", async ({ currentTarget: tlacitkoKopirovat }) => {
  const zprava = document.getElementById("kopirovat-stav");
  zprava.textContent = "";
  const brief = document.getElementById("brief");
  try {
    await navigator.clipboard.writeText(brief.textContent);
    // Potvrzení je přímo v tlačítku a návod, co dál, hned pod ním.
    tlacitkoKopirovat.textContent = "Zkopírováno";
    tlacitkoKopirovat.classList.add("zkopirovano");
    clearTimeout(casovacKopirovani);
    casovacKopirovani = setTimeout(() => {
      tlacitkoKopirovat.textContent = "Zkopírovat brief";
      tlacitkoKopirovat.classList.remove("zkopirovano");
    }, 4000);
    zprava.textContent =
      "Text briefu teď máte ve schránce. Otevřete třeba nový e-mail a vložte ho: na počítači Ctrl + V (na Macu Cmd + V), na mobilu podržte prst v textu a zvolte Vložit.";
  } catch {
    // Prohlížeč kopírování nepovolil: brief ukážeme a označíme.
    brief.closest("details").open = true;
    getSelection().selectAllChildren(brief);
    zprava.textContent = "Kopírování se nepovedlo. Text briefu je nahoře označený, zkopírujte ho prosím ručně.";
  }
});

// --- Odeslání ---

async function odesli() {
  odesilaSe = true;
  ukazStav("");
  tlacitkoPokracovat.setAttribute("aria-disabled", "true");
  tlacitkoPokracovat.classList.add("nacita");
  tlacitkoPokracovat.textContent = "Odesílám…";

  try {
    await odesliBrief(sestavBrief(dotaznik, prectiVsechnyOdpovedi()));
    smazZalohu();
    const pripomenout = dotaznik.casti
      .flatMap((cast) => viditelneOtazky(cast.otazky))
      .flatMap(zvoleneMoznosti)
      .some((moznost) => moznost.pripomenout);
    document.getElementById("pripomenuti").hidden = !pripomenout;
    prejdiNaKrok(kroky.indexOf("hotovo"));
  } catch (chyba) {
    console.error(chyba);
    tlacitkoPokracovat.textContent = ODESLAT;
    ukazStav(
      "Odeslání se nepovedlo, vaše odpovědi ale zůstaly vyplněné. Zkuste to prosím znovu, nebo zkopírujte brief a pošlete mi ho e-mailem.",
      true,
    );
    stav.scrollIntoView({ block: "nearest" });
  } finally {
    odesilaSe = false;
    tlacitkoPokracovat.removeAttribute("aria-disabled");
    tlacitkoPokracovat.classList.remove("nacita");
  }
}

// --- Záloha rozepsaných odpovědí ---
//
// Ukládá se jen v prohlížeči klienta (localStorage), aby se k dotazníku mohl vrátit později.
// Zmizí po odeslání, po kliknutí na Smazat nebo po 30 dnech.

const ZALOHA = "rozepsany-dotaznik-3"; // číslo zvyšte, když se změní podoba uložených dat
const PLATNOST_ZALOHY = 30 * 24 * 60 * 60 * 1000;
try {
  localStorage.removeItem("rozepsany-dotaznik-2"); // starší podoba, už by nešla načíst
} catch {
  // Bez ukládání není co mazat.
}
const pruhZalohy = document.getElementById("zaloha");

function zaznamenejZmenu() {
  vyplnuje = true;
  ukazStav("");
  ulozZalohu();
}

function ulozZalohu() {
  if (!dotaznik || !vyplnuje) return;
  const odpovedi = {};
  for (const [id, sekce] of vykreslene) {
    const ulozene = { zaskrtnute: [], texty: {}, komponenty: {} };
    for (const cast of sekce) {
      for (const pole of cast.querySelectorAll("input, textarea")) {
        if (pole.closest(".komponenta")) continue;
        if (pole.type === "radio" || pole.type === "checkbox") {
          if (pole.checked) ulozene.zaskrtnute.push(pole.id);
        } else {
          (ulozene.texty[pole.name] ??= []).push(pole.value);
        }
      }
      for (const obal of cast.querySelectorAll(".komponenta")) ulozene.komponenty[obal.id] = obal.komponenta.stav();
    }
    odpovedi[id] = ulozene;
  }
  try {
    localStorage.setItem(
      ZALOHA,
      JSON.stringify({ kdy: Date.now(), dotaznik: dotaznik.id, krok: aktualniKrok, uprava: upravaZeSouhrnu, odpovedi }),
    );
    neulozeneOdpovedi = false;
    pruhZalohy.hidden = false;
  } catch {
    // Prohlížeč ukládání nepovolil, dotazník funguje i bez zálohy.
    neulozeneOdpovedi = true;
  }
}

function smazZalohu() {
  try {
    localStorage.removeItem(ZALOHA);
  } catch {
    // Bez ukládání není co mazat.
  }
  vyplnuje = false;
  neulozeneOdpovedi = false;
  pruhZalohy.hidden = true;
}

document.getElementById("smazat").addEventListener("click", () => {
  if (!confirm("Opravdu smazat všechny vyplněné odpovědi a začít znovu?")) return;
  smazZalohu();
  location.reload();
});

// Vrátí odpovědi ze zálohy do dotazníku. Když záloha není, vrátí null.
function obnovZalohu() {
  let zaloha = null;
  try {
    zaloha = JSON.parse(localStorage.getItem(ZALOHA));
  } catch {
    return null;
  }
  if (!zaloha) return null;
  if (Date.now() - zaloha.kdy > PLATNOST_ZALOHY || !DOTAZNIKY.some((jeden) => jeden.id === zaloha.dotaznik)) {
    smazZalohu();
    return null;
  }

  for (const [id, { zaskrtnute, texty, komponenty }] of Object.entries(zaloha.odpovedi)) {
    if (!DOTAZNIKY.some((jeden) => jeden.id === id)) continue;
    nactiDotaznik(id);
    for (const [jmeno, hodnoty] of Object.entries(texty)) {
      const pridat = document.getElementById(jmeno + "-otazka")?.querySelector(":scope > .seznam > .pridat");
      const pole = document.getElementsByName(jmeno); // živý seznam, roste s přidanými řádky
      while (pridat && pole.length < hodnoty.length) pridat.click();
      pole.forEach((pole, i) => {
        pole.value = hodnoty[i] ?? "";
      });
    }
    for (const [idKomponenty, data] of Object.entries(komponenty)) {
      document.getElementById(idKomponenty)?.komponenta.obnov(data);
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
  vyplnuje = true;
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
  otevrenaPomoc?.();
  document.getElementById("kopirovat-stav").textContent = "";
  if (jeSouhrn(krok)) vykresliSouhrn();
  kroky.forEach((id, i) => {
    document.getElementById(id).hidden = i !== krok;
  });
  const bezOdeslani = jeSouhrn(krok) && !ID_FORMULARE;
  nadpisStranky.textContent = krok === VYBER ? "Dotazník k zakázce" : dotaznik.nadpis;
  uvod.hidden = krok !== 1;
  if (krok === 1) document.getElementById(kroky[krok] + "-nadpis").after(uvod);
  tlacitkoZpet.hidden = krok === VYBER || jeHotovo(krok) || uprava;
  tlacitkoPokracovat.hidden = krok === VYBER || jeHotovo(krok) || bezOdeslani;
  tlacitkoPokracovat.textContent = jeSouhrn(krok)
    ? ODESLAT
    : uprava
      ? "Hotovo, zpět k souhrnu"
      : "Pokračovat";
  ukazStav(bezOdeslani ? "Odeslání připravujeme, zatím se nic neodeslalo." : "");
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

// Když záloha nefunguje, odpovědi by po zavření zmizely, proto se prohlížeč předtím zeptá.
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
