// Kalendář, ve kterém si klient naplánuje konečný termín a kola připomínek.
// Klient vybere, kdy má být hotovo. Kola se navrhnou sama a jdou posunout.

const POCET_KOL = 3;
const ROZESTUP = 7; // nejméně dní mezi termíny

// Dny počítáme jako pořadová čísla, ať výpočty nerozhodí změna času.
const DEN = 86400000;
const naDatum = (den) => new Date(den * DEN);
const formatDne = (den, tvar) => naDatum(den).toLocaleDateString("cs-CZ", { ...tvar, timeZone: "UTC" });
const mesicDne = (den) => naDatum(den).getUTCFullYear() * 12 + naDatum(den).getUTCMonth();
const prvniDen = (mesic) => Date.UTC(Math.floor(mesic / 12), mesic % 12, 1) / DEN;

function dnesniDen() {
  const ted = new Date();
  return Date.UTC(ted.getFullYear(), ted.getMonth(), ted.getDate()) / DEN;
}

function vytvorKalendar(otazka, poZmene) {
  const HOTOVO = POCET_KOL; // pořadí konečného termínu za koly připomínek
  const nazvy = [...Array.from({ length: POCET_KOL }, (_, i) => `${i + 1}. kolo připomínek`), "Hotovo"];
  const zkratky = nazvy.map((_, i) => (i === HOTOVO ? "Hotovo" : `${i + 1}. kolo`));
  const dnes = dnesniDen();

  const terminy = nazvy.map(() => null);
  let aktivni = HOTOVO;

  // Nejdřív a nejpozději možný den, aby se všechny rozestupy vešly.
  const nejdriv = (i) => dnes + ROZESTUP * (i + 1);
  const nejpozdeji = (i) => (i === HOTOVO ? Infinity : terminy[HOTOVO] - ROZESTUP * (HOTOVO - i));
  const jdeVybrat = (den) => den >= nejdriv(aktivni) && den <= nejpozdeji(aktivni);

  let kurzor = nejdriv(HOTOVO); // den, na kterém stojí klávesnice
  let mesic = mesicDne(kurzor);

  const obal = prvek("div", "", "kalendar komponenta");
  obal.id = otazka.id;
  const pokyn = prvek("p", "", "napoveda");
  const prehled = prvek("div", "", "terminy");
  const hlavicka = prvek("div", "", "kalendar-hlavicka");
  const predchozi = tlacitko("‹", "vedlejsi maly", () => zmenMesic(-1));
  predchozi.setAttribute("aria-label", "Předchozí měsíc");
  const dalsi = tlacitko("›", "vedlejsi maly", () => zmenMesic(1));
  dalsi.setAttribute("aria-label", "Další měsíc");
  const nazevMesice = prvek("p", "", "kalendar-mesic");
  nazevMesice.id = otazka.id + "-mesic";
  nazevMesice.setAttribute("aria-live", "polite");
  hlavicka.append(predchozi, nazevMesice, dalsi);
  const tabulka = prvek("table");
  tabulka.setAttribute("aria-labelledby", nazevMesice.id);
  const oznameni = prvek("p", "", "jen-ctecka");
  oznameni.setAttribute("role", "status");
  obal.append(pokyn, prehled, hlavicka, tabulka, oznameni);

  function vyber(den) {
    if (!jdeVybrat(den)) return;
    terminy[aktivni] = den;
    // Ostatní termíny posuneme jen tolik, aby zůstal rozestup.
    for (let i = aktivni - 1; i >= 0; i--) {
      terminy[i] = Math.min(terminy[i] ?? Infinity, terminy[i + 1] - ROZESTUP);
    }
    for (let i = aktivni + 1; i <= HOTOVO; i++) {
      terminy[i] = Math.max(terminy[i], terminy[i - 1] + ROZESTUP);
    }
    kurzor = den;
    oznameni.textContent = popisTerminu();
    vykresli();
    poZmene();
  }

  function zmenMesic(posun) {
    mesic += posun;
    kurzor = Math.max(prvniDen(mesic), Math.min(kurzor, prvniDen(mesic + 1) - 1));
    if (mesicDne(kurzor) !== mesic) kurzor = prvniDen(mesic);
    vykresli();
  }

  function upravuj(i) {
    aktivni = i;
    kurzor = terminy[i];
    mesic = mesicDne(kurzor);
    vykresli();
    prehled.children[i].focus();
  }

  const popisTerminu = () =>
    nazvy
      .map((nazev, i) => `${nazev}: ${formatDne(terminy[i], { weekday: "long", day: "numeric", month: "numeric", year: "numeric" })}`)
      .join("\n");

  function vykresli() {
    const vybrano = terminy[HOTOVO] !== null;
    pokyn.textContent = vybrano
      ? "Připomínky mi pošlete vždy nejpozději v den daného kola. Termíny jsou navržené. Když chcete některý posunout, klikněte na něj a pak na jiný den."
      : "Klikněte na den, kdy má být hotovo. Kola připomínek se pak navrhnou sama.";

    prehled.hidden = !vybrano;
    if (vybrano) {
      prehled.replaceChildren(
        ...nazvy.map((nazev, i) => {
          const polozka = tlacitko("", "vedlejsi termin", () => upravuj(i));
          polozka.setAttribute("aria-pressed", String(i === aktivni));
          polozka.append(
            prvek("span", nazev),
            prvek("strong", formatDne(terminy[i], { weekday: "short", day: "numeric", month: "numeric", year: "numeric" })),
          );
          return polozka;
        }),
      );
    }

    nazevMesice.textContent = formatDne(prvniDen(mesic), { month: "long", year: "numeric" });
    predchozi.disabled = mesic <= mesicDne(nejdriv(aktivni));
    dalsi.disabled = aktivni !== HOTOVO && mesic >= mesicDne(nejpozdeji(aktivni));
    vykresliDny();
  }

  function vykresliDny() {
    const zahlavi = prvek("tr");
    for (const [zkratka, cely] of [["po", "pondělí"], ["út", "úterý"], ["st", "středa"], ["čt", "čtvrtek"], ["pá", "pátek"], ["so", "sobota"], ["ne", "neděle"]]) {
      const bunka = prvek("th", zkratka);
      bunka.scope = "col";
      bunka.abbr = cely;
      zahlavi.append(bunka);
    }

    const radky = [zahlavi];
    const prvni = prvniDen(mesic);
    const konec = prvniDen(mesic + 1);
    const pondeli = prvni - ((naDatum(prvni).getUTCDay() + 6) % 7);
    for (let tyden = pondeli; tyden < konec; tyden += 7) {
      const radek = prvek("tr");
      for (let den = tyden; den < tyden + 7; den++) {
        const bunka = prvek("td");
        if (den >= prvni && den < konec) bunka.append(vykresliDen(den));
        radek.append(bunka);
      }
      radky.push(radek);
    }
    tabulka.replaceChildren(...radky);
  }

  function vykresliDen(den) {
    const poradi = terminy.indexOf(den);
    const pole = tlacitko("", "den", () => {
      vyber(den);
      tabulka.querySelector('[tabindex="0"]')?.focus();
    });
    pole.append(prvek("span", String(naDatum(den).getUTCDate())));
    if (poradi >= 0) {
      pole.classList.add("den-termin");
      pole.append(prvek("small", zkratky[poradi]));
    }
    if (poradi === aktivni) pole.classList.add("den-aktivni");
    pole.setAttribute(
      "aria-label",
      formatDne(den, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) +
        (poradi >= 0 ? `, ${nazvy[poradi]}` : ""),
    );
    if (!jdeVybrat(den)) pole.setAttribute("aria-disabled", "true");
    pole.tabIndex = den === kurzor ? 0 : -1;
    return pole;
  }

  // Šipky posouvají den, Tab z kalendáře odejde.
  tabulka.addEventListener("keydown", (udalost) => {
    const posun = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[udalost.key];
    if (!posun) return;
    udalost.preventDefault();
    const cil = kurzor + posun;
    if (cil < dnes) return;
    kurzor = cil;
    mesic = mesicDne(kurzor);
    vykresli();
    tabulka.querySelector('[tabindex="0"]').focus();
  });

  vykresli();

  obal.komponenta = {
    stav: () => terminy,
    obnov(ulozene) {
      // Mezitím mohl uběhnout čas, moc brzké termíny už neobnovujeme.
      if (ulozene.length !== terminy.length || ulozene.some((den, i) => den === null || den < nejdriv(i))) return;
      terminy.splice(0, terminy.length, ...ulozene);
      kurzor = terminy[HOTOVO];
      mesic = mesicDne(kurzor);
      vykresli();
    },
    precti: () =>
      terminy[HOTOVO] === null
        ? { hodnota: "" }
        : {
            hodnota: popisTerminu(),
            kratce: formatDne(terminy[HOTOVO], { day: "numeric", month: "numeric", year: "numeric" }),
          },
    zaostri: () => tabulka.querySelector('[tabindex="0"]').focus(),
  };
  return obal;
}
