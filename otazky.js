// Obsah dotazníků. Texty a otázky se mění tady, logika je v app.js a produkty.js.
// Nový typ projektu přidáte jako další položku do seznamu DOTAZNIKY úplně dole.
//
// Vlastnosti otázky:
//   id          jedinečný název bez mezer a diakritiky (jedinečný v rámci dotazníku)
//   popisek     text otázky
//   typ         "text"     krátká odpověď
//               "dlouhy"   delší odpověď na víc řádků
//               "datum"    konkrétní den, nejdřív dnešní
//               "seznam"   víc krátkých odpovědí, další řádek se přidá tlačítkem +
//               "jedna"    výběr jedné možnosti
//               "vice"     výběr více možností
//               "kalendar" plán termínů (kalendar.js)
//               "produkty" karty produktů s variantami (produkty.js)
//   povinna     true = bez odpovědi nejde pokračovat
//   nechamNaVas true = nabídne „Nechám na vás“
//   vPodkladech true = nabídne „Je v podkladech“ (typy "text" a "dlouhy")
//   napoveda    vysvětlení pod otázkou (nemusí být)
//   pomoc       co přesně udělat, ukáže se po najetí nebo kliknutí na otazník u otázky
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
      pomoc:
        "Napište jméno a e-mail člověka, který má u návrhu poslední slovo. Když rozhoduje víc lidí, přidejte každého tlačítkem Přidat dalšího člověka.",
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
      pomoc:
        "Když znáte datum, zvolte kalendář a klikněte na den, kdy má být hotovo. Když to potřebujete dřív než za 4 týdny, zvolte, že to spěchá. Když na datu nezáleží, nechte to na mně.",
      moznosti: [
        {
          text: "Vyberu datum v kalendáři",
          doplneni: [
            {
              id: "termin-kalendar",
              popisek: "Plán termínů",
              pomoc:
                "Nejdřív klikněte na den, kdy má být hotovo. Tři kola připomínek se doplní sama. Když chcete některý termín změnit, klikněte na něj v seznamu a pod ním vyberte jiný den.",
              typ: "kalendar",
              povinna: true,
              chyba: "Vyberte prosím v kalendáři den, kdy má být hotovo.",
              shrnuti: "Termín",
              role: "termin",
            },
            {
              id: "termin-posun",
              popisek: "Dá se konečný termín posunout?",
              pomoc: "Zvolte Ano, když se nic nestane, pokud to bude o pár dní později. Zvolte Ne, když na datu něco závisí, třeba veletrh.",
              typ: "jedna",
              povinna: true,
              moznosti: [
                {
                  text: "Ano",
                  doplneni: [
                    {
                      id: "termin-posun-kolik",
                      popisek: "Nejpozději do kterého dne?",
                      typ: "datum",
                      nezjistovat: true,
                      pomoc: "Vyberte poslední den, kdy vám hotový návrh ještě pomůže. Když ho neznáte, nechte pole prázdné.",
                    },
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
                      pomoc: "Napište, co se v ten den děje a proč to nejde posunout.",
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
              popisek: "Do kterého dne to potřebujete?",
              typ: "datum",
              povinna: true,
              napoveda: "Vyberte konkrétní datum. Ozvu se vám, jestli se to dá stihnout. Bude to nejspíš znamenat méně kol připomínek.",
              pomoc: "Klikněte do pole a vyberte den, kdy nejpozději potřebujete mít hotové soubory v ruce.",
              chyba: "Vyberte prosím konkrétní den.",
              shrnuti: "Termín (spěchá)",
              role: "termin",
            },
            {
              id: "termin-spech-duvod",
              popisek: "Proč to spěchá?",
              typ: "text",
              napoveda: "Například veletrh, začátek prodeje nebo objednaný tisk.",
              pomoc: "Stačí pár slov. Podle důvodu poznám, co musí být hotové hned a co počká.",
            },
          ],
        },
        "Nechám na vás",
      ],
    },
  ],
};

// seznam = podklady, o které klienta žádáte. Každý typ projektu má vlastní.
const zaver = (seznam) => ({
  id: "zaver",
  nazev: "Podklady a poznámky",
  otazky: [
    {
      id: "podklady-seznam",
      popisek: "Které podklady mi můžete poslat?",
      typ: "vice",
      podklady: true,
      napoveda: "Zaškrtněte, co máte. Co nemáte, nechte prázdné, vyřešíme to spolu.",
      pomoc:
        "Tohle je seznam věcí, které mi při návrhu pomůžou. Zaškrtněte ty, které máte, a pak je pošlete způsobem, který vyberete v další otázce. Nic kvůli tomu nemusíte vyrábět.",
      moznosti: [
        ...seznam,
        {
          text: "Něco dalšího",
          doplneni: [
            {
              id: "podklady-dalsi",
              popisek: "Co dalšího pošlete?",
              typ: "text",
              povinna: true,
              podklady: true,
              pomoc: "Vypište, co dalšího pošlete, například písma nebo starší návrhy.",
            },
          ],
        },
      ],
    },
    {
      id: "podklady",
      popisek: "Jak mi předáte podklady?",
      typ: "jedna",
      povinna: true,
      podklady: true,
      rozcestnik: true,
      napoveda:
        "Ideálně je nahrajte na Disk Google nebo podobné úložiště a pošlete mi odkaz.",
      pomoc:
        "Nejjednodušší je dát všechny soubory do jedné složky na Disku Google, OneDrivu nebo v Úschovně a vložit sem odkaz. Když to nejde, pošlete je jako přílohu e-mailu.",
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
              pomoc:
                "Na Disku Google klikněte pravým tlačítkem na složku, zvolte Sdílet a nastavte přístup pro všechny, kdo mají odkaz. Pak odkaz zkopírujte a vložte sem.",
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
      pomoc: "Napište sem všechno, co se jinam nevešlo. Když vás nic nenapadá, nechte pole prázdné.",
    },
  ],
});

// --- Etikety ---

// Karta produktu. Co se na etiketě objeví, se zaškrtává, možnosti mají tyto vlastnosti:
//   id, text    název možnosti
//   predem      true = u prvního produktu je zaškrtnutá předem
//   necham      true = znamená „nechám na vás“
//   pole        doplňující pole u produktu, ukáže se po zaškrtnutí
//   uVarianty   doplňující pole u každé varianty zvlášť
//
// Skupina možností má navíc „vlastni“: klient tlačítkem + dopíše, co v seznamu není.
//
// Vlastnosti pole:
//   popisek, napoveda, pomoc, typ ("text" nebo "dlouhy")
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
  pomoc:
    "Každý výrobek má vlastní kartu, například jahodový džem a bezový sirup jsou dva produkty. Různé velikosti téhož výrobku sem nepište, ty přidáte uvnitř karty jako varianty.",
  shrnuti: "Produkty",
  pole: {
    co: {
      popisek: "Co to je?",
      napoveda: "Obyčejně, jak byste to řekli kamarádovi, například jahodová marmeláda.",
      pomoc: "Napište pár slov, ať vím, o jaký výrobek jde. Tenhle text se na etiketě neobjeví.",
    },
    nazev: {
      popisek: "Přesný název na etiketě",
      napoveda: "Přesně jak má být napsaný, například Jahodový džem Extraspeciál.",
      pomoc: "Tenhle text dám na etiketu tak, jak ho napíšete, včetně velkých písmen. Velikost nebo edici sem nepište, ta patří k variantě.",
    },
  },
  obsah: [
    {
      id: "udaje",
      nazev: "Povinné a běžné údaje",
      napoveda: "Zkontrolujte, co platí pro váš produkt. Za úplnost a správnost odpovídáte vy.",
      pomoc:
        "Zaškrtněte vše, co musí na etiketě být. U balených potravin jsou obvykle povinné: název, složení se zvýrazněnými alergeny, množství, datum, šarže, výživové údaje, výrobce nebo prodejce s adresou a podle druhu i skladování, země původu, návod nebo obsah alkoholu. Malí výrobci mívají u výživových údajů výjimku. Když si nejste jistí, ověřte to u Státní zemědělské a potravinářské inspekce. Co v seznamu chybí, přidejte tlačítkem pod ním.",
      moznosti: [
        {
          id: "slozeni",
          text: "Složení",
          predem: true,
          pole: {
            popisek: "Složení včetně alergenů",
            typ: "dlouhy",
            vPodkladech: true,
            pomoc: "Vypište složky od té, které je v produktu nejvíc. Alergeny napište VELKÝMI písmeny, ať je na etiketě zvýrazním.",
          },
        },
        {
          id: "objem",
          text: "Objem nebo hmotnost",
          predem: true,
          uVarianty: {
            popisek: "Objem nebo hmotnost",
            prevzit: true,
            zNazvu: true,
            pomoc: "Napište množství uvnitř obalu i s jednotkou, například 250 g.",
          },
        },
        { id: "datum", text: "Místo na datum spotřeby", predem: true },
        { id: "sarze", text: "Místo na číslo šarže" },
        {
          id: "vyziva",
          text: "Výživové údaje",
          pole: {
            popisek: "Výživové údaje na 100 g nebo 100 ml",
            typ: "dlouhy",
            vPodkladech: true,
            pomoc: "Opište hodnoty v tomto pořadí: energie (kJ a kcal), tuky, z toho nasycené, sacharidy, z toho cukry, bílkoviny, sůl.",
          },
        },
        {
          id: "skladovani",
          text: "Skladování nebo návod k použití",
          pole: {
            popisek: "Jak produkt skladovat nebo použít?",
            napoveda: "Například Po otevření uchovávejte v chladu.",
            prevzit: true,
            pomoc: "Napište přesný text, který má na etiketě být.",
          },
        },
        {
          id: "puvod",
          text: "Země původu",
          pole: { popisek: "Která země?", prevzit: true, pomoc: "Napište zemi tak, jak má na etiketě být, například Vyrobeno v Česku." },
        },
        {
          id: "alkohol",
          text: "Obsah alkoholu",
          pole: { popisek: "Kolik procent?", napoveda: "Například 12 % obj.", pomoc: "Uvádí se u nápojů, které mají víc než 1,2 % alkoholu." },
        },
        {
          id: "kod",
          text: "Čárový kód",
          predem: true,
          uVarianty: {
            popisek: "Číslo čárového kódu",
            vPodkladech: true,
            nenaseptavat: true,
            pomoc: "Opište číslice pod čárovým kódem. Každá varianta má vlastní kód. Když ho máte jako soubor, zaškrtněte Je v podkladech.",
          },
        },
        {
          id: "bio",
          text: "Označení bio",
          pole: {
            popisek: "Jaké označení a kód kontrolní organizace?",
            napoveda: "Například biozebra a evropský lístek, CZ-BIO-001.",
            prevzit: true,
            pomoc: "Kód organizace najdete na svém bio certifikátu.",
          },
        },
        {
          id: "recyklace",
          text: "Symbol recyklace",
          pole: {
            popisek: "Materiál obalu nebo číslo symbolu",
            prevzit: true,
            pomoc: "Stačí materiál, například sklo nebo plast. Správný symbol k němu doplním.",
          },
        },
      ],
      vlastni: {
        popisek: "Další údaj",
        pridat: "Přidat další údaj",
        chybi: "další údaj",
      },
    },
    {
      id: "prvky",
      nazev: "Další prvky",
      napoveda: "Vyberte jen to, bez čeho se etiketa neobejde.",
      pomoc:
        "Čím méně prvků, tím lépe etiketa funguje. Když na něčem trváte, třeba na sloganu, QR kódu nebo obrázku, přidejte to tlačítkem a napište rovnou i znění. Jinak nechte další prvky na mně.",
      moznosti: [
        { id: "logo", text: "Logo", predem: true },
        { id: "necham", text: "Další prvky nechám na vás", necham: true },
      ],
      vlastni: {
        popisek: "Vlastní prvek",
        pridat: "Přidat vlastní prvek",
        chybi: "vlastní prvek",
      },
    },
  ],
  varianta: {
    nadpis: "Varianty produktu",
    napoveda:
      "Každá velikost nebo edice má vlastní etiketu, proto má i vlastní variantu. Máte jen jednu? Vyplňte Variantu 1 a hotovo.",
    pomoc:
      "Příklad: džem prodáváte ve sklenici 30 ml a 50 ml. Vyplňte Variantu 1 pro 30 ml, klikněte na Přidat variantu a vyplňte Variantu 2 pro 50 ml. Do jedné varianty nepište víc velikostí.",
    nazev: {
      popisek: "Název varianty",
      napoveda: "Jen jedna velikost nebo edice, například 30 ml.",
      pomoc: "Napište, čím se tahle varianta liší od ostatních, například 30 ml nebo Vánoční edice. Další velikost přidejte jako další variantu.",
    },
    obal: {
      popisek: "Na čem etiketa bude?",
      napoveda: "Ideálně odkaz na konkrétní obal u dodavatele. Když ho nemáte, obal popište.",
      pomoc: "Otevřete stránku, kde obal kupujete, zkopírujte její adresu a vložte ji sem. Nebo obal popište: tvar, materiál a velikost.",
    },
    rozmerVolba: {
      popisek: "Jak má být etiketa velká?",
      konkretni: "Mám konkrétní rozměr",
      predstava: "Mám představu, ale chci poradit",
      navrhnout: "Rozměr navrhněte vy",
      pomoc:
        "Když má etiketa přesně danou velikost, zvolte první možnost. Když jen tušíte, jak by měla vypadat, zvolte druhou a popište to. Jinak rozměr navrhnu podle obalu.",
    },
    rozmer: {
      popisek: "Rozměr",
      napoveda: "Šířka × výška, například 80 × 50 mm. U jiného než obdélníkového tvaru připište tvar.",
      pomoc: "Změřte stávající etiketu nebo místo na obalu pravítkem. Uveďte nejdřív šířku, pak výšku.",
    },
    predstava: {
      popisek: "Jaká je vaše představa?",
      napoveda: "Například úzký pruh kolem celé sklenice, asi 4 cm vysoký.",
      pomoc: "Popište vlastními slovy přibližnou velikost, tvar nebo místo na obalu. Přesná čísla nejsou potřeba.",
    },
    jinak: {
      popisek: "Co je na ní jinak než na ostatních variantách?",
      napoveda: "Když se liší jen velikostí, nechte prázdné.",
      pomoc: "Napište, co se má proti ostatním variantám změnit, například jiný obrázek nebo text navíc.",
    },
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
          popisek: "Kdo má být na etiketách uvedený jako výrobce nebo prodejce?",
          typ: "dlouhy",
          povinna: true,
          vPodkladech: true,
          napoveda: "Jméno nebo název firmy a adresa. U firmy celý název i s s.r.o. nebo a.s. a sídlo.",
          pomoc:
            "U potravin zákon vyžaduje jméno nebo název a adresu toho, pod čím jménem se produkt prodává, i když ho vyrábí někdo jiný. Firma: celý název a sídlo podle obchodního rejstříku, například Vzorová farma s.r.o., Dlouhá 1, 602 00 Brno. Živnostník: jméno, příjmení a adresa. IČO, telefon ani e-mail mezi povinnými údaji nejsou, ale můžete je připsat.",
        },
        {
          id: "web",
          popisek: "Má být na všech etiketách web nebo sociální sítě?",
          typ: "jedna",
          povinna: true,
          rozcestnik: true,
          pomoc: "Zvolte Ano, když chcete na etiketě adresu webu nebo profil. Pak vypište, které to mají být, a ke každému vložte odkaz.",
          moznosti: [
            {
              text: "Ano",
              doplneni: [
                {
                  id: "web-odkazy",
                  popisek: "Které weby a sítě to mají být?",
                  typ: "seznam",
                  povinna: true,
                  sloupce: [{ popisek: "Web nebo síť" }, { popisek: "Odkaz" }],
                  pridat: "Přidat další",
                  napoveda: "Například Instagram a k němu odkaz na váš profil.",
                  pomoc: "Otevřete svůj web nebo profil, zkopírujte adresu z horního řádku prohlížeče a vložte ji do pole Odkaz.",
                },
              ],
            },
            "Ne",
          ],
        },
        {
          id: "vystup",
          popisek: "Jaký soubor ode mě potřebujete?",
          typ: "jedna",
          povinna: true,
          nechamNaVas: true,
          napoveda: "Když nevíte, nechte to na mně.",
          pomoc:
            "Zeptejte se toho, kdo bude etikety nebo obaly vyrábět, jaký soubor potřebuje. Přesah je kousek pozadí navíc za okrajem a ořezové značky ukazují, kde etiketu oříznout.",
          moznosti: [
            "PDF pro tisk s přesahem 3 mm a ořezovými značkami",
            {
              text: "Podle požadavků tiskárny nebo výrobce obalu",
              doplneni: [
                {
                  id: "vystup-pozadavky",
                  popisek: "Kde požadavky najdu?",
                  typ: "dlouhy",
                  povinna: true,
                  napoveda: "Vložte odkaz nebo kontakt, případně požadavky rovnou opište.",
                  pomoc:
                    "Tiskárna nebo výrobce obalu mívá požadavky na webu nebo je pošle e-mailem. Například u potištěných sáčků (doypacků) výrobce dodává šablonu, do které se grafika umístí. Šablonu pak přidejte k podkladům.",
                },
              ],
            },
          ],
        },
      ],
    },
    { id: "produkty-cast", nazev: "Produkty", otazky: [PRODUKTY] },
    TERMIN,
    zaver([
      "Logo (ideálně PDF, SVG nebo AI)",
      "Brand manuál (pravidla pro logo, barvy a písma)",
      "Moodboard (obrázky, které ukazují, co se vám líbí)",
      "Fotky nebo ilustrace",
      "Texty na etikety",
      "Čárové kódy",
      "Šablona obalu od tiskárny nebo výrobce",
      "Stávající etikety",
    ]),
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
          pomoc: "Napište název přesně tak, jak ho chcete vidět v logu.",
          popisek: "Jak se značka jmenuje?",
          typ: "text",
          povinna: true,
          napoveda: "Přesně tak, jak se má psát, včetně velkých písmen a mezer.",
          shrnuti: "Značka",
        },
        { id: "znacka-cinnost", pomoc: "Popište to jednou až třemi větami, jako byste to vysvětlovali někomu, kdo vás nezná.", popisek: "Co děláte a co nabízíte?", typ: "dlouhy" },
        { id: "znacka-pribeh", pomoc: "Napište, kdo značku založil, kdy a co ho k tomu vedlo. Stačí body.", popisek: "Jak a proč značka vznikla?", typ: "dlouhy" },
        {
          id: "znacka-stav",
          pomoc: "Zvolte Ne, když už máte logo nebo zavedený vzhled, který se má změnit.",
          popisek: "Začínáme od nuly?",
          typ: "jedna",
          moznosti: [
            "Ano, značka zatím žádnou podobu nemá",
            {
              text: "Ne, měníme stávající podobu",
              doplneni: [
                { id: "znacka-duvod", pomoc: "Napište, co na současné podobě nefunguje nebo vám vadí.", popisek: "Proč ji chcete změnit?", typ: "dlouhy" },
                { id: "znacka-zachovat", pomoc: "Vyjmenujte, co zákazníci znají a nemá se měnit, například barvu nebo symbol.", popisek: "Co má zůstat?", typ: "dlouhy" },
              ],
            },
          ],
        },
        {
          id: "znacka-cil",
          pomoc: "Napište jednu věc, která se má změnit, například víc objednávek přes web nebo vyšší ceny.",
          popisek: "Podle čeho za rok poznáte, že se nový branding povedl?",
          typ: "dlouhy",
        },
        {
          id: "znacka-budoucnost",
          pomoc: "Podle toho navrhnu značku tak, aby s těmito plány počítala.",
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
          pomoc: "Vyberte jednoho skutečného nebo typického zákazníka a popište ho.",
          popisek: "Kdo je váš typický zákazník?",
          typ: "dlouhy",
          napoveda: "Představte si konkrétního člověka: kolik mu je, co řeší a proč přijde za vámi.",
        },
        { id: "zakaznici-kde", pomoc: "Vyjmenujte místa, například obchod, trhy, Instagram, web nebo auto s polepem.", popisek: "Kde se zákazníci se značkou potkají?", typ: "dlouhy" },
        {
          id: "zakaznici-proc",
          pomoc: "Napište, co děláte jinak nebo lépe než ostatní.",
          popisek: "Proč si mají vybrat vás, a ne konkurenci?",
          typ: "dlouhy",
        },
        {
          id: "konkurence",
          pomoc: "Napište každého konkurenta na vlastní řádek. Další řádek přidáte tlačítkem pod polem.",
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
          pomoc: "Představte si značku jako člověka. Zaškrtněte nejvýše tři slova, která by ho nejlépe popsala.",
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
              doplneni: [{ id: "osobnost-jinak", pomoc: "Napište vlastní slovo nebo krátké spojení.", popisek: "Jak?", typ: "text", povinna: true }],
            },
          ],
        },
        { id: "osobnost-ne", pomoc: "Napište, jak by vás značka mrzela, například lacině nebo moc vážně.", popisek: "Jak naopak působit nesmí?", typ: "text" },
        {
          id: "osobnost-hodnoty",
          pomoc: "Napište jednu až tři věci, ve kterých neděláte kompromisy.",
          popisek: "Na čem značce záleží nejvíc?",
          typ: "dlouhy",
          napoveda: "Čeho byste se nevzdali, ani kdyby to stálo peníze?",
        },
        {
          id: "osobnost-osloveni",
          pomoc: "Vyberte, jak značka zákazníky oslovuje na webu, sítích a obalech.",
          popisek: "Jak značka mluví se zákazníky?",
          typ: "jedna",
          nechamNaVas: true,
          moznosti: ["Tyká", "Vyká"],
        },
        {
          id: "osobnost-slogan",
          pomoc: "Slogan je krátká věta, která se objevuje u loga.",
          popisek: "Má značka slogan?",
          typ: "jedna",
          moznosti: [
            { text: "Ano", doplneni: [{ id: "osobnost-slogan-text", pomoc: "Opište slogan přesně, včetně teček a velkých písmen.", popisek: "Znění sloganu", typ: "text" }] },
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
          pomoc: "Každou značku napište na vlastní řádek a připište, co se vám na ní líbí.",
          popisek: "Které značky se vám líbí a proč?",
          typ: "seznam",
          sloupce: [{ popisek: "Značka, která se líbí" }],
          pridat: "Přidat další značku",
          napoveda: "Nemusí být z vašeho oboru. Název nebo odkaz a co se vám na ní líbí.",
        },
        { id: "vzhled-nelibi", pomoc: "Napište barvy, styly nebo konkrétní značky, kterým se mám vyhnout.", popisek: "Co se vám nelíbí a čemu se vyhnout?", typ: "dlouhy" },
        {
          id: "vzhled-barvy",
          pomoc: "Napište názvy barev nebo k čemu je přirovnat, například zelená jako mech. Když to je jedno, nechte to na mně.",
          popisek: "Jaké barvy ke značce patří a jaké ne?",
          typ: "dlouhy",
          nechamNaVas: true,
        },
        {
          id: "vzhled-pismo",
          pomoc: "Zaškrtněte styly, které by ke značce šly. Můžete vybrat víc.",
          popisek: "Jaké písmo by značce sedělo?",
          typ: "vice",
          nechamNaVas: true,
          moznosti: ["Klasické, knižní", "Jednoduché, moderní", "Psané rukou", "Výrazné, neobvyklé"],
        },
        {
          id: "vzhled-logo",
          pomoc: "Zvolte, jestli má logo tvořit jen napsaný název, název s obrázkem, nebo první písmena.",
          popisek: "Jakou podobu má mít logo?",
          typ: "jedna",
          nechamNaVas: true,
          moznosti: ["Jen název", "Název a symbol", "Iniciály"],
        },
        { id: "vzhled-symboly", pomoc: "Napište konkrétní motivy, například včela ano, srdce ne.", popisek: "Jsou motivy, které v logu musí být, nebo naopak nesmí?", typ: "text" },
      ],
    },
    {
      id: "vystupy",
      nazev: "Co má vzniknout",
      otazky: [
        {
          id: "vystupy-seznam",
          pomoc: "Zaškrtněte vše, co má na konci vzniknout.",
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
                  pomoc: "Každou věc napište na vlastní řádek.",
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
          pomoc: "Napište jednu věc z předchozí otázky, na kterou čekáte nejvíc.",
          popisek: "Co potřebujete jako první?",
          typ: "text",
        },
      ],
    },
    TERMIN,
    zaver([
      "Stávající logo (ideálně PDF, SVG nebo AI)",
      "Brand manuál (pravidla pro logo, barvy a písma)",
      "Moodboard (obrázky, které ukazují, co se vám líbí)",
      "Fotky",
      "Texty",
    ]),
  ],
};

// Pořadí tady určuje pořadí na úvodní obrazovce.
const DOTAZNIKY = [ETIKETA, BRANDING];
