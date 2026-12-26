// Obsah dotazníku. Texty a otázky se mění tady, logika je v app.js.
//
// Vlastnosti otázky:
//   id          jedinečný název bez mezer a diakritiky
//   popisek     text otázky
//   typ         "text"   krátká odpověď
//               "dlouhy" delší odpověď na víc řádků
//               "email", "tel"
//               "jedna"  výběr jedné možnosti
//               "vice"   výběr více možností
//   povinna     true = bez odpovědi nejde pokračovat
//   nevim       true = nabídne „Nevím“
//   nechamNaVas true = nabídne „Nechám na vás“
//   napoveda    vysvětlení pod otázkou (nemusí být)
//   chyba       vlastní hláška, když povinná odpověď chybí (nemusí být)
//   doplnovani  co má prohlížeč nabídnout k automatickému vyplnění (nemusí být)
//   moznosti    seznam možností pro typy "jedna" a "vice"
//   nejvyse     kolik možností jde vybrat (jen typ "vice", nemusí být)
//
// Jak se otázka objeví v briefu (nemusí být):
//   shrnuti     název řádku ve shrnutí na začátku briefu
//   zeptatSe    koho se zeptat, když odpověď chybí (jinak "klient")
//   podklady    true = patří do oddílu Podklady
//   nezjistovat true = když odpověď chybí, nevadí
//
// Možnost je buď jen text, nebo { text, doplneni, samostatna }:
//   doplneni    otázky, které se ukážou po zvolení této možnosti
//   samostatna  true = nejde kombinovat s ostatními možnostmi

const DOTAZNIK = {
  casti: [
    {
      id: "o-vas",
      nazev: "O vás",
      otazky: [
        {
          id: "jmeno",
          shrnuti: "Klient",
          popisek: "Jméno a firma",
          typ: "text",
          povinna: true,
          napoveda: "Pokud firmu nemáte, stačí jméno.",
          chyba: "Napište prosím své jméno.",
          doplnovani: "name",
        },
        {
          id: "email",
          shrnuti: "E-mail",
          popisek: "E-mail",
          typ: "email",
          povinna: true,
          chyba: "Napište prosím svůj e-mail.",
          doplnovani: "email",
        },
        {
          id: "telefon",
          shrnuti: "Telefon",
          popisek: "Telefon",
          typ: "tel",
          doplnovani: "tel",
        },
        {
          id: "schvaluje",
          shrnuti: "Schvaluje",
          popisek: "Kdo bude návrh schvalovat?",
          typ: "text",
          povinna: true,
          napoveda: "Například vy, jednatel nebo kolegyně z marketingu. Pokud je vás víc, uveďte všechny.",
          chyba: "Napište prosím, kdo bude návrh schvalovat.",
        },
      ],
    },
    {
      id: "produkt",
      nazev: "Produkt",
      otazky: [
        {
          id: "co-je-produkt",
          shrnuti: "Produkt",
          popisek: "Co je to za produkt?",
          typ: "text",
          povinna: true,
          napoveda: "Například jahodová marmeláda nebo svíčka ze sójového vosku.",
        },
        {
          id: "nova-nebo-uprava",
          popisek: "Je to nová etiketa, nebo úprava stávající?",
          typ: "jedna",
          povinna: true,
          moznosti: [
            "Nová etiketa",
            {
              text: "Úprava stávající",
              doplneni: [
                { id: "co-zachovat", popisek: "Co chcete zachovat?", typ: "dlouhy" },
                { id: "co-zmenit", popisek: "Co chcete změnit?", typ: "dlouhy" },
              ],
            },
          ],
        },
        {
          id: "zakaznici",
          popisek: "Kdo si produkt kupuje a kde se prodává?",
          typ: "dlouhy",
          povinna: true,
          nevim: true,
          napoveda: "Například mladé rodiny, na farmářských trzích a v e-shopu.",
        },
        {
          id: "varianty",
          popisek: "Kolik variant potřebujete, například příchutí nebo velikostí?",
          typ: "text",
          povinna: true,
          nevim: true,
          napoveda: "Například 3 příchutě, každá ve 2 velikostech.",
        },
      ],
    },
    {
      id: "rozmery-a-tisk",
      nazev: "Rozměry a tisk",
      otazky: [
        {
          id: "obal",
          popisek: "Na jaký obal etiketa přijde?",
          typ: "jedna",
          povinna: true,
          nevim: true,
          moznosti: [
            "Láhev",
            "Sklenice",
            "Krabička",
            "Sáček",
            { text: "Jiný", doplneni: [{ id: "obal-jiny", popisek: "Jaký obal to je?", typ: "text" }] },
          ],
        },
        {
          id: "rozmer",
          zeptatSe: "dodavatel obalu",
          popisek: "Jaký má mít etiketa rozměr a tvar?",
          typ: "text",
          povinna: true,
          nevim: true,
          nechamNaVas: true,
          napoveda: "Když rozměr neznáte, napište rozměry obalu nebo jeho přesný název od dodavatele.",
        },
        {
          id: "tiskarna",
          popisek: "Máte už tiskárnu?",
          typ: "jedna",
          povinna: true,
          moznosti: [
            {
              text: "Ano",
              doplneni: [
                {
                  id: "tiskarna-kontakt",
                  popisek: "Název tiskárny a kontakt",
                  typ: "dlouhy",
                  napoveda: "Technické náležitosti tisku (spadávky, ořezové značky, formát souboru) určuje tiskárna. Stačí kontakt, zbytek vyřeším s ní.",
                },
                {
                  id: "tiskarna-pozadavky",
                  zeptatSe: "tiskárna",
                  popisek: "Odkaz na požadavky tiskárny na tisková data",
                  typ: "text",
                  napoveda: "Tiskárny je mívají na webu. Když odkaz nemáte, nechte pole prázdné.",
                },
              ],
            },
            "Ne",
            "Potřebuji poradit",
          ],
        },
        {
          id: "pocet-kusu",
          popisek: "Kolik kusů budete tisknout?",
          typ: "text",
          nevim: true,
          napoveda: "Stačí odhad.",
        },
        {
          id: "material",
          zeptatSe: "tiskárna",
          popisek: "Máte představu o materiálu nebo povrchu?",
          typ: "vice",
          nevim: true,
          nechamNaVas: true,
          napoveda: "Můžete vybrat víc možností.",
          moznosti: ["Papír", "Fólie", "Matný povrch", "Lesklý povrch", "Zlacení"],
        },
        {
          id: "prostredi",
          popisek: "Bude etiketa v chladu, vlhku nebo na slunci?",
          typ: "vice",
          nevim: true,
          napoveda: "Podle toho se vybírá materiál. Můžete vybrat víc možností.",
          moznosti: ["V chladu", "Ve vlhku", "Na slunci", { text: "Nic z toho", samostatna: true }],
        },
      ],
    },
    {
      id: "obsah-etikety",
      nazev: "Obsah etikety",
      otazky: [
        {
          id: "texty",
          popisek: "Jaké texty na etiketě musí být?",
          typ: "dlouhy",
          povinna: true,
          nevim: true,
          napoveda: "Například název, slogan nebo popis produktu.",
        },
        {
          id: "povinne-udaje",
          popisek: "Které povinné údaje na ni patří?",
          typ: "vice",
          povinna: true,
          nevim: true,
          napoveda: "Povinné údaje se liší podle produktu. Za jejich úplnost a správnost odpovídáte vy.",
          moznosti: [
            "Složení",
            "Alergeny",
            "Objem nebo hmotnost",
            "Výrobce",
            "Datum spotřeby nebo trvanlivosti",
            "Čárový kód",
            "Symboly, například recyklace",
            { text: "Jiné", doplneni: [{ id: "povinne-udaje-jine", popisek: "Které další údaje?", typ: "text" }] },
          ],
        },
        {
          id: "jazyky",
          popisek: "V jakých jazycích má etiketa být?",
          typ: "text",
          povinna: true,
          napoveda: "Například čeština a slovenština.",
        },
        {
          id: "texty-hotove",
          popisek: "Jsou texty hotové?",
          typ: "jedna",
          povinna: true,
          moznosti: ["Ano", "Zčásti", "Ne"],
        },
        {
          id: "prvky",
          popisek: "Které prvky se na etiketě musí objevit?",
          typ: "vice",
          nevim: true,
          nechamNaVas: true,
          napoveda: "Můžete vybrat víc možností.",
          moznosti: [
            "Logo",
            "Ilustrace",
            "Fotka",
            "QR kód",
            { text: "Jiné", doplneni: [{ id: "prvky-jine", popisek: "Které další prvky?", typ: "text" }] },
          ],
        },
        {
          id: "podklady",
          podklady: true,
          popisek: "Jak předáte podklady: logo, písma, fotky, texty?",
          typ: "vice",
          napoveda: "Menší soubory můžete poslat jako odpověď na e-mail, ve kterém jste dostali odkaz na tento dotazník. Větší nahrajte třeba na Disk Google nebo Úschovnu a vložte odkaz.",
          moznosti: [
            { text: "Vložím odkaz", doplneni: [{ id: "podklady-odkaz", podklady: true, popisek: "Odkaz na podklady", typ: "dlouhy" }] },
            "Pošlu je e-mailem",
          ],
        },
      ],
    },
    {
      id: "vzhled",
      nazev: "Vzhled",
      otazky: [
        {
          id: "pusobeni",
          popisek: "Jak má etiketa působit?",
          typ: "vice",
          povinna: true,
          nechamNaVas: true,
          nejvyse: 3,
          napoveda: "Vyberte nejvýše tři vlastnosti.",
          moznosti: ["Přírodně", "Luxusně", "Hravě", "Jednoduše", "Tradičně", "Moderně", "Výrazně", "Řemeslně"],
        },
        {
          id: "vizualni-styl",
          popisek: "Máte dané barvy, písma nebo grafický manuál?",
          typ: "jedna",
          povinna: true,
          nevim: true,
          napoveda: "Grafický manuál je dokument, který popisuje, jak používat logo, barvy a písma vaší značky.",
          moznosti: [
            {
              text: "Ano",
              doplneni: [
                {
                  id: "vizualni-styl-popis",
                  popisek: "Které to jsou?",
                  typ: "dlouhy",
                  napoveda: "Popište je nebo vložte odkaz.",
                },
              ],
            },
            "Ne",
          ],
        },
        {
          id: "libi-se",
          popisek: "Co se vám líbí?",
          typ: "dlouhy",
          napoveda: "Vložte odkazy na etikety, značky nebo obrázky a připište, co se vám na nich líbí.",
        },
        {
          id: "vyhnout-se",
          popisek: "Čemu se máme vyhnout?",
          typ: "dlouhy",
          napoveda: "Například barvám konkurence nebo stylu, který se k vám nehodí.",
        },
      ],
    },
    {
      id: "termin",
      nazev: "Termín",
      otazky: [
        {
          id: "termin-dat",
          shrnuti: "Termín tiskových dat",
          popisek: "Kdy potřebujete hotová tisková data?",
          typ: "text",
          povinna: true,
          nevim: true,
          napoveda: "Tisková data jsou hotové soubory pro tiskárnu. Na samotný tisk si nechte čas navíc. Napište datum nebo třeba „polovina března“.",
        },
        {
          id: "termin-pevny",
          popisek: "Je termín pevný?",
          typ: "jedna",
          moznosti: ["Ano, je pevný", "Ne, dá se posunout"],
        },
        {
          id: "termin-navazany",
          popisek: "Na co je termín navázaný?",
          typ: "text",
          napoveda: "Například na veletrh, začátek prodeje nebo objednaný tisk.",
        },
        {
          id: "poznamka",
          nezjistovat: true,
          popisek: "Je ještě něco, co je dobré vědět předem?",
          typ: "dlouhy",
        },
      ],
    },
  ],
};
