// Našeptávání: pod polem nabídne hodnoty, které už klient napsal jinde.
//
// Kliknutí, Enter nebo Tab doplní zvýrazněný návrh. Bez zvýraznění Tab jen přejde na další pole,
// aby se odpověď nezměnila omylem. Šipky vybírají, Escape nabídku zavře.

const bezDiakritiky = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

// dejNavrhy vrací seznam textů, poVyberu(text) se zavolá po doplnění návrhu.
// Vrací obal, do kterého se pole vložilo.
function pripojNaseptavac(pole, dejNavrhy, poVyberu = () => {}) {
  const obal = prvek("div", "", "naseptavac");
  const nabidka = prvek("ul", "", "nabidka");
  nabidka.id = pole.id + "-nabidka";
  nabidka.setAttribute("role", "listbox");
  nabidka.setAttribute("aria-label", "Už jste napsali");
  nabidka.hidden = true;
  obal.append(pole, nabidka);

  const viceRadku = pole.tagName === "TEXTAREA";
  pole.autocomplete = "off";
  if (!viceRadku) {
    pole.setAttribute("role", "combobox");
    pole.setAttribute("aria-autocomplete", "list");
    pole.setAttribute("aria-expanded", "false");
  }
  pole.setAttribute("aria-controls", nabidka.id);

  let navrhy = [];
  let vybrany = -1;
  let doplnuje = false;

  function zvyrazni(poradi) {
    vybrany = poradi;
    [...nabidka.children].forEach((polozka, i) => polozka.setAttribute("aria-selected", String(i === poradi)));
    if (poradi >= 0) {
      pole.setAttribute("aria-activedescendant", nabidka.children[poradi].id);
      nabidka.children[poradi].scrollIntoView({ block: "nearest" });
    } else {
      pole.removeAttribute("aria-activedescendant");
    }
  }

  function zavri() {
    nabidka.hidden = true;
    zvyrazni(-1);
    if (!viceRadku) pole.setAttribute("aria-expanded", "false");
  }

  function otevri() {
    const psano = bezDiakritiky(pole.value);
    // U delších textů nabízíme jen do prázdného pole, ať nabídka neruší při psaní.
    if (viceRadku && psano) return zavri();
    const ruzne = [...new Set(dejNavrhy().map((text) => text.trim()).filter(Boolean))];
    navrhy = ruzne
      .filter((text) => text !== pole.value.trim() && bezDiakritiky(text).includes(psano))
      .sort((a, b) => bezDiakritiky(b).startsWith(psano) - bezDiakritiky(a).startsWith(psano))
      .slice(0, 6);
    if (!navrhy.length) return zavri();

    nabidka.replaceChildren(
      ...navrhy.map((text, i) => {
        const polozka = prvek("li", text);
        polozka.id = `${nabidka.id}-${i}`;
        polozka.setAttribute("role", "option");
        // mousedown, aby pole neztratilo zaměření dřív, než se návrh doplní
        polozka.addEventListener("mousedown", (udalost) => udalost.preventDefault());
        polozka.addEventListener("click", () => dopln(i));
        return polozka;
      }),
    );
    nabidka.hidden = false;
    if (!viceRadku) pole.setAttribute("aria-expanded", "true");
    // První návrh zvýrazníme, jen když pokračuje v tom, co klient píše, a není to už celá známá hodnota.
    const znama = ruzne.some((text) => bezDiakritiky(text) === psano);
    zvyrazni(psano.length >= 2 && !znama && bezDiakritiky(navrhy[0]).startsWith(psano) ? 0 : -1);
  }

  function dopln(poradi) {
    const text = navrhy[poradi];
    doplnuje = true;
    pole.value = text;
    pole.dispatchEvent(new Event("input", { bubbles: true }));
    doplnuje = false;
    zavri();
    poVyberu(text);
  }

  pole.addEventListener("focus", otevri);
  pole.addEventListener("click", () => nabidka.hidden && otevri());
  pole.addEventListener("input", () => doplnuje || otevri());
  pole.addEventListener("blur", zavri);
  pole.addEventListener("keydown", (udalost) => {
    if (nabidka.hidden) return;
    const pocet = navrhy.length;
    if (udalost.key === "ArrowDown") zvyrazni((vybrany + 1) % pocet);
    else if (udalost.key === "ArrowUp") zvyrazni(vybrany <= 0 ? pocet - 1 : vybrany - 1);
    else if (udalost.key === "Escape") zavri();
    else if (udalost.key === "Enter" && vybrany >= 0) dopln(vybrany);
    else {
      if (udalost.key === "Tab" && vybrany >= 0) dopln(vybrany);
      return; // Tab přejde na další pole jako obvykle
    }
    udalost.preventDefault();
  });

  return obal;
}
