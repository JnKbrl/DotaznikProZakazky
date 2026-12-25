// Obsah dotazníku. Texty a otázky se mění tady, logika je v app.js.
//
// Vlastnosti otázky:
//   id          jedinečný název bez mezer a diakritiky
//   popisek     text otázky
//   typ         "text", "email" nebo "tel"
//   povinna     true = bez odpovědi nejde pokračovat
//   napoveda    vysvětlení pod otázkou (nemusí být)
//   chyba       hláška, když povinná odpověď chybí
//   doplnovani  co má prohlížeč nabídnout k automatickému vyplnění (nemusí být)

const DOTAZNIK = {
  casti: [
    {
      id: "o-vas",
      nazev: "O vás",
      otazky: [
        {
          id: "jmeno",
          popisek: "Jméno a firma",
          typ: "text",
          povinna: true,
          napoveda: "Pokud firmu nemáte, stačí jméno.",
          chyba: "Napište prosím své jméno.",
          doplnovani: "name",
        },
        {
          id: "email",
          popisek: "E-mail",
          typ: "email",
          povinna: true,
          chyba: "Napište prosím svůj e-mail.",
          doplnovani: "email",
        },
        {
          id: "telefon",
          popisek: "Telefon",
          typ: "tel",
          povinna: false,
          doplnovani: "tel",
        },
        {
          id: "schvaluje",
          popisek: "Kdo bude návrh schvalovat?",
          typ: "text",
          povinna: true,
          napoveda: "Například vy, jednatel nebo kolegyně z marketingu. Pokud je vás víc, uveďte všechny.",
          chyba: "Napište prosím, kdo bude návrh schvalovat.",
        },
      ],
    },
  ],
};
