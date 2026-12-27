# Dotazník pro zakázky

Webový dotazník pro klienty UX/grafického designéra. Co stavíme a co ne, je v SPEC.md. Přečti ho před každou změnou funkcí nebo otázek.

## Spolupráce

- Komunikuj česky. Uživatel je designér, ne programátor, a na projektu se učí: nové pojmy a kroky krátce vysvětli.
- Postupuj po malých krocích, které jde hned vyzkoušet v prohlížeči.
- Když se změní rozhodnutí o zadání, uprav i SPEC.md.

## Technická pravidla

- Čisté HTML, CSS a JavaScript. Bez frameworků, npm a sestavování.
- Otázky drž v samostatném datovém souboru, odděleně od logiky, aby šel snadno přidat další typ zakázky.
- Barvy, písma a rozestupy definuj jen jako CSS proměnné na jednom místě. Pravidla vzhledu jsou v [DESIGN.md](DESIGN.md).
- Navrhuj nejdřív pro mobil. Formulář musí jít ovládat klávesnicí a mít popisky pro čtečky.
- Texty pro klienty: vykání, bez odborných výrazů, nebo s nápovědou.

## Práce na UI

- Při každé práci na UI používej skill `frontend-design`. Pravidla v DESIGN.md mají před ním přednost.
- Po každé úpravě UI udělej přes Playwright MCP screenshot na šířce 375 a 1440 px, porovnej ho s DESIGN.md, vypiš chyby, oprav je a vyfoť znovu. Neříkej, že je hotovo, dokud jsi výsledek neviděl.

## Git

- Na začátku práce spusť `git pull`, na konci zkontroluj, že je všechno commitnuté a pushnuté.
- Commituj a pushuj pravidelně, bez ptaní. Zprávy commitů piš česky a stručně.
- Necommituj přímo do `main`. Každou novou funkci dělej ve vlastní větvi `feature/nazev`, založené z `develop`.
- Hotovou funkci mergni do `develop`. Do `main` mergni `develop`, až bude hotová větší část (například MVP).
- Do repozitáře nikdy nepatří odpovědi klientů, hesla ani klíče. Pro testy používej vymyšlené údaje.
