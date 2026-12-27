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
  const vyzva = prvek("p", "", "kalendar-vyzva");
  const mesicniBlok = prvek("div", "", "kalendar-blok");
  mesicniBlok.append(vyzva, hlavicka, tabulka);
  obal.append(pokyn, prehled, oznameni);

  // Řádky termínů. Kliknutím na řádek se měsíc otevře přímo pod ním.
  const radky = nazvy.map((_, i) => {
    const radek = tlacitko("", "vedlejsi termin", () => upravuj(i));
    prehled.append(radek);
    return radek;
  });
  prehled.append(mesicniBlok);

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
    radky[i].focus();
  }

  const popisTerminu = () =>
    nazvy
      .map((nazev, i) => `${nazev}: ${formatDne(terminy[i], { weekday: "long", day: "numeric", month: "numeric", year: "numeric" })}`)
      .join("\n");

  function vykresli() {
    const vybrano = terminy[HOTOVO] !== null;
    pokyn.textContent = vybrano
      ? "Připomínky mi pošlete vždy nejpozději v den daného kola. Termíny jsou navržené. Když chcete některý změnit, klikněte na něj."
      : "Klikněte na den, kdy má být hotovo. Kola připomínek se pak navrhnou sama.";

    radky.forEach((radek, i) => {
      radek.hidden = !vybrano;
      if (!vybrano) return;
      radek.setAttribute("aria-expanded", String(i === aktivni));
      radek.replaceChildren(
        prvek("span", nazvy[i]),
        prvek("strong", formatDne(terminy[i], { weekday: "short", day: "numeric", month: "numeric", year: "numeric" })),
        prvek("span", i === aktivni ? "Vyberte den níže" : "Změnit", "termin-akce"),
      );
    });
    // Přesouváme jen při změně řádku, ať klávesnice neztratí místo.
    if (radky[aktivni].nextElementSibling !== mesicniBlok) radky[aktivni].after(mesicniBlok);

    // Řekneme, kam až jde termín posunout, ať není divné, že jsou ostatní dny šedé.
    const od = nejdriv(aktivni);
    const posledni = nejpozdeji(aktivni);
    const den = (cislo) => formatDne(cislo, { day: "numeric", month: "numeric" });
    vyzva.hidden = !vybrano;
    vyzva.textContent =
      aktivni === HOTOVO
        ? "Kdy má být hotovo?"
        : od === posledni
          ? `${nazvy[aktivni]} teď posunout nejde, mezi termíny musí být aspoň týden. Když chcete víc času, vyberte pozdější den u Hotovo.`
          : `${nazvy[aktivni]}: vyberte den od ${den(od)} do ${den(posledni)}`;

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
