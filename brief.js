// Sestaví z odpovědí brief pro designéra. Podoba briefu je popsaná v SPEC.md.
//
// Vstup je dotazník a seznam částí: { nazev, odpovedi: [{ otazka, hodnota, kratce, nechava, rozvedeno }] }
//   hodnota   text odpovědi, prázdný když klient nic nevyplnil
//   kratce    kratší podoba do shrnutí a předmětu (má ji jen kalendář)
//   nechava   true = klient zvolil „Nechám na vás“
//   rozvedeno true = zvolená možnost odkryla doplňující otázky

function sestavBrief(dotaznik, casti) {
  const vsechny = casti.flatMap((cast) => cast.odpovedi);
  const najdi = (role) => vsechny.find(({ otazka }) => otazka.role === role);

  const odsad = (text) => text.replace(/^/gm, "  ");
  const naRadek = (text) => text.replace(/\s*\n\s*/g, ", ");
  const polozka = ({ otazka, hodnota }) => `- ${otazka.popisek}\n${odsad(hodnota)}`;
  const seznam = (radky) => (radky.length ? radky.join("\n") : "- nic");
  const jenRozcestnik = ({ otazka, rozvedeno }) => otazka.rozcestnik && rozvedeno;

  // 1. Shrnutí
  const shrnuti = vsechny
    .filter(({ otazka, hodnota }) => otazka.shrnuti && hodnota)
    .map(({ otazka, hodnota, kratce }) => `- ${otazka.shrnuti}: ${naRadek(kratce || hodnota)}`);

  // 2. Co je dané, rozdělené podle částí dotazníku
  const dane = casti
    .map(({ nazev, odpovedi }) => {
      const konkretni = odpovedi.filter(
        (odpoved) =>
          odpoved.hodnota &&
          !odpoved.nechava &&
          !odpoved.otazka.podklady &&
          !jenRozcestnik(odpoved) &&
          (!odpoved.otazka.shrnuti || odpoved.kratce),
      );
      return konkretni.length ? `${nazev}\n${konkretni.map(polozka).join("\n")}` : "";
    })
    .filter(Boolean);

  // 3. Co mám domyslet. K „Nechám na vás“ mohl klient ještě něco připsat.
  const domyslet = vsechny
    .filter(({ nechava }) => nechava)
    .map(({ otazka, hodnota }) => `- ${otazka.popisek}` + (hodnota ? `\n${odsad("Klient uvedl: " + hodnota)}` : ""));

  // 4. Co je potřeba zjistit
  const zjistit = vsechny
    .filter(({ otazka, hodnota, nechava }) => !hodnota && !nechava && !otazka.nezjistovat)
    .map(({ otazka }) => `- ${otazka.popisek}`);

  // 5. Podklady
  const podklady = vsechny
    .filter((odpoved) => odpoved.otazka.podklady && odpoved.hodnota && !jenRozcestnik(odpoved))
    .map(polozka);

  const zakaznik = najdi("zakaznik")?.hodnota || "";
  const termin = najdi("termin");
  const predmet = `Brief: ${dotaznik.predmet} – ${zakaznik} – ${termin?.kratce || termin?.hodnota || "termín na mně"}`;

  const oddily = [
    { id: "shrnuti", nadpis: "1. SHRNUTÍ", text: seznam(shrnuti) },
    { id: "dane", nadpis: "2. CO JE DANÉ", text: dane.join("\n\n") || "- nic" },
    { id: "domyslet", nadpis: "3. CO MÁM DOMYSLET", text: seznam(domyslet) },
    { id: "zjistit", nadpis: "4. CO JE POTŘEBA ZJISTIT", text: seznam(zjistit) },
    { id: "podklady", nadpis: "5. PODKLADY", text: seznam(podklady) },
  ];

  // Jako odesílatele uvedeme první e-mail pro návrhy.
  return { jmeno: zakaznik, email: najdi("email").hodnota.split("\n")[0], predmet, oddily };
}
