// Sestaví z odpovědí brief pro designéra. Podoba briefu je popsaná v SPEC.md.
//
// Vstup je seznam částí: { nazev, odpovedi: [{ otazka, hodnota, zvlastni }] }
//   hodnota   text odpovědi, prázdný když klient nic nevyplnil
//   zvlastni  "Nevím", "Nechám na vás", nebo prázdný text

function sestavBrief(casti) {
  const vsechny = casti.flatMap((cast) => cast.odpovedi);
  const najdi = (id) => vsechny.find(({ otazka }) => otazka.id === id);

  const odsad = (text) => text.replace(/^/gm, "  ");
  const polozka = ({ otazka, hodnota }) => `- ${otazka.popisek}\n${odsad(hodnota)}`;
  const seznam = (radky) => (radky.length ? radky.join("\n") : "- nic");
  // K „Nevím“ a „Nechám na vás“ mohl klient ještě něco připsat.
  const sPoznamkou = ({ otazka, hodnota }) =>
    `- ${otazka.popisek}` + (hodnota ? `\n${odsad("Klient uvedl: " + hodnota)}` : "");

  // 1. Shrnutí
  const shrnuti = vsechny
    .filter(({ otazka }) => otazka.shrnuti)
    .map(({ otazka, hodnota, zvlastni }) => {
      const text = [zvlastni === NEVIM ? "klient neví" : zvlastni, hodnota].filter(Boolean).join(", ");
      return `- ${otazka.shrnuti}: ${text || "neuvedeno"}`;
    });

  // 2. Co je dané, rozdělené podle částí dotazníku
  const dane = casti
    .map(({ nazev, odpovedi }) => {
      const konkretni = odpovedi.filter(
        ({ otazka, hodnota, zvlastni }) => hodnota && !zvlastni && !otazka.shrnuti && !otazka.podklady,
      );
      return konkretni.length ? `${nazev}\n${konkretni.map(polozka).join("\n")}` : "";
    })
    .filter(Boolean);

  // 3. Co mám domyslet
  const domyslet = vsechny.filter(({ zvlastni }) => zvlastni === NECHAM_NA_VAS).map(sPoznamkou);

  // 4. Co je potřeba zjistit, rozdělené podle toho, koho se zeptat
  const zjistit = new Map();
  for (const odpoved of vsechny) {
    const chybi = odpoved.zvlastni === NEVIM || (!odpoved.zvlastni && !odpoved.hodnota);
    if (!chybi || odpoved.otazka.nezjistovat) continue;
    const koho = odpoved.otazka.zeptatSe || "klient";
    zjistit.set(koho, [...(zjistit.get(koho) || []), sPoznamkou(odpoved)]);
  }
  const zjistitText = [...zjistit].map(([koho, radky]) => `Zeptat se: ${koho}\n${radky.join("\n")}`);

  // 5. Podklady
  const podklady = vsechny.filter(({ otazka, hodnota }) => otazka.podklady && hodnota).map(polozka);

  const termin = najdi("termin-dat");
  const predmet = `Brief: etiketa – ${najdi("jmeno").hodnota} – ${termin.hodnota || "termín neznámý"}`;

  const oddily = [
    { id: "shrnuti", nadpis: "1. SHRNUTÍ", text: seznam(shrnuti) },
    { id: "dane", nadpis: "2. CO JE DANÉ", text: dane.join("\n\n") || "- nic" },
    { id: "domyslet", nadpis: "3. CO MÁM DOMYSLET", text: seznam(domyslet) },
    { id: "zjistit", nadpis: "4. CO JE POTŘEBA ZJISTIT", text: zjistitText.join("\n\n") || "- nic" },
    { id: "podklady", nadpis: "5. PODKLADY", text: seznam(podklady) },
  ];

  return { jmeno: najdi("jmeno").hodnota, email: najdi("email").hodnota, predmet, oddily };
}
