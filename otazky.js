// Obsah dotazníků. Texty a otázky se mění tady, logika je v app.js.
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
//   povinna     true = bez odpovědi nejde pokračovat
//   nechamNaVas true = nabídne „Nechám na vás“
//   napoveda    vysvětlení pod otázkou (nemusí být)
//   chyba       vlastní hláška, když povinná odpověď chybí (nemusí být)
//   doplnovani  co má prohlížeč nabídnout k automatickému vyplnění (nemusí být)
//   moznosti    seznam možností pro typy "jedna" a "vice"
//   nejvyse     kolik možností jde vybrat (jen typ "vice", nemusí být)
//   polozka     název jednoho řádku (jen typ "seznam")
//   pridat      text tlačítka + (jen typ "seznam")
//   email       true = kontroluje, že jde o e-mail (typy "text" a "seznam")
//   vzor        { tvar, chyba } = kontrola tvaru odpovědi (jen typ "text")
//
// Možnost je buď jen text, nebo { text, doplneni, pripomenout }:
//   doplneni    otázky, které se ukážou po zvolení této možnosti
//   pripomenout true = po odeslání připomene poslání podkladů e-mailem
//
// Jak se otázka objeví v briefu (nemusí být):
//   shrnuti     název řádku ve shrnutí na začátku briefu
//   role        "zakaznik", "email" nebo "termin" = použije se v předmětu a u odesílatele
//   podklady    true = patří do oddílu Podklady
//   rozcestnik  true = otázka jen odkrývá další, v briefu stačí odpověď na ně
//   nezjistovat true = když odpověď chybí, nevadí

// --- Části společné pro všechny dotazníky ---

const KONTAKT = {
  id: "kontakt",
  nazev: "Kontakt a fakturace",
  otazky: [
    {
      id: "fakturace",
      popisek: "Na koho vystavím fakturu?",
      typ: "jedna",
      povinna: true,
      rozcestnik: true,
      moznosti: [
        {
          text: "Firma, podnikatel nebo instituce v Česku",
          doplneni: [
            {
              id: "firma-nazev",
              popisek: "Název firmy nebo jméno",
              napoveda: "Jak má být na faktuře. U firmy nebo instituce celý název, například Pekárna Vzor s.r.o. U podnikatele jméno a příjmení.",
              typ: "text",
              povinna: true,
              doplnovani: "organization",
              shrnuti: "Zákazník",
              role: "zakaznik",
            },
            {
              id: "firma-ico",
              popisek: "IČO",
              typ: "text",
              povinna: true,
              napoveda: "Sídlo a DIČ si podle něj dohledám v registru.",
              vzor: { tvar: /^\d{8}$/, chyba: "IČO má mít 8 číslic. Zkontrolujte ho prosím." },
              shrnuti: "IČO",
            },
          ],
        },
        {
          text: "Firma nebo instituce v zahraničí",
          doplneni: [
            {
              id: "zahranicni-nazev",
              popisek: "Název firmy nebo jméno",
              napoveda: "Jak má být na faktuře. U firmy nebo instituce celý název, u podnikatele jméno a příjmení.",
              typ: "text",
              povinna: true,
              doplnovani: "organization",
              shrnuti: "Zákazník",
              role: "zakaznik",
            },
            {
              id: "zahranicni-cislo",
              popisek: "Registrační číslo a DIČ",
              typ: "text",
              povinna: true,
              napoveda: "Na Slovensku je to IČO a IČ DPH. Když DIČ nemáte, stačí registrační číslo.",
              shrnuti: "Registrační číslo a DIČ",
            },
            {
              id: "zahranicni-adresa",
              popisek: "Adresa sídla",
              typ: "dlouhy",
              povinna: true,
              doplnovani: "street-address",
              shrnuti: "Adresa",
            },
          ],
        },
        {
          text: "Soukromá osoba",
          doplneni: [
            {
              id: "osoba-jmeno",
              popisek: "Jméno a příjmení",
              typ: "text",
              povinna: true,
              doplnovani: "name",
              shrnuti: "Zákazník",
              role: "zakaznik",
            },
            {
              id: "osoba-adresa",
              popisek: "Adresa",
              typ: "dlouhy",
              povinna: true,
              doplnovani: "street-address",
              shrnuti: "Adresa",
            },
          ],
        },
      ],
    },
    {
      id: "email-navrhy",
      popisek: "Na jaký e-mail mám posílat návrhy?",
      typ: "seznam",
      povinna: true,
      email: true,
      polozka: "E-mail pro návrhy",
      pridat: "Přidat další e-mail",
      doplnovani: "email",
      chyba: "Napište prosím aspoň jeden e-mail.",
      shrnuti: "E-mail pro návrhy",
      role: "email",
    },
    {
      id: "email-faktura",
      popisek: "Kam mám poslat fakturu?",
      typ: "jedna",
      povinna: true,
      rozcestnik: true,
      moznosti: [
        "Na stejný e-mail jako návrhy",
        {
          text: "Na jiný e-mail",
          doplneni: [
            {
              id: "email-faktura-jiny",
              popisek: "E-mail pro fakturu",
              typ: "seznam",
              povinna: true,
              email: true,
              polozka: "E-mail pro fakturu",
              pridat: "Přidat další e-mail",
              chyba: "Napište prosím aspoň jeden e-mail.",
            },
          ],
        },
      ],
    },
  ],
};

const PODKLADY = {
  id: "podklady",
  popisek: "Jak mi předáte podklady?",
  typ: "jedna",
  povinna: true,
  podklady: true,
  rozcestnik: true,
  napoveda: "Tedy logo, brand manuál, fotky, písma nebo texty. Ideálně je nahrajte na Disk Google nebo podobné úložiště a pošlete mi odkaz.",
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

// --- Etikety ---

const ETIKETA = {
  id: "etiketa",
  nazev: "Design etikety",
  popis: "Etiketa na lahev, sklenici, krabičku nebo jiný obal.",
  nadpis: "Dotazník k návrhu etikety",
  predmet: "etiketa",
  casti: [
    KONTAKT,
    {
      id: "technicke",
      nazev: "Technické specifikace",
      otazky: [
        {
          id: "produkty",
          popisek: "Pro jaký produkt etiketa bude?",
          typ: "seznam",
          povinna: true,
          polozka: "Produkt",
          pridat: "Přidat další produkt nebo variantu",
          napoveda: "Například jahodová marmeláda. Když má mít každá příchuť vlastní etiketu, přidejte každou zvlášť.",
          shrnuti: "Produkt",
        },
        {
          id: "obal",
          popisek: "Na čem etiketa bude?",
          typ: "dlouhy",
          povinna: true,
          napoveda: "Ideálně vložte odkaz na konkrétní obal u dodavatele, kde najdu jeho rozměry. Když odkaz nemáte, obal popište, například sklenice 212 ml.",
        },
        {
          id: "velikost",
          popisek: "Jak má být etiketa velká?",
          typ: "jedna",
          povinna: true,
          nechamNaVas: true,
          moznosti: [
            {
              text: "Velikost je pevně daná",
              doplneni: [
                {
                  id: "velikost-rozmery",
                  popisek: "Rozměry",
                  typ: "seznam",
                  povinna: true,
                  polozka: "Rozměr",
                  pridat: "Přidat další velikost",
                  napoveda: "Šířka × výška, například 80 × 50 mm. Když etiketa není obdélníková, připište tvar.",
                },
              ],
            },
            {
              text: "Velikost se od něčeho odvíjí",
              doplneni: [
                {
                  id: "velikost-podle",
                  popisek: "Podle čeho se velikost určí?",
                  typ: "dlouhy",
                  povinna: true,
                  napoveda: "Například podle rovné plochy na lahvi nebo podle etikety, kterou už používáte.",
                },
              ],
            },
          ],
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
    {
      id: "obsah",
      nazev: "Obsah etikety",
      otazky: [
        {
          id: "povinne",
          popisek: "Co na etiketě musí být povinně?",
          typ: "vice",
          povinna: true,
          napoveda: "Povinné údaje se liší podle produktu. Za jejich úplnost a správnost odpovídáte vy. Texty, které mi pošlete v podkladech, sem psát nemusíte.",
          moznosti: [
            {
              text: "Složení",
              doplneni: [{ id: "povinne-slozeni", popisek: "Složení včetně alergenů", typ: "dlouhy" }],
            },
            {
              text: "Výrobce",
              doplneni: [{ id: "povinne-vyrobce", popisek: "Název a adresa výrobce", typ: "dlouhy" }],
            },
            {
              text: "Objem nebo hmotnost",
              doplneni: [{ id: "povinne-objem", popisek: "Jaký objem nebo hmotnost?", typ: "text" }],
            },
            "Místo na datum spotřeby",
            {
              text: "Označení bio",
              doplneni: [
                {
                  id: "povinne-bio",
                  popisek: "Jaké označení a kód kontrolní organizace?",
                  typ: "text",
                  napoveda: "Například biozebra a evropský lístek, CZ-BIO-001.",
                },
              ],
            },
            {
              text: "Čárový kód",
              doplneni: [{ id: "povinne-kod", popisek: "Číslo čárového kódu", typ: "text" }],
            },
            {
              text: "Symbol recyklace",
              doplneni: [
                { id: "povinne-recyklace", popisek: "Materiál obalu nebo číslo symbolu", typ: "text" },
              ],
            },
            {
              text: "Něco jiného",
              doplneni: [
                {
                  id: "povinne-jine",
                  popisek: "Další povinné údaje",
                  typ: "seznam",
                  povinna: true,
                  polozka: "Povinný údaj",
                  pridat: "Přidat další údaj",
                },
              ],
            },
          ],
        },
        {
          id: "prvky",
          popisek: "Co dalšího na etiketě chcete?",
          typ: "vice",
          nechamNaVas: true,
          napoveda: "Co je v brand manuálu, vypisovat nemusíte.",
          moznosti: [
            "Logo",
            { text: "Slogan", doplneni: [{ id: "prvky-slogan", popisek: "Znění sloganu", typ: "text" }] },
            {
              text: "Popis produktu",
              doplneni: [{ id: "prvky-popis", popisek: "Text popisu", typ: "dlouhy" }],
            },
            {
              text: "Web nebo sociální sítě",
              doplneni: [{ id: "prvky-web", popisek: "Adresa webu nebo název profilu", typ: "text" }],
            },
            { text: "QR kód", doplneni: [{ id: "prvky-qr", popisek: "Kam má QR kód vést?", typ: "text" }] },
            {
              text: "Ilustrace nebo fotka",
              doplneni: [{ id: "prvky-obrazek", popisek: "Co má na obrázku být?", typ: "text" }],
            },
            {
              text: "Něco jiného",
              doplneni: [
                {
                  id: "prvky-jine",
                  popisek: "Další prvky",
                  typ: "seznam",
                  povinna: true,
                  polozka: "Prvek",
                  pridat: "Přidat další prvek",
                },
              ],
            },
          ],
        },
        PODKLADY,
      ],
    },
    TERMIN,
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
          polozka: "Konkurent",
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
          polozka: "Značka, která se líbí",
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
                  polozka: "Další výstup",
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
        {
          id: "vystupy-schvaluje",
          popisek: "Kdo bude návrhy schvalovat?",
          typ: "text",
          napoveda: "Uveďte všechny, kdo mají poslední slovo.",
        },
        PODKLADY,
      ],
    },
    TERMIN,
  ],
};

// Pořadí tady určuje pořadí na úvodní obrazovce.
const DOTAZNIKY = [ETIKETA, BRANDING];
