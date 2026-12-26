// Obsah dotazníků. Texty a otázky se mění tady, logika je v app.js a produkty.js.
// Nový typ projektu přidáte jako další položku do seznamu DOTAZNIKY úplně dole.
//
// Vlastnosti otázky:
//   id          jedinečný název bez mezer a diakritiky (jedinečný v rámci dotazníku)
//   popisek     text otázky
//   typ         "text"     krátká odpověď
//               "dlouhy"   delší odpověď na víc řádků
//               "seznam"   víc krátkých odpovědí, další řádek se přidá tlačítkem +
//               "jedna"    výběr jedné možnosti
//               "vice"     výběr více možností
//               "kalendar" plán termínů (kalendar.js)
//               "produkty" karty produktů s variantami (produkty.js)
//   povinna     true = bez odpovědi nejde pokračovat
//   nechamNaVas true = nabídne „Nechám na vás“
//   vPodkladech true = nabídne „Je v podkladech“ (typy "text" a "dlouhy")
//   napoveda    vysvětlení pod otázkou (nemusí být)
//   chyba       vlastní hláška, když povinná odpověď chybí (nemusí být)
//   moznosti    seznam možností pro typy "jedna" a "vice"
//   nejvyse     kolik možností jde vybrat (jen typ "vice", nemusí být)
//   sloupce     pole v jednom řádku (jen typ "seznam"): [{ popisek, email, doplnovani }]
//               email = kontroluje, že jde o e-mail, doplnovani = co má nabídnout prohlížeč
//   pridat      text tlačítka + (jen typ "seznam")
//
// Možnost je buď jen text, nebo { text, doplneni, pripomenout }:
//   doplneni    otázky, které se ukážou po zvolení této možnosti
//   pripomenout true = po odeslání připomene poslání podkladů e-mailem
//
// Jak se otázka objeví v briefu (nemusí být):
//   shrnuti     název řádku ve shrnutí na začátku briefu
//   role        "kontakt" nebo "termin" = použije se v předmětu a u odesílatele
//   podklady    true = patří do oddílu Podklady
//   rozcestnik  true = otázka jen odkrývá další, v briefu stačí odpověď na ně
//   nezjistovat true = když odpověď chybí, nevadí

// --- Části společné pro všechny dotazníky ---

const KONTAKT = {
  id: "kontakt",
  nazev: "Kontakt",
  otazky: [
    {
      id: "schvaluje",
      popisek: "Kdo bude návrhy schvalovat?",
      typ: "seznam",
      povinna: true,
      napoveda: "Na tyto e-maily budu návrhy posílat.",
      sloupce: [
        { popisek: "Jméno a příjmení", doplnovani: "name" },
        { popisek: "E-mail", email: true, doplnovani: "email" },
      ],
      pridat: "Přidat dalšího člověka",
      chyba: "Napište prosím jméno a e-mail.",
      shrnuti: "Schvaluje",
      role: "kontakt",
    },
  ],
};

const TERMIN = {
  id: "termin",
  nazev: "Termíny",
  otazky: [
    {
      id: "termin-volba",
      popisek: "Do kdy to potřebujete mít hotové?",
      typ: "jedna",
      povinna: true,
      rozcestnik: true,
      napoveda: "Běžně počítám se 3 koly připomínek, mezi kterými je vždy aspoň týden. Celkem to vychází nejméně na 4 týdny.",
      moznosti: [
        {
          text: "Vyberu datum v kalendáři",
          doplneni: [
            {
              id: "termin-kalendar",
              popisek: "Plán termínů",
              typ: "kalendar",
              povinna: true,
              chyba: "Vyberte prosím v kalendáři den, kdy má být hotovo.",
              shrnuti: "Termín",
              role: "termin",
            },
            {
              id: "termin-posun",
              popisek: "Dá se konečný termín posunout?",
              typ: "jedna",
              povinna: true,
              moznosti: [
                {
                  text: "Ano",
                  doplneni: [
                    { id: "termin-posun-kolik", popisek: "Nejpozději do kdy?", typ: "text", nezjistovat: true },
                  ],
                },
                {
                  text: "Ne, je pevný",
                  doplneni: [
                    {
                      id: "termin-navazany",
                      popisek: "Na co je navázaný?",
                      typ: "text",
                      napoveda: "Například na veletrh, začátek prodeje nebo objednaný tisk.",
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          text: "Spěchá to, potřebuji to dřív než za 4 týdny",
          doplneni: [
            {
              id: "termin-spech",
              popisek: "Do kdy a proč?",
              typ: "text",
              povinna: true,
              napoveda: "Ozvu se vám, jestli se to dá stihnout. Bude to nejspíš znamenat méně kol připomínek.",
              shrnuti: "Termín (spěchá)",
              role: "termin",
            },
          ],
        },
        "Nechám na vás",
      ],
    },
  ],
};

const ZAVER = {
  id: "zaver",
  nazev: "Podklady a poznámky",
  otazky: [
    {
      id: "podklady",
      popisek: "Jak mi předáte podklady?",
      typ: "jedna",
      povinna: true,
      podklady: true,
      rozcestnik: true,
      napoveda:
        "Tedy logo, brand manuál, fotky, písma nebo texty. Ideálně je nahrajte na Disk Google nebo podobné úložiště a pošlete mi odkaz.",
      moznosti: [
        {
          text: "Vložím odkaz",
          doplneni: [
            {
              id: "podklady-odkaz",
              popisek: "Odkaz na podklady",
              typ: "dlouhy",
              povinna: true,
              podklady: true,
              napoveda: "Zkontrolujte prosím, že odkaz otevře každý, kdo ho má.",
            },
          ],
        },
        { text: "Pošlu je jako odpověď na e-mail, ve kterém mi přišel tento dotazník", pripomenout: true },
        "Žádné podklady nemám",
      ],
    },
    {
      id: "poznamky",
      popisek: "Máte speciální požadavky nebo poznámky?",
      typ: "dlouhy",
      nezjistovat: true,
      napoveda: "Cokoli, na co jsem se nezeptal a měl bych to vědět.",
    },
  ],
};

// --- Etikety ---

// Karta produktu. Co se na etiketě objeví, se zaškrtává, možnosti mají tyto vlastnosti:
//   id, text    název možnosti
//   predem      true = u prvního produktu je zaškrtnutá předem
//   necham      true = znamená „nechám na vás“
//   pole        doplňující pole u produktu, ukáže se po zaškrtnutí
//   uVarianty   doplňující pole u každé varianty zvlášť
//
// Vlastnosti pole:
//   popisek, napoveda, typ ("text" nebo "dlouhy")
//   vPodkladech  true = nabídne „Je v podkladech“
//   prevzit      true = další produkt hodnotu převezme (nedávat ke složení ani čárovému kódu)
//   nenaseptavat true = nenabízí hodnoty z jiných produktů
//   zNazvu       true = pole se neukáže, když je objem nebo hmotnost už v názvu varianty
const PRODUKTY = {
  id: "produkty",
  popisek: "Pro které produkty potřebujete etiketu?",
  typ: "produkty",
  povinna: true,
  napoveda: "Vyplňte první produkt. Další od něj převezmou, co bývá stejné, a vy upravíte jen rozdíly.",
  shrnuti: "Produkty",
  pole: {
    co: { popisek: "Co to je?", napoveda: "Obyčejný popis, například jahodová marmeláda." },
    nazev: {
      popisek: "Přesný název na etiketě",
      napoveda: "Přesně jak má být napsaný, například Jahodový džem Extraspeciál.",
    },
  },
  obsah: [
    {
      nazev: "Povinné údaje",
      napoveda: "Zkontrolujte, co platí pro váš produkt. Za úplnost a správnost odpovídáte vy.",
      moznosti: [
        {
          id: "slozeni",
          text: "Složení",
          predem: true,
          pole: { popisek: "Složení včetně alergenů", typ: "dlouhy", vPodkladech: true },
        },
        {
          id: "objem",
          text: "Objem nebo hmotnost",
          predem: true,
          uVarianty: { popisek: "Objem nebo hmotnost", prevzit: true, zNazvu: true },
        },
        { id: "datum", text: "Místo na datum spotřeby", predem: true },
        {
          id: "kod",
          text: "Čárový kód",
          predem: true,
          uVarianty: { popisek: "Číslo čárového kódu", vPodkladech: true, nenaseptavat: true },
        },
        {
          id: "bio",
          text: "Označení bio",
          pole: {
            popisek: "Jaké označení a kód kontrolní organizace?",
            napoveda: "Například biozebra a evropský lístek, CZ-BIO-001.",
            prevzit: true,
          },
        },
        {
          id: "recyklace",
          text: "Symbol recyklace",
          pole: { popisek: "Materiál obalu nebo číslo symbolu", prevzit: true },
        },
      ],
    },
    {
      nazev: "Další prvky",
      napoveda: "Co je v brand manuálu, vypisovat nemusíte.",
      moznosti: [
        { id: "slogan", text: "Slogan", pole: { popisek: "Znění sloganu", vPodkladech: true } },
        { id: "popis", text: "Popis produktu", pole: { popisek: "Text popisu", typ: "dlouhy", vPodkladech: true } },
        { id: "qr", text: "QR kód", pole: { popisek: "Kam má QR kód vést?" } },
        {
          id: "obrazek",
          text: "Ilustrace nebo fotka",
          pole: { popisek: "Co má na obrázku být?", vPodkladech: true },
        },
        { id: "jine", text: "Něco jiného", pole: { popisek: "Co dalšího?", typ: "dlouhy" } },
        { id: "necham", text: "Další prvky nechám na vás", necham: true },
      ],
    },
  ],
  varianta: {
    napoveda: "Každá varianta je jedna etiketa. Může to být jiná velikost, ale i speciální edice.",
    nazev: { popisek: "Název varianty", napoveda: "Například 30 ml nebo Vánoční edice." },
    obal: {
      popisek: "Na čem etiketa bude?",
      napoveda: "Ideálně odkaz na konkrétní obal u dodavatele. Když ho nemáte, obal popište.",
    },
    rozmerVolba: { popisek: "Jak má být etiketa velká?", konkretni: "Mám konkrétní rozměr", navrhnout: "Rozměr navrhněte vy" },
    rozmer: { popisek: "Rozměr", napoveda: "Šířka × výška, například 80 × 50 mm. U jiného než obdélníkového tvaru připište tvar." },
    jinak: { popisek: "Co je na ní jinak než na ostatních variantách?", napoveda: "Když se liší jen velikostí, nechte prázdné." },
  },
};

const ETIKETA = {
  id: "etiketa",
  nazev: "Design etikety",
  popis: "Etikety na lahve, sklenice, krabičky nebo jiné obaly.",
  nadpis: "Dotazník k návrhu etikety",
  predmet: "etiketa",
  casti: [
    KONTAKT,
    {
      id: "spolecne",
      nazev: "Společné pro všechny etikety",
      otazky: [
        {
          id: "vyrobce",
          popisek: "Jaký výrobce má být na etiketách?",
          typ: "dlouhy",
          povinna: true,
          vPodkladech: true,
          napoveda: "Název a adresa přesně tak, jak mají být napsané.",
        },
        {
          id: "znacka",
          popisek: "Máte logo nebo brand manuál?",
          typ: "jedna",
          povinna: true,
          napoveda: "Brand manuál je dokument, který popisuje, jak používat logo, barvy a písma vaší značky.",
          moznosti: ["Mám logo i brand manuál, pošlu je v podkladech", "Mám jen logo, pošlu ho v podkladech", "Nemám ani jedno"],
        },
        {
          id: "rada",
          popisek: "Mají etikety vypadat jako jedna řada?",
          typ: "jedna",
          povinna: true,
          nechamNaVas: true,
          moznosti: [
            {
              text: "Ano, mají být na první pohled příbuzné",
              doplneni: [
                {
                  id: "rada-rozdil",
                  popisek: "Čím se mají lišit?",
                  typ: "text",
                  nechamNaVas: true,
                  napoveda: "Například barvou nebo obrázkem ovoce.",
                },
              ],
            },
            "Ne, každá může být úplně jiná",
            "Potřebuji jen jednu etiketu",
          ],
        },
        {
          id: "web",
          popisek: "Má být na všech etiketách web nebo sociální sítě?",
          typ: "text",
          nezjistovat: true,
          napoveda: "Napište adresu nebo název profilu. Když ne, nechte prázdné.",
        },
        {
          id: "vystup",
          popisek: "Jaký soubor ode mě potřebujete?",
          typ: "jedna",
          povinna: true,
          nechamNaVas: true,
          napoveda: "Přesah je kousek pozadí navíc za okrajem a ořezové značky ukazují, kde etiketu oříznout. Když nevíte, nechte to na mně.",
          moznosti: [
            "PDF pro tisk s přesahem 3 mm a ořezovými značkami",
            {
              text: "Podle požadavků tiskárny",
              doplneni: [
                {
                  id: "vystup-pozadavky",
                  popisek: "Kde požadavky najdu?",
                  typ: "dlouhy",
                  povinna: true,
                  napoveda: "Vložte odkaz, kontakt na tiskárnu, nebo požadavky rovnou opište.",
                },
              ],
            },
          ],
        },
      ],
    },
    { id: "produkty-cast", nazev: "Produkty", otazky: [PRODUKTY] },
    TERMIN,
    ZAVER,
  ],
};

// --- Branding: vyplňuje se společně na schůzce, proto je většina otázek nepovinná ---

const BRANDING = {
  id: "branding",
  nazev: "Branding",
  popis: "Logo a celková podoba značky. Vyplníme ho spolu na schůzce.",
  nadpis: "Dotazník k brandingu",
  predmet: "branding",
  casti: [
    KONTAKT,
    {
      id: "znacka",
      nazev: "O značce",
      otazky: [
        {
          id: "znacka-nazev",
          popisek: "Jak se značka jmenuje?",
          typ: "text",
          povinna: true,
          napoveda: "Přesně tak, jak se má psát, včetně velkých písmen a mezer.",
          shrnuti: "Značka",
        },
        { id: "znacka-cinnost", popisek: "Co děláte a co nabízíte?", typ: "dlouhy" },
        { id: "znacka-pribeh", popisek: "Jak a proč značka vznikla?", typ: "dlouhy" },
        {
          id: "znacka-stav",
          popisek: "Začínáme od nuly?",
          typ: "jedna",
          moznosti: [
            "Ano, značka zatím žádnou podobu nemá",
            {
              text: "Ne, měníme stávající podobu",
              doplneni: [
                { id: "znacka-duvod", popisek: "Proč ji chcete změnit?", typ: "dlouhy" },
                { id: "znacka-zachovat", popisek: "Co má zůstat?", typ: "dlouhy" },
              ],
            },
          ],
        },
        {
          id: "znacka-cil",
          popisek: "Podle čeho za rok poznáte, že se nový branding povedl?",
          typ: "dlouhy",
        },
        {
          id: "znacka-budoucnost",
          popisek: "Kam se má značka za pár let posunout?",
          typ: "dlouhy",
          napoveda: "Například nové produkty, další země nebo pobočky.",
        },
      ],
    },
    {
      id: "zakaznici",
      nazev: "Zákazníci a konkurence",
      otazky: [
        {
          id: "zakaznici-kdo",
          popisek: "Kdo je váš typický zákazník?",
          typ: "dlouhy",
          napoveda: "Představte si konkrétního člověka: kolik mu je, co řeší a proč přijde za vámi.",
        },
        { id: "zakaznici-kde", popisek: "Kde se zákazníci se značkou potkají?", typ: "dlouhy" },
        {
          id: "zakaznici-proc",
          popisek: "Proč si mají vybrat vás, a ne konkurenci?",
          typ: "dlouhy",
        },
        {
          id: "konkurence",
          popisek: "Kdo je vaše konkurence?",
          typ: "seznam",
          sloupce: [{ popisek: "Konkurent" }],
          pridat: "Přidat dalšího konkurenta",
          napoveda: "Název nebo odkaz na web.",
        },
      ],
    },
    {
      id: "osobnost",
      nazev: "Osobnost značky",
      otazky: [
        {
          id: "osobnost-vlastnosti",
          popisek: "Jak má značka působit?",
          typ: "vice",
          nechamNaVas: true,
          nejvyse: 3,
          napoveda: "Vyberte nejvýše tři vlastnosti, které jsou nejdůležitější.",
          moznosti: [
            "Přátelsky",
            "Odborně",
            "Luxusně",
            "Hravě",
            "Přírodně",
            "Tradičně",
            "Moderně",
            "Odvážně",
            "Klidně",
            "Řemeslně",
            {
              text: "Jinak",
              doplneni: [{ id: "osobnost-jinak", popisek: "Jak?", typ: "text", povinna: true }],
            },
          ],
        },
        { id: "osobnost-ne", popisek: "Jak naopak působit nesmí?", typ: "text" },
        {
          id: "osobnost-hodnoty",
          popisek: "Na čem značce záleží nejvíc?",
          typ: "dlouhy",
          napoveda: "Čeho byste se nevzdali, ani kdyby to stálo peníze?",
        },
        {
          id: "osobnost-osloveni",
          popisek: "Jak značka mluví se zákazníky?",
          typ: "jedna",
          nechamNaVas: true,
          moznosti: ["Tyká", "Vyká"],
        },
        {
          id: "osobnost-slogan",
          popisek: "Má značka slogan?",
          typ: "jedna",
          moznosti: [
            { text: "Ano", doplneni: [{ id: "osobnost-slogan-text", popisek: "Znění sloganu", typ: "text" }] },
            "Ne a nepotřebuje ho",
            "Ne, ale chceme ho",
          ],
        },
      ],
    },
    {
      id: "vzhled",
      nazev: "Vzhled",
      otazky: [
        {
          id: "vzhled-libi",
          popisek: "Které značky se vám líbí a proč?",
          typ: "seznam",
          sloupce: [{ popisek: "Značka, která se líbí" }],
          pridat: "Přidat další značku",
          napoveda: "Nemusí být z vašeho oboru. Název nebo odkaz a co se vám na ní líbí.",
        },
        { id: "vzhled-nelibi", popisek: "Co se vám nelíbí a čemu se vyhnout?", typ: "dlouhy" },
        {
          id: "vzhled-barvy",
          popisek: "Jaké barvy ke značce patří a jaké ne?",
          typ: "dlouhy",
          nechamNaVas: true,
        },
        {
          id: "vzhled-pismo",
          popisek: "Jaké písmo by značce sedělo?",
          typ: "vice",
          nechamNaVas: true,
          moznosti: ["Klasické, knižní", "Jednoduché, moderní", "Psané rukou", "Výrazné, neobvyklé"],
        },
        {
          id: "vzhled-logo",
          popisek: "Jakou podobu má mít logo?",
          typ: "jedna",
          nechamNaVas: true,
          moznosti: ["Jen název", "Název a symbol", "Iniciály"],
        },
        { id: "vzhled-symboly", popisek: "Jsou motivy, které v logu musí být, nebo naopak nesmí?", typ: "text" },
      ],
    },
    {
      id: "vystupy",
      nazev: "Co má vzniknout",
      otazky: [
        {
          id: "vystupy-seznam",
          popisek: "Co všechno potřebujete?",
          typ: "vice",
          povinna: true,
          nechamNaVas: true,
          moznosti: [
            "Logo",
            "Barvy a písma",
            "Brand manuál",
            "Vizitky",
            "Hlavičkový papír a šablony dokumentů",
            "Grafika pro sociální sítě",
            "Návrh webu",
            "Etikety a obaly",
            "Cedule nebo polep",
            "Oblečení a dárkové předměty",
            {
              text: "Něco jiného",
              doplneni: [
                {
                  id: "vystupy-jine",
                  popisek: "Co dalšího?",
                  typ: "seznam",
                  povinna: true,
                  sloupce: [{ popisek: "Další výstup" }],
                  pridat: "Přidat další",
                },
              ],
            },
          ],
        },
        {
          id: "vystupy-priorita",
          popisek: "Co potřebujete jako první?",
          typ: "text",
        },
      ],
    },
    TERMIN,
    ZAVER,
  ],
};

// Pořadí tady určuje pořadí na úvodní obrazovce.
const DOTAZNIKY = [ETIKETA, BRANDING];
