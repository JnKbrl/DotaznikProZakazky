// Karty produktů s variantami. Obsah karty je popsaný v otazky.js (PRODUKTY).
//
// Nový produkt „sleduje“ jiný: přebírá od něj zaškrtnutá políčka, varianty a další společné údaje.
// Jakmile v něm klient něco z toho změní, přestane sledovat a zůstane mu vlastní nastavení.
// Složení, čárové kódy a další jedinečné texty se nepřebírají nikdy.

function sklonuj(pocet, jeden, dva, pet) {
  return `${pocet} ${pocet === 1 ? jeden : pocet >= 2 && pocet <= 4 ? dva : pet}`;
}

function vytvorProdukty(otazka, poZmene) {
  const { pole: POLE, varianta: VARIANTA } = otazka;
  const moznosti = otazka.obsah.flatMap((skupina) => skupina.moznosti);
  const uVarianty = moznosti.filter((moznost) => moznost.uVarianty);
  const SPOLECNE = ["nazev", "obal", "rozmerVolba", "rozmer"]; // co se u variant přebírá

  let produkty = [];
  let citac = 0;
  let chyby = new Map(); // id pole -> text chyby
  const novyKlic = () => `k${++citac}`;

  const obal = prvek("div", "", "produkty komponenta");
  obal.id = otazka.id;
  const karty = prvek("div", "", "produkty-karty");
  const pocty = prvek("p", "", "produkty-pocty");
  const oznameni = prvek("p", "", "stav");
  oznameni.setAttribute("role", "status");

  // --- Data ---

  const novaVarianta = () => ({
    klic: novyKlic(), nazev: "", obal: "", rozmerVolba: "", rozmer: "", jinak: "", texty: {}, vPodkladech: {},
  });

  const novyProdukt = () => ({
    klic: novyKlic(),
    zdroj: null, // klíč produktu, který tenhle sleduje
    otevreny: true,
    co: "",
    nazev: "",
    zaskrtnute: moznosti.filter((moznost) => moznost.predem).map((moznost) => moznost.id),
    texty: {},
    vPodkladech: {},
    varianty: [novaVarianta()],
  });

  const najdiProdukt = (klic) => produkty.find((produkt) => produkt.klic === klic);
  const jePrazdny = (produkt) => !produkt.co.trim() && !produkt.nazev.trim();
  const jmeno = (produkt) =>
    produkt.nazev.trim() || produkt.co.trim() || `Produkt ${produkty.indexOf(produkt) + 1}`;
  const jmenoVarianty = (produkt, varianta) =>
    varianta.nazev.trim() || (produkt.varianty.length > 1 ? `varianta ${produkt.varianty.indexOf(varianta) + 1}` : "");
  const zaskrtnuto = (produkt, moznost) => produkt.zaskrtnute.includes(moznost.id);
  const pocetEtiket = () => produkty.reduce((soucet, produkt) => soucet + produkt.varianty.length, 0);

  // Objem nebo hmotnost poznáme z názvu varianty, třeba „30 ml“.
  const maObjemVNazvu = (varianta) => /\d\s*(ml|cl|dl|l|g|kg)(?![\p{L}])/iu.test(varianta.nazev);
  const poleVarianty = (produkt, varianta) =>
    uVarianty.filter(
      (moznost) => zaskrtnuto(produkt, moznost) && !(moznost.uVarianty.zNazvu && maObjemVNazvu(varianta)),
    );

  // Co jsme se u produktu nedozvěděli.
  function chybi(produkt) {
    const seznam = [];
    if (!produkt.nazev.trim()) seznam.push("přesný název");
    for (const moznost of moznosti) {
      if (!moznost.pole || !zaskrtnuto(produkt, moznost)) continue;
      if (!produkt.texty[moznost.id]?.trim() && !produkt.vPodkladech[moznost.id]) seznam.push(naMale(moznost.text));
    }
    for (const varianta of produkt.varianty) {
      for (const moznost of poleVarianty(produkt, varianta)) {
        if (varianta.texty[moznost.id]?.trim() || varianta.vPodkladech[moznost.id]) continue;
        const ktera = jmenoVarianty(produkt, varianta);
        seznam.push(naMale(moznost.text) + (ktera ? ` (${ktera})` : ""));
      }
    }
    return seznam;
  }

  // --- Přebírání z jiného produktu ---

  const kopirujVybrane = (cil, zdroj, seznam, maPole) => {
    for (const moznost of seznam) {
      if (maPole(moznost).prevzit) cil.texty[moznost.id] = zdroj.texty[moznost.id] ?? "";
      cil.vPodkladech[moznost.id] = Boolean(zdroj.vPodkladech[moznost.id]);
    }
  };

  function prevezmi(cil, zdroj) {
    cil.zaskrtnute = [...zdroj.zaskrtnute];
    kopirujVybrane(cil, zdroj, moznosti.filter((moznost) => moznost.pole), (moznost) => moznost.pole);
    cil.varianty = zdroj.varianty.map((vzor) => {
      const varianta = cil.varianty.find(({ klic }) => klic === vzor.klic) || { ...novaVarianta(), klic: vzor.klic };
      for (const vlastnost of SPOLECNE) varianta[vlastnost] = vzor[vlastnost];
      kopirujVybrane(varianta, vzor, uVarianty, (moznost) => moznost.uVarianty);
      return varianta;
    });
  }

  // Přišel by produkt převzetím o něco, co do něj klient sám napsal?
  const prisloByONeco = (cil, zdroj) =>
    cil.varianty.some(
      (varianta) =>
        !zdroj.varianty.some(({ klic }) => klic === varianta.klic) &&
        (varianta.jinak.trim() ||
          uVarianty.some((moznost) => !moznost.uVarianty.prevzit && varianta.texty[moznost.id]?.trim())),
    );

  function synchronizuj(zdroj) {
    for (const produkt of produkty) {
      if (produkt.zdroj !== zdroj.klic) continue;
      if (prisloByONeco(produkt, zdroj)) produkt.zdroj = null;
      else prevezmi(produkt, zdroj);
      prekresli(produkt);
    }
  }

  function pridejProdukt(udaje = {}) {
    const posledni = produkty.at(-1);
    const produkt = { ...novyProdukt(), ...udaje };
    if (posledni) {
      const zdroj = najdiProdukt(posledni.zdroj) || posledni;
      produkt.zdroj = zdroj.klic;
      produkt.varianty = [];
      prevezmi(produkt, zdroj);
    }
    produkty.push(produkt);
    return produkt;
  }

  function odeberProdukt(produkt) {
    produkty = produkty.filter((jiny) => jiny !== produkt);
    // Sledující produkty si nechají, co převzaly, a první z nich povede ostatní.
    const [prvni, ...dalsi] = produkty.filter(({ zdroj }) => zdroj === produkt.klic);
    if (prvni) prvni.zdroj = null;
    for (const jiny of dalsi) jiny.zdroj = prvni.klic;
    if (!produkty.length) produkty.push(novyProdukt());
  }

  // --- Reakce na změny ---

  function zmena(produkt) {
    aktualizujHlavicku(produkt);
    aktualizujPocty();
    oznameni.textContent = "";
    poZmene();
  }

  // Změna něčeho, co se přebírá.
  function zmenaSpolecneho(produkt) {
    if (produkt.zdroj) {
      produkt.zdroj = null;
      document.getElementById(idPole(produkt, "prevzato"))?.remove();
    }
    synchronizuj(produkt);
    produkt.varianty.forEach((varianta) => aktualizujHromadne(produkt, varianta));
    zmena(produkt);
  }

  // --- Vykreslení ---

  const idPole = (produkt, cast) => `${otazka.id}-${produkt.klic}-${cast}`;
  const idVarianty = (produkt, varianta, cast) => idPole(produkt, `${varianta.klic}-${cast}`);

  // Textové pole s popiskem, nápovědou, chybou, našeptáváním a volbou „Je v podkladech“.
  function vykresliTextovePole({ id, popis, povinne, hodnota, zapis, navrhy, poVyberu, podklady }) {
    const blok = prvek("div", "", "otazka");
    const popisek = prvek("label", popis.popisek + (povinne ? " *" : ""), "popisek");
    popisek.htmlFor = id;
    blok.append(popisek);

    const popisy = [`${id}-chyba`];
    if (popis.napoveda) {
      const napoveda = prvek("p", popis.napoveda, "napoveda");
      napoveda.id = `${id}-napoveda`;
      popisy.unshift(napoveda.id);
      blok.append(napoveda);
    }

    const pole = prvek(popis.typ === "dlouhy" ? "textarea" : "input");
    pole.id = id;
    pole.value = hodnota;
    if (popis.typ === "dlouhy") pole.rows = 3;
    else pole.type = "text";
    pole.setAttribute("aria-describedby", popisy.join(" "));
    pole.setAttribute("aria-invalid", String(chyby.has(id)));
    pole.addEventListener("input", () => {
      smazChybu(id);
      zapis(pole.value);
    });
    blok.append(popis.nenaseptavat ? pole : pripojNaseptavac(pole, navrhy, poVyberu));

    if (podklady) {
      const volba = vykresliZaskrtavaci("checkbox", "", `${id}-podklady`, "Je v podkladech");
      const policko = volba.querySelector("input");
      policko.checked = podklady.hodnota;
      policko.setAttribute("aria-describedby", popisek.id = `${id}-popisek`);
      policko.addEventListener("input", () => podklady.zapis(policko.checked));
      blok.append(volba);
    }
    blok.append(vykresliChybu(id));
    return blok;
  }

  function vykresliChybu(id) {
    const chyba = prvek("p", chyby.get(id) || "", "chyba");
    chyba.id = `${id}-chyba`;
    return chyba;
  }

  function smazChybu(id) {
    if (!chyby.delete(id)) return;
    document.getElementById(`${id}-chyba`).textContent = "";
    document.getElementById(id)?.setAttribute("aria-invalid", "false");
  }

  // Hodnoty stejného pole v ostatních produktech a variantách. U přebíraných údajů vynecháme
  // produkty, které tenhle sledují: mají to samé, co klient právě píše.
  const ostatni = (produkt, prebirane) => produkty.filter((jiny) => !prebirane || jiny.zdroj !== produkt.klic);
  const zProduktu = (produkt, prebirane, cti) =>
    ostatni(produkt, prebirane).filter((jiny) => jiny !== produkt).map((jiny) => cti(jiny) || "");
  const zVariant = (produkt, krome, prebirane, cti) =>
    ostatni(produkt, prebirane)
      .flatMap(({ varianty }) => varianty)
      .filter((jina) => jina !== krome)
      .map((jina) => cti(jina) || "");

  function vykresliMoznost(produkt, moznost) {
    const id = idPole(produkt, moznost.id);
    const radek = vykresliZaskrtavaci("checkbox", "", `${id}-volba`, moznost.text);
    const policko = radek.querySelector("input");
    policko.checked = zaskrtnuto(produkt, moznost);
    policko.addEventListener("input", () => {
      produkt.zaskrtnute = policko.checked
        ? [...produkt.zaskrtnute, moznost.id]
        : produkt.zaskrtnute.filter((jina) => jina !== moznost.id);
      zmenaSpolecneho(produkt);
      if (moznost.pole || moznost.uVarianty) prekresli(produkt);
    });
    if (!moznost.pole || !policko.checked) return [radek];

    const doplneni = prvek("div", "", "doplneni");
    doplneni.append(
      vykresliTextovePole({
        id,
        popis: moznost.pole,
        hodnota: produkt.texty[moznost.id] || "",
        zapis(text) {
          produkt.texty[moznost.id] = text;
          if (moznost.pole.prevzit) zmenaSpolecneho(produkt);
          else zmena(produkt);
        },
        navrhy: () => zProduktu(produkt, moznost.pole.prevzit, (jiny) => jiny.texty[moznost.id]),
        podklady: moznost.pole.vPodkladech && {
          hodnota: Boolean(produkt.vPodkladech[moznost.id]),
          zapis(je) {
            produkt.vPodkladech[moznost.id] = je;
            zmenaSpolecneho(produkt);
          },
        },
      }),
    );
    return [radek, doplneni];
  }

  function vykresliRozmer(produkt, varianta) {
    const id = idVarianty(produkt, varianta, "rozmerVolba");
    const skupina = prvek("fieldset", "", "otazka");
    skupina.setAttribute("aria-describedby", `${id}-chyba`);
    skupina.append(prvek("legend", `${VARIANTA.rozmerVolba.popisek} *`, "popisek"));
    for (const volba of ["konkretni", "navrhnout"]) {
      const radek = vykresliZaskrtavaci("radio", id, `${id}-${volba}`, VARIANTA.rozmerVolba[volba]);
      const policko = radek.querySelector("input");
      policko.checked = varianta.rozmerVolba === volba;
      policko.addEventListener("input", () => {
        varianta.rozmerVolba = volba;
        smazChybu(id);
        zmenaSpolecneho(produkt);
        prekresli(produkt);
      });
      skupina.append(radek);
      if (volba === "konkretni" && policko.checked) {
        const doplneni = prvek("div", "", "doplneni");
        doplneni.append(vykresliPoleVarianty(produkt, varianta, "rozmer", true));
        skupina.append(doplneni);
      }
    }
    skupina.append(vykresliChybu(id));
    return skupina;
  }

  function vykresliPoleVarianty(produkt, varianta, vlastnost, povinne, poVyberu) {
    return vykresliTextovePole({
      id: idVarianty(produkt, varianta, vlastnost),
      popis: VARIANTA[vlastnost],
      povinne,
      hodnota: varianta[vlastnost],
      zapis(text) {
        varianta[vlastnost] = text;
        if (SPOLECNE.includes(vlastnost)) zmenaSpolecneho(produkt);
        else zmena(produkt);
      },
      navrhy: () => zVariant(produkt, varianta, SPOLECNE.includes(vlastnost), (jina) => jina[vlastnost]),
      poVyberu,
    });
  }

  // Známá varianta s sebou přinese obal i rozměr, když tu ještě nejsou.
  function doplnPodleNazvu(produkt, varianta) {
    const znama = produkty
      .flatMap(({ varianty }) => varianty)
      .find((jina) => jina !== varianta && stejnyNazev(jina, varianta) && jina.obal.trim());
    if (!znama || varianta.obal.trim() || varianta.rozmerVolba) return;
    for (const vlastnost of ["obal", "rozmerVolba", "rozmer"]) varianta[vlastnost] = znama[vlastnost];
    zmenaSpolecneho(produkt);
    prekresli(produkt);
  }

  const stejnyNazev = (a, b) => a.nazev.trim() && bezDiakritiky(a.nazev) === bezDiakritiky(b.nazev);

  function vykresliVariantu(produkt, varianta) {
    const vic = produkt.varianty.length > 1;
    const blok = prvek("div", "", "varianta");
    blok.setAttribute("role", "group");
    blok.setAttribute("aria-label", `Varianta ${produkt.varianty.indexOf(varianta) + 1}`);

    blok.append(
      vykresliPoleVarianty(produkt, varianta, "nazev", vic, () => doplnPodleNazvu(produkt, varianta)),
      vykresliPoleVarianty(produkt, varianta, "obal", true),
      vykresliRozmer(produkt, varianta),
    );
    const hromadne = prvek("div", "", "hromadne");
    hromadne.id = idVarianty(produkt, varianta, "hromadne");
    naplnHromadne(hromadne, produkt, varianta);
    blok.append(hromadne);

    for (const moznost of uVarianty.filter((jedna) => zaskrtnuto(produkt, jedna))) {
      const poleMoznosti = vykresliTextovePole({
        id: idVarianty(produkt, varianta, moznost.id),
        popis: moznost.uVarianty,
        hodnota: varianta.texty[moznost.id] || "",
        zapis(text) {
          varianta.texty[moznost.id] = text;
          if (moznost.uVarianty.prevzit) zmenaSpolecneho(produkt);
          else zmena(produkt);
        },
        navrhy: () => zVariant(produkt, varianta, moznost.uVarianty.prevzit, (jina) => jina.texty[moznost.id]),
        podklady: moznost.uVarianty.vPodkladech && {
          hodnota: Boolean(varianta.vPodkladech[moznost.id]),
          zapis(je) {
            varianta.vPodkladech[moznost.id] = je;
            zmenaSpolecneho(produkt);
          },
        },
      });
      blok.append(poleMoznosti);
      if (moznost.uVarianty.zNazvu) {
        // Pole pro objem se ukáže, jen když objem není už v názvu varianty.
        const ukazPodleNazvu = () => {
          poleMoznosti.hidden = maObjemVNazvu(varianta);
        };
        ukazPodleNazvu();
        blok.querySelector("input").addEventListener("input", ukazPodleNazvu);
      }
    }
    if (vic) {
      blok.append(
        vykresliPoleVarianty(produkt, varianta, "jinak", false),
        tlacitko("Odebrat variantu", "vedlejsi maly", () => {
          produkt.varianty = produkt.varianty.filter((jina) => jina !== varianta);
          zmenaSpolecneho(produkt);
          prekresli(produkt);
          document.getElementById(idPole(produkt, "pridat-variantu")).focus();
        }),
      );
    }

    return blok;
  }

  function pridejVariantu(produkt, vzor) {
    const varianta = novaVarianta();
    if (vzor) for (const vlastnost of SPOLECNE) varianta[vlastnost] = vzor[vlastnost];
    produkt.varianty.push(varianta);
    zmenaSpolecneho(produkt);
    prekresli(produkt);
    document.getElementById(idVarianty(produkt, varianta, "nazev")).focus();
  }

  // Oprava obalu nebo rozměru jde použít i u stejně pojmenovaných variant jinde.
  const jineStejneVarianty = (produkt, varianta) =>
    produkty
      .filter((jiny) => jiny !== produkt && jiny.zdroj !== produkt.klic)
      .flatMap((jiny) => jiny.varianty.map((jina) => ({ produkt: jiny, varianta: jina })))
      .filter(
        ({ varianta: jina }) =>
          stejnyNazev(jina, varianta) &&
          ["obal", "rozmerVolba", "rozmer"].some((vlastnost) => jina[vlastnost].trim() !== varianta[vlastnost].trim()),
      );

  function naplnHromadne(obalTlacitka, produkt, varianta) {
    const jine = varianta.obal.trim() || varianta.rozmerVolba ? jineStejneVarianty(produkt, varianta) : [];
    obalTlacitka.replaceChildren();
    if (!jine.length) return;
    const kde = sklonuj(jine.length, "dalšího produktu", "dalších produktů", "dalších produktů");
    obalTlacitka.append(
      tlacitko(`Použít obal a rozměr „${varianta.nazev.trim()}“ i u ${kde}`, "pridat", () => {
        // Nejdřív produkty, které vedou ostatní: jejich sledující se opraví samy.
        for (const vlastni of [true, false]) {
          for (const { produkt: jiny, varianta: jina } of jineStejneVarianty(produkt, varianta)) {
            if (vlastni && jiny.zdroj) continue;
            jiny.zdroj = null;
            for (const vlastnost of ["obal", "rozmerVolba", "rozmer"]) jina[vlastnost] = varianta[vlastnost];
            synchronizuj(jiny);
            prekresli(jiny);
          }
        }
        naplnHromadne(obalTlacitka, produkt, varianta);
        zmena(produkt);
        oznameni.textContent = `Obal a rozměr „${varianta.nazev.trim()}“ jsou teď všude stejné.`;
        document.getElementById(idVarianty(produkt, varianta, "obal")).focus();
      }),
    );
  }

  function aktualizujHromadne(produkt, varianta) {
    const misto = document.getElementById(idVarianty(produkt, varianta, "hromadne"));
    if (misto) naplnHromadne(misto, produkt, varianta);
  }

  function vykresliTelo(produkt) {
    const telo = prvek("div", "", "produkt-telo");
    telo.id = idPole(produkt, "telo");

    const zdroj = najdiProdukt(produkt.zdroj);
    if (zdroj) {
      const prevzato = prvek(
        "p",
        `Políčka a varianty jsou převzaté z produktu „${jmeno(zdroj)}“. Upravte, co je tady jinak.`,
        "prevzato",
      );
      prevzato.id = idPole(produkt, "prevzato");
      telo.append(prevzato);
    }

    for (const vlastnost of ["co", "nazev"]) {
      telo.append(
        vykresliTextovePole({
          id: idPole(produkt, vlastnost),
          popis: POLE[vlastnost],
          povinne: vlastnost === "co",
          hodnota: produkt[vlastnost],
          zapis(text) {
            produkt[vlastnost] = text;
            zmena(produkt);
          },
          navrhy: () => (vlastnost === "nazev" ? [produkt.co] : zProduktu(produkt, false, (jiny) => jiny.co)),
        }),
      );
    }

    for (const skupina of otazka.obsah) {
      const blok = prvek("fieldset", "", "otazka");
      blok.append(prvek("legend", skupina.nazev, "popisek"), prvek("p", skupina.napoveda, "napoveda"));
      blok.append(...skupina.moznosti.flatMap((moznost) => vykresliMoznost(produkt, moznost)));
      telo.append(blok);
    }

    const varianty = prvek("div", "", "varianty");
    varianty.append(prvek("h4", "Varianty", "popisek"), prvek("p", VARIANTA.napoveda, "napoveda"));
    varianty.append(...produkt.varianty.map((varianta) => vykresliVariantu(produkt, varianta)));

    const pridavani = prvek("div", "", "pridavani");
    const pridat = tlacitko("+ Přidat variantu", "pridat", () => pridejVariantu(produkt));
    pridat.id = idPole(produkt, "pridat-variantu");
    pridavani.append(pridat);
    // Varianty z ostatních produktů, které tu ještě nejsou, jdou přidat jedním klepnutím.
    const nabidnute = [];
    for (const znama of produkty.flatMap((jiny) => jiny.varianty)) {
      if (!znama.nazev.trim() || [...produkt.varianty, ...nabidnute].some((jina) => stejnyNazev(jina, znama))) continue;
      nabidnute.push(znama);
    }
    pridavani.append(
      ...nabidnute.slice(0, 6).map((znama) =>
        tlacitko(`+ ${znama.nazev.trim()}`, "vedlejsi maly", () => pridejVariantu(produkt, znama)),
      ),
    );
    varianty.append(pridavani);
    telo.append(varianty);

    const akce = prvek("div", "", "produkt-akce");
    akce.append(
      tlacitko("Hotovo, sbalit", "vedlejsi maly", () => {
        prepni(produkt, false);
        document.getElementById(idPole(produkt, "hlavicka")).scrollIntoView({ block: "nearest" });
      }),
      tlacitko("Odebrat produkt", "vedlejsi maly", () => {
        if (!jePrazdny(produkt) && !confirm(`Opravdu odebrat „${jmeno(produkt)}“ i s variantami?`)) return;
        odeberProdukt(produkt);
        prekresliVse();
        aktualizujPocty();
        poZmene();
        tlacitkoPridat.focus();
      }),
    );
    telo.append(akce);
    return telo;
  }

  function vykresliKartu(produkt) {
    const karta = prvek("div", "", "produkt");
    karta.id = idPole(produkt, "karta");
    const nadpis = prvek("h3");
    const hlavicka = tlacitko("", "produkt-hlavicka", () => prepni(produkt, !produkt.otevreny));
    hlavicka.id = idPole(produkt, "hlavicka");
    hlavicka.setAttribute("aria-expanded", String(produkt.otevreny));
    nadpis.append(hlavicka);
    naplnHlavicku(hlavicka, produkt);
    karta.append(nadpis);
    if (produkt.otevreny) karta.append(vykresliTelo(produkt));
    return karta;
  }

  function naplnHlavicku(hlavicka, produkt) {
    const varianty = produkt.varianty.map((varianta) => varianta.nazev.trim()).filter(Boolean);
    const nedodano = chybi(produkt);
    const dalsi = nedodano.length > 2 ? ` a další (${nedodano.length - 2})` : "";
    hlavicka.replaceChildren(prvek("strong", jmeno(produkt)));
    if (varianty.length) hlavicka.append(prvek("span", varianty.join(", ")));
    if (!jePrazdny(produkt)) {
      hlavicka.append(
        nedodano.length
          ? prvek("span", `Chybí ${nedodano.slice(0, 2).join(", ")}${dalsi}`, "chybi")
          : prvek("span", "Vyplněno"),
      );
    }
  }

  function aktualizujHlavicku(produkt) {
    const hlavicka = document.getElementById(idPole(produkt, "hlavicka"));
    if (hlavicka) naplnHlavicku(hlavicka, produkt);
  }

  function aktualizujPocty() {
    pocty.textContent = `Celkem ${sklonuj(produkty.length, "produkt", "produkty", "produktů")}, ${sklonuj(pocetEtiket(), "etiketa", "etikety", "etiket")}`;
  }

  // Překreslí kartu a nechá klávesnici na stejném místě.
  function prekresli(produkt) {
    const stara = document.getElementById(idPole(produkt, "karta"));
    if (!stara) return;
    const zamereno = stara.contains(document.activeElement) ? document.activeElement.id : "";
    stara.replaceWith(vykresliKartu(produkt));
    if (zamereno) document.getElementById(zamereno)?.focus({ preventScroll: true });
  }

  function prekresliVse() {
    karty.replaceChildren(...produkty.map(vykresliKartu));
  }

  function prepni(produkt, otevrit) {
    produkt.otevreny = otevrit;
    prekresli(produkt);
    document.getElementById(idPole(produkt, "hlavicka")).focus({ preventScroll: true });
    poZmene();
  }

  // --- Přidávání produktů ---

  const tlacitkoPridat = tlacitko("+ Přidat další produkt", "vedlejsi", () => {
    produkty.forEach((produkt) => {
      produkt.otevreny = false;
    });
    const produkt = pridejProdukt();
    prekresliVse();
    zmena(produkt);
    document.getElementById(idPole(produkt, "karta")).scrollIntoView({ block: "start" });
    document.getElementById(idPole(produkt, "co")).focus({ preventScroll: true });
  });

  const seznam = prvek("details", "", "vlozit-seznam");
  const poleSeznamu = prvek("textarea");
  poleSeznamu.id = `${otazka.id}-seznam`;
  poleSeznamu.rows = 5;
  const popisekSeznamu = prvek("label", "Každý produkt na nový řádek", "popisek");
  popisekSeznamu.htmlFor = poleSeznamu.id;
  seznam.append(
    prvek("summary", "Máte produktů víc? Vložte jejich seznam"),
    popisekSeznamu,
    prvek("p", "Můžete ho zkopírovat i z tabulky. Když má dva sloupce, druhý použiju jako přesný název na etiketě.", "napoveda"),
    poleSeznamu,
    tlacitko("Přidat produkty ze seznamu", "vedlejsi maly", () => {
      const radky = poleSeznamu.value
        .split("\n")
        .map((radek) => radek.split("\t").map((bunka) => bunka.trim()))
        .filter(([co, nazev]) => co || nazev);
      if (!radky.length) {
        poleSeznamu.focus();
        return;
      }
      radky.forEach(([co, nazev = ""], i) => {
        const prvni = produkty[0];
        if (i === 0 && produkty.length === 1 && jePrazdny(prvni)) Object.assign(prvni, { co, nazev });
        else pridejProdukt({ co, nazev, otevreny: false });
      });
      poleSeznamu.value = "";
      chyby.clear();
      seznam.open = false;
      prekresliVse();
      zmena(produkty[0]);
      oznameni.textContent = `Přidáno: ${sklonuj(radky.length, "produkt", "produkty", "produktů")}. Vyplňte první, ostatní od něj převezmou společné údaje.`;
      document.getElementById(idPole(produkty[0], "hlavicka")).focus();
    }),
  );

  obal.append(seznam, oznameni, karty, pocty, tlacitkoPridat);

  // Enter v poli nemá odeslat celý formulář.
  obal.addEventListener("keydown", (udalost) => {
    if (udalost.key === "Enter" && udalost.target.matches("input")) udalost.preventDefault();
  });

  // --- Výstup do souhrnu a briefu ---

  function popisProduktu(produkt, i) {
    const radky = [`${i + 1}. ${jmeno(produkt)}${produkt.nazev.trim() && produkt.co.trim() ? ` (${produkt.co.trim()})` : ""}`];
    const obsah = moznosti.filter((moznost) => zaskrtnuto(produkt, moznost) && !moznost.necham);
    if (obsah.length) radky.push(`   Na etiketě: ${obsah.map((moznost) => naMale(moznost.text)).join(", ")}`);
    for (const moznost of obsah) {
      if (!moznost.pole) continue;
      const text = [produkt.texty[moznost.id]?.trim(), produkt.vPodkladech[moznost.id] && "je v podkladech"];
      if (text.some(Boolean)) radky.push(`   ${moznost.pole.popisek}: ${text.filter(Boolean).join(", ")}`);
    }
    for (const varianta of produkt.varianty) {
      const udaje = [
        varianta.obal.trim(),
        varianta.rozmerVolba === "konkretni" ? `rozměr ${varianta.rozmer.trim()}` : "rozměr navrhnout",
        ...poleVarianty(produkt, varianta).map((moznost) => {
          const text = varianta.texty[moznost.id]?.trim() || (varianta.vPodkladech[moznost.id] ? "je v podkladech" : "");
          return text && `${naMale(moznost.text)} ${text}`;
        }),
        varianta.jinak.trim() && produkt.varianty.length > 1 && `jinak: ${varianta.jinak.trim()}`,
      ].filter(Boolean);
      radky.push(`   – ${[jmenoVarianty(produkt, varianta), udaje.join("; ")].filter(Boolean).join(": ")}`);
    }
    return radky.join("\n");
  }

  function precti() {
    if (produkty.every(jePrazdny)) return { hodnota: "" };

    // Stejné rozměry k návrhu spojíme, ať se u každého produktu neopakují.
    const navrhnout = new Map();
    for (const produkt of produkty) {
      for (const varianta of produkt.varianty) {
        if (varianta.rozmerVolba !== "navrhnout") continue;
        const klic = [varianta.nazev.trim(), varianta.obal.trim()].filter(Boolean).join(", ");
        navrhnout.set(klic, (navrhnout.get(klic) || 0) + 1);
      }
    }
    const domyslet = [...navrhnout].map(([co, pocet]) => `- Rozměr etikety: ${co} (${sklonuj(pocet, "etiketa", "etikety", "etiket")})`);
    const necham = produkty.filter((produkt) => moznosti.some((moznost) => moznost.necham && zaskrtnuto(produkt, moznost)));
    if (necham.length) {
      domyslet.push(`- Další prvky: ${necham.length === produkty.length && necham.length > 1 ? "všechny produkty" : necham.map(jmeno).join(", ")}`);
    }

    return {
      hodnota: produkty.map(popisProduktu).join("\n\n"),
      kratce: `${sklonuj(produkty.length, "produkt", "produkty", "produktů")}, ${sklonuj(pocetEtiket(), "etiketa", "etikety", "etiket")}`,
      domyslet,
      zjistit: produkty
        .filter((produkt) => chybi(produkt).length)
        .map((produkt) => `- ${jmeno(produkt)}: ${chybi(produkt).join(", ")}`),
    };
  }

  // --- Kontrola ---

  // Najde chybějící povinné údaje, otevře první neúplný produkt a vrátí text chyby.
  function zkontroluj() {
    chyby = new Map();
    const neuplne = produkty.filter((produkt) => {
      const pred = chyby.size;
      if (jePrazdny(produkt)) chyby.set(idPole(produkt, "co"), "Napište prosím, co to je za produkt.");
      for (const varianta of produkt.varianty) {
        const chybne = (cast, text) => chyby.set(idVarianty(produkt, varianta, cast), text);
        if (produkt.varianty.length > 1 && !varianta.nazev.trim()) chybne("nazev", "Pojmenujte prosím variantu.");
        if (!varianta.obal.trim()) chybne("obal", "Napište prosím, na čem etiketa bude.");
        if (!varianta.rozmerVolba) chybne("rozmerVolba", "Vyberte prosím jednu možnost.");
        if (varianta.rozmerVolba === "konkretni" && !varianta.rozmer.trim()) chybne("rozmer", "Napište prosím rozměr.");
      }
      return chyby.size > pred;
    });
    if (neuplne.length) neuplne[0].otevreny = true;
    prekresliVse();
    if (!neuplne.length) return "";
    const dalsi = neuplne.length - 1;
    return (
      `Doplňte prosím údaje u produktu „${jmeno(neuplne[0])}“` +
      (dalsi ? ` a u ${sklonuj(dalsi, "dalšího", "dalších", "dalších")}.` : ".")
    );
  }

  obal.komponenta = {
    precti,
    zkontroluj,
    zaostri() {
      const [id] = chyby.keys();
      (document.getElementById(id) || document.getElementById(`${id}-konkretni`))?.focus();
    },
    stav: () => ({ produkty, citac }),
    obnov(ulozene) {
      produkty = ulozene.produkty;
      citac = ulozene.citac;
      prekresliVse();
      aktualizujPocty();
    },
  };

  produkty.push(novyProdukt());
  prekresliVse();
  aktualizujPocty();
  return obal;
}
