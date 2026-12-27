// Kalendář, ve kterém si klient naplánuje konečný termín a kola připomínek.
// Klient vybere, kdy má být hotovo. Kola se navrhnou sama a jdou posunout.
// Každé datum jde vybrat v kalendáři, nebo napsat. S „jedenDen“ se vybírá jen jedno datum bez kol.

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

// Přečte ručně napsané datum, třeba „15. 2.“, „15.2.2027“ nebo „15/2/27“. Bez roku vezme nejbližší takový den.
function prectiDatum(text) {
  const shoda = text.trim().match(/^(\d{1,2})[\s./-]+(\d{1,2})[\s./-]*(\d{4}|\d{2})?$/);
  if (!shoda) return null;
  const [, den, mesic, rok] = shoda;
  const naDen = (celyRok) => {
    const vysledek = Date.UTC(celyRok, mesic - 1, den) / DEN;
    return naDatum(vysledek).getUTCDate() === Number(den) && naDatum(vysledek).getUTCMonth() === mesic - 1 ? vysledek : null;
  };
  if (rok) return naDen(rok.length === 2 ? 2000 + Number(rok) : Number(rok));
  const letos = naDatum(dnesniDen()).getUTCFullYear();
  const vysledek = naDen(letos);
  return vysledek !== null && vysledek >= dnesniDen() ? vysledek : naDen(letos + 1);
}

function vytvorKalendar(otazka, poZmene) {
  const HOTOVO = otazka.jedenDen ? 0 : POCET_KOL; // pořadí konečného termínu za koly připomínek
  const nazvy = [...Array.from({ length: HOTOVO }, (_, i) => `${i + 1}. kolo připomínek`), otazka.jedenDen ? "Termín" : "Hotovo"];
  const zkratky = nazvy.map((_, i) => (i === HOTOVO ? nazvy[i] : `${i + 1}. kolo`));
  const dnes = dnesniDen();

  const terminy = nazvy.map(() => null);
  const chyby = nazvy.map(() => ""); // u ručně napsaných dat, která nejdou použít
  let aktivni = HOTOVO;

  // Nejdřív a nejpozději možný den, aby se všechny rozestupy vešly.
  const nejdriv = (i) => (otazka.jedenDen ? dnes : dnes + ROZESTUP * (i + 1));
  const nejpozdeji = (i) => (i === HOTOVO || terminy[HOTOVO] === null ? Infinity : terminy[HOTOVO] - ROZESTUP * (HOTOVO - i));
  const jdeVybrat = (den) => den >= nejdriv(aktivni) && den <= nejpozdeji(aktivni);
  const kratceDen = (den) => formatDne(den, { day: "numeric", month: "numeric", year: "numeric" });

  let kurzor = nejdriv(HOTOVO); // den, na kterém stojí klávesnice
  let mesic = mesicDne(kurzor);

  const obal = prvek("div", "", "kalendar komponenta");
  obal.id = otazka.id;
  const pokyn = prvek(
    "p",
    "Vyberte, kdy má být hotovo, a kola připomínek se navrhnou sama. Každé datum můžete změnit v kalendáři, nebo přepsat.",
    "napoveda",
  );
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
  vyzva.id = otazka.id + "-vyzva";
  vyzva.setAttribute("aria-live", "polite");
  const mesicniBlok = prvek("div", "", "kalendar-blok");
  mesicniBlok.append(vyzva, hlavicka, tabulka);

  // Řádky termínů: název přepne kalendář na daný termín, do pole vedle jde datum napsat.
  // Kalendář je pořád na stejném místě pod nimi.
  const radky = nazvy.map((nazev, i) => {
    const radek = prvek("div", "", "termin");
    const vyberTermin = tlacitko("", "termin-nazev", () => upravuj(i));
    const denTydne = prvek("span", "", "termin-den");
    vyberTermin.append(prvek("span", zkratky[i]), denTydne);
    const pole = prvek("input");
    pole.type = "text";
    pole.autocomplete = "off";
    pole.placeholder = "např. 15. 2.";
    pole.setAttribute("aria-label", `${nazev}, datum`);
    pole.setAttribute("aria-describedby", vyzva.id);
    pole.addEventListener("focus", () => {
      upravuj(i);
      pole.select();
    });
    pole.addEventListener("change", () => napis(i));
    pole.addEventListener("keydown", (udalost) => {
      if (udalost.key !== "Enter") return;
      udalost.preventDefault(); // Enter potvrdí datum, neodešle formulář
      napis(i);
    });
    // Klikat jde na celý řádek, nejen na název.
    radek.addEventListener("click", ({ target }) => target === radek && upravuj(i));
    radek.append(vyberTermin, pole);
    prehled.append(radek);
    return { radek, vyberTermin, denTydne, pole };
  });
  if (!otazka.jedenDen) obal.append(pokyn);
  obal.append(prehled, mesicniBlok, oznameni);

  // Ručně napsané datum
  function napis(i) {
    aktivni = i;
    const text = radky[i].pole.value;
    const den = prectiDatum(text);
    chyby[i] = "";
    if (!text.trim() || den === terminy[i]) {
      vykresli();
      poZmene(); // smaže případnou starou chybu
    } else if (den !== null && jdeVybrat(den)) {
      ukazDen(den);
      vyber(den);
    } else {
      chyby[i] =
        den === null
          ? "Napište prosím datum jako den, měsíc a rok, například 15. 2. 2027."
          : den < nejdriv(i)
            ? `${nazvy[i]} může být nejdřív ${kratceDen(nejdriv(i))}.`
            : `${nazvy[i]} může být nejpozději ${kratceDen(nejpozdeji(i))}, nebo posuňte Hotovo.`;
      vykresli();
    }
  }

  function ukazDen(den) {
    kurzor = den;
    mesic = mesicDne(den);
  }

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
    chyby.fill("");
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

  // Měsíc necháme, jaký je. Přepne se, jen když v něm pro tento termín není co vybrat.
  function upravuj(i) {
    if (i === aktivni) return;
    aktivni = i;
    const prvni = Math.max(prvniDen(mesic), nejdriv(i));
    const posledni = Math.min(prvniDen(mesic + 1) - 1, nejpozdeji(i));
    if (prvni > posledni) ukazDen(terminy[i] ?? nejdriv(i));
    else kurzor = Math.min(Math.max(terminy[i] ?? prvni, prvni), posledni);
    vykresli();
  }

  const popisTerminu = () =>
    nazvy
      .map((nazev, i) => `${nazev}: ${formatDne(terminy[i], { weekday: "long", day: "numeric", month: "numeric", year: "numeric" })}`)
      .join("\n");

  function vykresli() {
    radky.forEach(({ radek, vyberTermin, denTydne, pole }, i) => {
      radek.classList.toggle("termin-aktivni", i === aktivni);
      vyberTermin.setAttribute("aria-pressed", String(i === aktivni));
      denTydne.textContent = terminy[i] === null ? "zatím nevybráno" : formatDne(terminy[i], { weekday: "long" });
      pole.setAttribute("aria-invalid", String(Boolean(chyby[i])));
      if (!chyby[i]) pole.value = terminy[i] === null ? "" : kratceDen(terminy[i]);
    });

    // Řekneme, které dny jdou vybrat, ať není divné, že jsou ostatní šedé.
    const od = nejdriv(aktivni);
    const posledni = nejpozdeji(aktivni);
    vyzva.classList.toggle("kalendar-chyba", Boolean(chyby[aktivni]));
    vyzva.textContent =
      chyby[aktivni] ||
      (posledni === Infinity
        ? `${nazvy[aktivni]}: vyberte den od ${kratceDen(od)}`
        : od === posledni
          ? `${nazvy[aktivni]} teď posunout nejde. Vyberte pozdější Hotovo.`
          : `${nazvy[aktivni]}: vyberte den od ${kratceDen(od)} do ${kratceDen(posledni)}`);

    nazevMesice.textContent = formatDne(prvniDen(mesic), { month: "long", year: "numeric" });
    predchozi.disabled = mesic <= mesicDne(dnes);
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

    const tydny = [zahlavi];
    const prvni = prvniDen(mesic);
    const konec = prvniDen(mesic + 1);
    // Vždy šest týdnů, ať se výška kalendáře mezi měsíci nemění.
    const pondeli = prvni - ((naDatum(prvni).getUTCDay() + 6) % 7);
    for (let tyden = pondeli; tyden < pondeli + 42; tyden += 7) {
      const radek = prvek("tr");
      for (let den = tyden; den < tyden + 7; den++) {
        const bunka = prvek("td");
        if (den >= prvni && den < konec) bunka.append(vykresliDen(den));
        radek.append(bunka);
      }
      tydny.push(radek);
    }
    tabulka.replaceChildren(...tydny);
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
        : otazka.jedenDen
          ? { hodnota: kratceDen(terminy[HOTOVO]) }
          : { hodnota: popisTerminu(), kratce: kratceDen(terminy[HOTOVO]) },
    // Nedopsané nebo nemožné datum nesmí projít bez povšimnutí.
    zkontroluj() {
      const spatne = chyby.findIndex(Boolean);
      if (spatne < 0) return "";
      upravuj(spatne);
      return "Opravte prosím datum označené červeně.";
    },
    zaostri: () => (radky.find(({ pole }) => pole.getAttribute("aria-invalid") === "true")?.pole ?? tabulka.querySelector('[tabindex="0"]')).focus(),
  };
  return obal;
}
