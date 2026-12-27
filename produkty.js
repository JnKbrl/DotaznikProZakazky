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
  const ROZMERY = ["obal", "rozmerVolba", "rozmer", "predstava"]; // co se opravuje hromadně
  const SPOLECNE = ["nazev", "obal", "rozmerVolba", "rozmer", "predstava"]; // co se u variant přebírá

  let produkty = [];
  let citac = 0;
  let chyby = new Map(); // id pole -> text chyby
  const novyKlic = () => `k${++citac}`;

  const obal = prvek("div", "", "produkty komponenta");
  obal.id = otazka.id;
  const karty = prvek("div", "", "produkty-karty");
  const pocty = prvek("p", "", "produkty-pocty");
  const oznameni = prvek("p", "", "zprava");
  oznameni.setAttribute("role", "status");

  // --- Data ---

  const novaVarianta = () => ({
    klic: novyKlic(), nazev: "", obal: "", rozmerVolba: "", rozmer: "", predstava: "", jinak: "", texty: {}, vPodkladech: {},
  });

  const novyProdukt = () => ({
    klic: novyKlic(),
    zdroj: null, // klíč produktu, který tenhle sleduje
    otevreny: true,
    co: "",
    nazev: "",
    zaskrtnute: [],
    texty: {},
    vPodkladech: {},
    vlastni: Object.fromEntries(otazka.obsah.map(({ id }) => [id, []])), // co klient dopsal: [{ klic, text }]
    varianty: [novaVarianta()],
  });

  const najdiProdukt = (klic) => produkty.find((produkt) => produkt.klic === klic);
  const jePrazdny = (produkt) => !produkt.co.trim() && !produkt.nazev.trim();
  const jmeno = (produkt) =>
    produkt.nazev.trim() || produkt.co.trim() || `Produkt ${produkty.indexOf(produkt) + 1}`;
  const cisloVarianty = (produkt, varianta) => `Varianta ${produkt.varianty.indexOf(varianta) + 1}`;
  const vicVariant = (produkt) => produkt.varianty.length > 1;
  // Vlastní údaje klienta, vyplněné i prázdné
  const vlastniTexty = (produkt, skupina) => produkt.vlastni[skupina.id].map(({ text }) => text.trim());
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
    const [udaje] = otazka.obsah; // bez jediného údaje etiketa být nemůže, nejspíš je klient přehlédl
    if (!udaje.moznosti.some((moznost) => zaskrtnuto(produkt, moznost)) && !produkt.vlastni[udaje.id].length) {
      seznam.push("údaje na etiketě");
    }
    for (const moznost of moznosti) {
      if (!moznost.pole || !zaskrtnuto(produkt, moznost)) continue;
      if (!produkt.texty[moznost.id]?.trim() && !produkt.vPodkladech[moznost.id]) seznam.push(naMale(moznost.text));
    }
    for (const skupina of otazka.obsah) {
      if (vlastniTexty(produkt, skupina).includes("")) seznam.push(skupina.vlastni.chybi);
    }
    for (const varianta of produkt.varianty) {
      for (const moznost of poleVarianty(produkt, varianta)) {
        if (varianta.texty[moznost.id]?.trim() || varianta.vPodkladech[moznost.id]) continue;
        seznam.push(naMale(moznost.text) + (vicVariant(produkt) ? ` (${naMale(cisloVarianty(produkt, varianta))})` : ""));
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
    for (const { id } of otazka.obsah) cil.vlastni[id] = zdroj.vlastni[id].map((udaj) => ({ ...udaj }));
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
    const popisek = prvek("label", popis.popisek + (povinne ? "\u00a0*" : ""), "popisek");
    popisek.htmlFor = id;
    blok.append(popisek);
    pridejPomoc(blok, popis.pomoc, popis.popisek);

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
    blok.append(popis.nenaseptavat ? pole : pripojNaseptavac(pole, navrhy, poVyberu), vykresliChybu(id));

    if (podklady) {
      const volba = vykresliZaskrtavaci("checkbox", "", `${id}-podklady`, "Je v podkladech");
      const policko = volba.querySelector("input");
      policko.checked = podklady.hodnota;
      policko.setAttribute("aria-describedby", popisek.id = `${id}-popisek`);
      policko.addEventListener("input", () => podklady.zapis(policko.checked));
      blok.append(volba);
    }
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
    if (moznost.uVarianty && policko.checked) {
      // Hodnota se píše jinde, tak klientovi řekneme kde a dovedeme ho tam.
      const kde = prvek("div", "", "kde-vyplnit");
      kde.id = `${id}-kde`;
      naplnKdeVyplnit(kde, produkt, moznost);
      const dvojice = prvek("div", "", "moznost-s-odkazem");
      dvojice.append(radek, kde);
      return [dvojice];
    }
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

  function naplnKdeVyplnit(kde, produkt, moznost) {
    const kVyplneni = produkt.varianty.filter((varianta) => poleVarianty(produkt, varianta).includes(moznost));
    if (!kVyplneni.length) {
      kde.replaceChildren(prvek("span", "Je v názvu níže", "napoveda"));
      return;
    }
    // Vede na první variantu, kde údaj ještě chybí.
    const cil = kVyplneni.find((varianta) => !varianta.texty[moznost.id]?.trim() && !varianta.vPodkladech[moznost.id]);
    kde.replaceChildren(
      tlacitko(cil ? "Vyplňte níže" : "Vyplněno níže", "pridat", () => {
        const pole = document.getElementById(idVarianty(produkt, cil || kVyplneni[0], moznost.id));
        pole.focus({ preventScroll: true });
        pole.closest(".otazka").scrollIntoView({ block: "center" });
      }),
    );
  }

  // Údaje, které klient dopíše sám, protože v seznamu chybí.
  function vykresliVlastni(produkt, skupina) {
    const obalVlastnich = prvek("div", "", "vlastni");
    const udaje = () => produkt.vlastni[skupina.id];
    udaje().forEach((udaj, i) => {
      const radek = prvek("div", "", "seznam-radek");
      const pole = prvek("input");
      pole.type = "text";
      pole.id = idPole(produkt, `vlastni-${udaj.klic}`);
      pole.value = udaj.text;
      pole.setAttribute("aria-label", `${skupina.vlastni.popisek} ${i + 1}`);
      pole.addEventListener("input", () => {
        udaj.text = pole.value;
        zmenaSpolecneho(produkt);
      });
      const odebrat = tlacitko("Odebrat", "vedlejsi maly", () => {
        produkt.vlastni[skupina.id] = udaje().filter((jiny) => jiny !== udaj);
        zmenaSpolecneho(produkt);
        prekresli(produkt);
        document.getElementById(idPole(produkt, `pridat-${skupina.id}`)).focus();
      });
      odebrat.setAttribute("aria-label", `Odebrat: ${skupina.vlastni.popisek} ${i + 1}`);
      radek.append(
        pripojNaseptavac(pole, () =>
          ostatni(produkt, true).filter((jiny) => jiny !== produkt).flatMap((jiny) => vlastniTexty(jiny, skupina)),
        ),
        odebrat,
      );
      obalVlastnich.append(radek);
    });
    const pridat = tlacitko(`+ ${skupina.vlastni.pridat}`, "pridat", () => {
      const udaj = { klic: novyKlic(), text: "" };
      udaje().push(udaj);
      zmenaSpolecneho(produkt);
      prekresli(produkt);
      document.getElementById(idPole(produkt, `vlastni-${udaj.klic}`)).focus();
    });
    pridat.id = idPole(produkt, `pridat-${skupina.id}`);
    obalVlastnich.append(pridat);
    return obalVlastnich;
  }

  function vykresliRozmer(produkt, varianta) {
    const id = idVarianty(produkt, varianta, "rozmerVolba");
    const skupina = prvek("fieldset", "", "otazka");
    skupina.setAttribute("aria-describedby", `${id}-chyba`);
    skupina.append(prvek("legend", `${VARIANTA.rozmerVolba.popisek}\u00a0*`, "popisek"));
    pridejPomoc(skupina, VARIANTA.rozmerVolba.pomoc, VARIANTA.rozmerVolba.popisek);
    skupina.append(vykresliChybu(id));
    const poleVolby = { konkretni: "rozmer", predstava: "predstava" }; // co se ukáže po zvolení
    for (const volba of ["konkretni", "predstava", "navrhnout"]) {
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
      if (poleVolby[volba] && policko.checked) {
        const doplneni = prvek("div", "", "doplneni");
        doplneni.append(vykresliPoleVarianty(produkt, varianta, poleVolby[volba], true));
        skupina.append(doplneni);
      }
    }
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
    for (const vlastnost of ROZMERY) varianta[vlastnost] = znama[vlastnost];
    zmenaSpolecneho(produkt);
    prekresli(produkt);
  }

  const stejnyNazev = (a, b) => a.nazev.trim() && bezDiakritiky(a.nazev) === bezDiakritiky(b.nazev);

  function vykresliVariantu(produkt, varianta) {
    const vic = vicVariant(produkt);
    const blok = prvek("div", "", "varianta");
    blok.id = idVarianty(produkt, varianta, "blok");
    blok.dataset.produkt = produkt.klic;
    blok.dataset.varianta = varianta.klic;
    blok.setAttribute("role", "group");

    // Záhlaví říká, o kterou variantu jde, i když jsou pod sebou vyplněné skoro stejně.
    const zahlavi = prvek("div", "", "varianta-zahlavi");
    const nadpis = prvek("h5", "", "varianta-nadpis");
    nadpis.id = idVarianty(produkt, varianta, "nadpis");
    nadpis.tabIndex = -1;
    naplnNadpisVarianty(nadpis, produkt, varianta);
    blok.setAttribute("aria-labelledby", nadpis.id);
    zahlavi.append(nadpis);
    if (vic) {
      const odebrat = tlacitko("Odebrat", "vedlejsi maly", () => {
        produkt.varianty = produkt.varianty.filter((jina) => jina !== varianta);
        zmenaSpolecneho(produkt);
        prekresli(produkt);
        document.getElementById(idPole(produkt, "pridat-variantu")).focus();
      });
      odebrat.setAttribute("aria-label", `Odebrat variantu ${produkt.varianty.indexOf(varianta) + 1}`);
      zahlavi.append(odebrat);
    }

    blok.append(
      zahlavi,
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
    if (vic) blok.append(vykresliPoleVarianty(produkt, varianta, "jinak", false));
    return blok;
  }

  function naplnNadpisVarianty(nadpis, produkt, varianta) {
    nadpis.replaceChildren(prvek("span", cisloVarianty(produkt, varianta), "varianta-cislo"));
    if (varianta.nazev.trim()) nadpis.append(" ", prvek("span", varianta.nazev.trim()));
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
          ROZMERY.some((vlastnost) => jina[vlastnost].trim() !== varianta[vlastnost].trim()),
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
            for (const vlastnost of ROZMERY) jina[vlastnost] = varianta[vlastnost];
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
      blok.append(prvek("legend", skupina.nazev, "popisek"));
      pridejPomoc(blok, skupina.pomoc, skupina.nazev);
      blok.append(prvek("p", skupina.napoveda, "napoveda"));
      blok.append(...skupina.moznosti.flatMap((moznost) => vykresliMoznost(produkt, moznost)), vykresliVlastni(produkt, skupina));
      telo.append(blok);
    }

    const varianty = prvek("div", "", "varianty otazka");
    varianty.append(prvek("h4", VARIANTA.nadpis, "popisek"));
    pridejPomoc(varianty, VARIANTA.pomoc, VARIANTA.nadpis);
    // Tlačítko je i nahoře, aby bylo vidět dřív, než klient začne vyplňovat.
    varianty.append(
      prvek("p", VARIANTA.napoveda, "napoveda"),
      tlacitko("+ Přidat variantu", "vedlejsi maly", () => pridejVariantu(produkt)),
    );
    varianty.append(...produkt.varianty.map((varianta) => vykresliVariantu(produkt, varianta)));

    const pridavani = prvek("div", "", "pridavani");
    const pridat = tlacitko("+ Přidat variantu", "vedlejsi maly", () => pridejVariantu(produkt));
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
        tlacitko(`+ ${znama.nazev.trim()}`, "pridat", () => pridejVariantu(produkt, znama)),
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
      tlacitko("Odebrat produkt", "vedlejsi maly", () => odeberPoPotvrzeni(produkt)),
    );
    telo.append(akce);
    return telo;
  }

  function odeberPoPotvrzeni(produkt) {
    if (!jePrazdny(produkt) && !confirm(`Opravdu odebrat „${jmeno(produkt)}“ i s variantami?`)) return;
    const nazev = jmeno(produkt);
    odeberProdukt(produkt);
    prekresliVse();
    aktualizujPocty();
    poZmene();
    oznameni.textContent = `Produkt „${nazev}“ je odebraný.`;
    tlacitkoPridat.focus();
  }

  function vykresliKartu(produkt) {
    const karta = prvek("div", "", "produkt");
    karta.id = idPole(produkt, "karta");
    karta.dataset.produkt = produkt.klic;
    const zahlavi = prvek("div", "", "produkt-zahlavi");
    const nadpis = prvek("h3");
    const hlavicka = tlacitko("", "produkt-hlavicka", () => prepni(produkt, !produkt.otevreny));
    hlavicka.id = idPole(produkt, "hlavicka");
    hlavicka.setAttribute("aria-expanded", String(produkt.otevreny));
    nadpis.append(hlavicka);
    naplnHlavicku(hlavicka, produkt);
    zahlavi.append(nadpis);
    if (produkty.length > 1) {
      const odebrat = tlacitko("Odebrat", "produkt-odebrat", () => odeberPoPotvrzeni(produkt));
      odebrat.setAttribute("aria-label", `Odebrat produkt ${jmeno(produkt)}`);
      zahlavi.append(odebrat);
    }
    karta.append(zahlavi);
    if (produkt.otevreny) karta.append(vykresliTelo(produkt));
    return karta;
  }

  function naplnHlavicku(hlavicka, produkt) {
    const nedodano = chybi(produkt);
    const dalsi = nedodano.length > 2 ? ` a další (${nedodano.length - 2})` : "";
    hlavicka.replaceChildren(prvek("strong", jmeno(produkt)));
    // Název varianty nejde splést s názvem produktu: je před ním číslo a slovo Varianty.
    if (vicVariant(produkt) || produkt.varianty[0].nazev.trim()) {
      const prehled = prvek("span", vicVariant(produkt) ? "Varianty: " : "Varianta: ", "produkt-varianty");
      produkt.varianty.forEach((varianta, i) => {
        prehled.append(prvek("span", `${i + 1}. ${varianta.nazev.trim() || "bez názvu"}`, "stitek"), " ");
      });
      hlavicka.append(prehled);
    }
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
    for (const varianta of produkt.varianty) {
      const nadpis = document.getElementById(idVarianty(produkt, varianta, "nadpis"));
      if (nadpis) naplnNadpisVarianty(nadpis, produkt, varianta);
    }
    for (const moznost of uVarianty) {
      const kde = document.getElementById(`${idPole(produkt, moznost.id)}-kde`);
      if (kde) naplnKdeVyplnit(kde, produkt, moznost);
    }
  }

  function aktualizujPocty() {
    pocty.textContent = `Celkem ${sklonuj(produkty.length, "produkt", "produkty", "produktů")}, ${sklonuj(pocetEtiket(), "etiketa", "etikety", "etiket")}`;
    vykresliMapu();
  }

  // --- Přehled produktů, který klientovi pořád ukazuje, kde je ---
  // Na počítači je vedle formuláře, na mobilu jako lišta nahoře, která se rozbalí.

  const mapa = prvek("nav", "", "mapa");
  mapa.setAttribute("aria-label", "Přehled produktů");
  const mapaPrepinac = tlacitko("", "mapa-prepinac", () => rozbalMapu(mapaSeznam.classList.contains("sbaleny")));
  const mapaSeznam = prvek("ul", "", "mapa-seznam sbaleny");
  mapaSeznam.id = `${otazka.id}-mapa`;
  mapaPrepinac.setAttribute("aria-controls", mapaSeznam.id);
  const mapaObsah = prvek("div", "", "mapa-obsah");
  mapaObsah.append(mapaPrepinac, mapaSeznam);
  mapa.append(mapaObsah);
  rozbalMapu(false);

  let misto = { produkt: null, varianta: null }; // klíče toho, na co se klient dívá

  function rozbalMapu(rozbalit) {
    mapaSeznam.classList.toggle("sbaleny", !rozbalit);
    mapaPrepinac.setAttribute("aria-expanded", String(rozbalit));
  }

  function vykresliMapu() {
    // S jedním produktem a jednou variantou není co hledat.
    mapa.hidden = pocetEtiket() < 2;
    mapaSeznam.replaceChildren(
      ...produkty.map((produkt, i) => {
        const polozka = prvek("li");
        const odkaz = tlacitko(`${i + 1}. ${jmeno(produkt)}`, "mapa-produkt", () => skocNa(produkt));
        odkaz.dataset.produkt = produkt.klic;
        polozka.append(odkaz);
        const podseznam = prvek("ul");
        for (const varianta of produkt.varianty) {
          const radek = prvek("li");
          const nazev = [cisloVarianty(produkt, varianta), varianta.nazev.trim()].filter(Boolean).join(": ");
          const odkazVarianty = tlacitko(nazev, "mapa-varianta", () => skocNa(produkt, varianta));
          odkazVarianty.dataset.produkt = produkt.klic;
          odkazVarianty.dataset.varianta = varianta.klic;
          radek.append(odkazVarianty);
          podseznam.append(radek);
        }
        polozka.append(podseznam);
        return polozka;
      }),
    );
    zvyrazniMisto();
  }

  function skocNa(produkt, varianta) {
    rozbalMapu(false);
    if (!produkt.otevreny) {
      produkt.otevreny = true;
      prekresli(produkt);
      poZmene();
    }
    const cil = varianta ? idVarianty(produkt, varianta, "blok") : idPole(produkt, "karta");
    const zamerit = varianta ? idVarianty(produkt, varianta, "nadpis") : idPole(produkt, "hlavicka");
    document.getElementById(zamerit).focus({ preventScroll: true });
    document.getElementById(cil).scrollIntoView({ block: "start" });
  }

  // Místo určuje pole, které klient vyplňuje. Když ho odscrolloval, tak to, co je nahoře na obrazovce.
  function zjistiMisto() {
    if (mapa.hidden || !obal.offsetParent) return;
    const cara = innerHeight / 3;
    const videt = (prvekStranky) => {
      const { top, bottom } = prvekStranky.getBoundingClientRect();
      return bottom > 0 && top < innerHeight;
    };
    const pole = document.activeElement;
    const zPole = karty.contains(pole) && videt(pole) ? pole.closest("[data-varianta], [data-produkt]") : null;
    const nad = [...karty.querySelectorAll("[data-produkt]")].filter((blok) => blok.getBoundingClientRect().top <= cara);
    const blok = zPole || nad.at(-1) || karty.firstElementChild;
    misto = { produkt: blok.dataset.produkt, varianta: blok.dataset.varianta || null };
    zvyrazniMisto();
  }

  function zvyrazniMisto() {
    const produkt = najdiProdukt(misto.produkt) || produkty[0];
    const varianta = produkt.varianty.find(({ klic }) => klic === misto.varianta);
    for (const odkaz of mapaSeznam.querySelectorAll("button")) {
      const tady = odkaz.dataset.varianta
        ? odkaz.dataset.produkt === produkt.klic && odkaz.dataset.varianta === varianta?.klic
        : odkaz.dataset.produkt === produkt.klic;
      if (tady) odkaz.setAttribute("aria-current", "true");
      else odkaz.removeAttribute("aria-current");
    }
    // Varianty ukazujeme jen u produktu, na který se klient dívá, jinak by byl seznam nepřehledný.
    [...mapaSeznam.children].forEach((polozka, i) => {
      polozka.lastElementChild.hidden = produkty[i] !== produkt;
    });
    mapaPrepinac.replaceChildren(
      prvek("span", `Produkt ${produkty.indexOf(produkt) + 1} z ${produkty.length}`, "mapa-poradi"),
      prvek("strong", jmeno(produkt)),
    );
    if (varianta) {
      mapaPrepinac.append(
        prvek("span", [cisloVarianty(produkt, varianta), varianta.nazev.trim()].filter(Boolean).join(": "), "mapa-poradi"),
      );
    }
  }

  let cekaMisto = false;
  function naplanujMisto() {
    if (cekaMisto) return;
    cekaMisto = true;
    requestAnimationFrame(() => {
      cekaMisto = false;
      zjistiMisto();
    });
  }
  window.addEventListener("scroll", naplanujMisto, { passive: true });
  karty.addEventListener("focusin", naplanujMisto);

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
    oznameni.textContent = "";
    prekresliVse();
    zmena(produkt);
    document.getElementById(idPole(produkt, "karta")).scrollIntoView({ block: "start" });
    document.getElementById(idPole(produkt, "co")).focus({ preventScroll: true });
  });

  // Víc produktů najednou: řádky se dvěma poli, do kterých jde vložit i celý sloupec z tabulky.
  const hromadne = prvek("div", "", "hromadne-pridani");
  const otevriSeznam = tlacitko("+ Přidat víc produktů najednou", "vedlejsi", () => ukazSeznam(panelSeznamu.hidden));
  otevriSeznam.setAttribute("aria-controls", `${otazka.id}-seznam`);
  const panelSeznamu = prvek("div", "", "hromadne-panel otazka");
  panelSeznamu.id = `${otazka.id}-seznam`;
  panelSeznamu.setAttribute("role", "group");
  const nadpisSeznamu = prvek("h3", "Každý řádek je jeden produkt", "popisek");
  nadpisSeznamu.id = `${otazka.id}-seznam-nadpis`;
  panelSeznamu.setAttribute("aria-labelledby", nadpisSeznamu.id);
  const radkySeznamu = prvek("div", "", "hromadne-radky");
  const chybaSeznamu = prvek("p", "", "chyba");
  chybaSeznamu.setAttribute("role", "alert");
  panelSeznamu.append(nadpisSeznamu);
  pridejPomoc(
    panelSeznamu,
    "Do prvního pole napište, co to je. Druhé pole vyplňte, jen když už znáte přesný název na etiketě. Když máte seznam v Excelu, zkopírujte ho a vložte do prvního pole, řádky se vyplní samy.",
    "Přidat víc produktů najednou",
  );
  panelSeznamu.append(
    prvek("p", "Seznam z tabulky můžete zkopírovat a vložit celý do prvního pole.", "napoveda"),
    radkySeznamu,
    tlacitko("+ Další řádek", "pridat", () => pridejRadek().focus()),
    chybaSeznamu,
    tlacitko("Přidat tyto produkty", "vedlejsi maly", vlozSeznam),
  );
  hromadne.append(otevriSeznam, panelSeznamu);

  function pridejRadek() {
    const poradi = radkySeznamu.children.length + 1;
    const radek = prvek("div", "", "hromadne-radek");
    radek.append(prvek("span", String(poradi), "hromadne-cislo"));
    for (const [vlastnost, popis] of [["co", "Co to je?"], ["nazev", "Přesný název (nepovinné)"]]) {
      const popisek = prvek("label");
      const pole = prvek("input");
      pole.type = "text";
      pole.dataset.vlastnost = vlastnost;
      pole.setAttribute("aria-label", `${popis}, řádek ${poradi}`);
      popisek.append(prvek("span", popis), pole);
      radek.append(popisek);
    }
    radkySeznamu.append(radek);
    return radek.querySelector("input");
  }

  function ukazSeznam(otevrit) {
    panelSeznamu.hidden = !otevrit;
    otevriSeznam.setAttribute("aria-expanded", String(otevrit));
    chybaSeznamu.textContent = "";
    if (!otevrit) return;
    radkySeznamu.replaceChildren();
    for (let i = 0; i < 3; i++) pridejRadek();
    radkySeznamu.querySelector("input").focus();
  }

  // Vložený seznam rozdělíme do řádků a sloupců.
  radkySeznamu.addEventListener("paste", (udalost) => {
    const text = udalost.clipboardData.getData("text").replace(/\r/g, "").replace(/\n+$/, "");
    if (!/[\n\t]/.test(text)) return;
    udalost.preventDefault();
    const zacatek = [...radkySeznamu.children].indexOf(udalost.target.closest(".hromadne-radek"));
    const sloupec = udalost.target.dataset.vlastnost === "nazev" ? 1 : 0;
    const vlozene = text.split("\n").filter((radek) => radek.trim());
    vlozene.forEach((radek, i) => {
      while (radkySeznamu.children.length <= zacatek + i) pridejRadek();
      const pole = radkySeznamu.children[zacatek + i].querySelectorAll("input");
      radek.split("\t").slice(0, 2 - sloupec).forEach((bunka, k) => {
        pole[sloupec + k].value = bunka.trim();
      });
    });
  });

  function vlozSeznam() {
    const nove = [...radkySeznamu.children]
      .map((radek) => [...radek.querySelectorAll("input")].map((pole) => pole.value.trim()))
      .filter(([co, nazev]) => co || nazev);
    if (!nove.length) {
      chybaSeznamu.textContent = "Napište prosím aspoň jeden produkt.";
      radkySeznamu.querySelector("input").focus();
      return;
    }
    const pridane = nove.map(([co, nazev], i) => {
      const prvni = produkty[0];
      if (i === 0 && produkty.length === 1 && jePrazdny(prvni)) return Object.assign(prvni, { co, nazev });
      return pridejProdukt({ co, nazev, otevreny: false });
    });
    chyby.clear();
    ukazSeznam(false);
    prekresliVse();
    zmena(pridane[0]);
    oznameni.textContent =
      `Přidáno: ${sklonuj(pridane.length, "produkt", "produkty", "produktů")} (${pridane.map(jmeno).join(", ")}). ` +
      (pridane[0] === produkty[0]
        ? "Vyplňte první, ostatní od něj převezmou společné údaje."
        : "Najdete je na konci seznamu, společné údaje už mají převzaté.");
    document.getElementById(idPole(pridane[0], "hlavicka")).focus({ preventScroll: true });
    oznameni.scrollIntoView({ block: "start" });
  }

  panelSeznamu.hidden = true;
  otevriSeznam.setAttribute("aria-expanded", "false");

  obal.append(hromadne, oznameni, mapa, karty, pocty, tlacitkoPridat);

  // Enter v poli nemá odeslat celý formulář.
  obal.addEventListener("keydown", (udalost) => {
    if (udalost.key === "Enter" && udalost.target.matches("input")) udalost.preventDefault();
  });

  // --- Výstup do souhrnu a briefu ---

  function popisProduktu(produkt, i) {
    const radky = [`${i + 1}. ${jmeno(produkt)}${produkt.nazev.trim() && produkt.co.trim() ? ` (${produkt.co.trim()})` : ""}`];
    const obsah = moznosti.filter((moznost) => zaskrtnuto(produkt, moznost) && !moznost.necham);
    if (obsah.length) radky.push(`   Na etiketě: ${obsah.map((moznost) => naMale(moznost.text)).join(", ")}`);
    const vlastni = otazka.obsah.flatMap((skupina) => vlastniTexty(produkt, skupina)).filter(Boolean);
    if (vlastni.length) radky.push(`   Klient přidal: ${vlastni.join("; ")}`);
    for (const moznost of obsah) {
      if (!moznost.pole) continue;
      const text = [produkt.texty[moznost.id]?.trim(), produkt.vPodkladech[moznost.id] && "je v podkladech"];
      if (text.some(Boolean)) radky.push(`   ${moznost.pole.popisek}: ${text.filter(Boolean).join(", ")}`);
    }
    for (const varianta of produkt.varianty) {
      const udaje = [
        varianta.obal.trim(),
        {
          konkretni: `rozměr ${varianta.rozmer.trim()}`,
          predstava: `rozměr podle představy: ${varianta.predstava.trim()}`,
        }[varianta.rozmerVolba] || "rozměr navrhnout",
        ...poleVarianty(produkt, varianta).map((moznost) => {
          const text = varianta.texty[moznost.id]?.trim() || (varianta.vPodkladech[moznost.id] ? "je v podkladech" : "");
          return text && `${naMale(moznost.text)} ${text}`;
        }),
        varianta.jinak.trim() && produkt.varianty.length > 1 && `jinak: ${varianta.jinak.trim()}`,
      ].filter(Boolean);
      const nazev = varianta.nazev.trim();
      const oznaceni = vicVariant(produkt) ? cisloVarianty(produkt, varianta) + (nazev ? ` (${nazev})` : "") : nazev;
      radky.push(`   – ${[oznaceni, udaje.join("; ")].filter(Boolean).join(": ")}`);
    }
    return radky.join("\n");
  }

  function precti() {
    if (produkty.every(jePrazdny)) return { hodnota: "" };

    // Stejné rozměry k návrhu spojíme, ať se u každého produktu neopakují.
    const navrhnout = new Map();
    for (const produkt of produkty) {
      for (const varianta of produkt.varianty) {
        if (varianta.rozmerVolba === "konkretni") continue;
        const predstava = varianta.rozmerVolba === "predstava" && `představa klienta: ${varianta.predstava.trim()}`;
        const klic = [varianta.nazev.trim(), varianta.obal.trim(), predstava].filter(Boolean).join(", ");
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
        if (vicVariant(produkt) && !varianta.nazev.trim()) chybne("nazev", "Pojmenujte prosím variantu.");
        if (!varianta.obal.trim()) chybne("obal", "Napište prosím, na čem etiketa bude.");
        if (!varianta.rozmerVolba) chybne("rozmerVolba", "Vyberte prosím jednu možnost.");
        if (varianta.rozmerVolba === "konkretni" && !varianta.rozmer.trim()) chybne("rozmer", "Napište prosím rozměr.");
        if (varianta.rozmerVolba === "predstava" && !varianta.predstava.trim()) chybne("predstava", "Popište prosím svou představu.");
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
