// Odešle brief přes službu Forminit, ta ho pošle designérovi e-mailem.
// Kdybychom službu měnili, stačí upravit tenhle soubor (a její název v index.html).

// ID formuláře z Forminitu. Není tajné. API klíč ani heslo sem nepatří.
// Když je prázdné, dotazník odeslání nenabízí.
const ID_FORMULARE = "6x97w5u78o7";

const CASOVY_LIMIT = 30000; // 30 sekund

// Když se odeslání nepovede, vyhodí chybu.
async function odesliBrief({ jmeno, email, predmet, oddily }) {
  const text = (name, value) => ({ type: "text", name, value });

  const odpoved = await fetch(`https://forminit.com/f/${ID_FORMULARE}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      blocks: [
        { type: "sender", properties: { email, fullName: jmeno.slice(0, 240) } },
        text("predmet", predmet),
        ...oddily.map((oddil) => text(oddil.id, oddil.text)),
      ],
    }),
    signal: AbortSignal.timeout(CASOVY_LIMIT),
  });

  const vysledek = await odpoved.json();
  if (!odpoved.ok || !vysledek.success) {
    throw new Error(vysledek.message || `Forminit vrátil chybu ${odpoved.status}`);
  }
}
