# SPEC: Dotazník pro zakázky

Stav: MVP zveřejněné, druhá verze otázek podle typu projektu · 26. 12. 2026

## Problém

Na začátku zakázky se nezjistí všechny důležité informace. Následuje dopisování a schůzky navíc. Klient přitom některé věci neví a nikdo mu neřekne, že to nevadí nebo koho se má zeptat.

## Cíl

Klient po prvním kontaktu dostane odkaz, za zhruba 10 minut vyplní dotazník a designérovi přijde e-mailem strukturovaný brief.

Funguje to, když:

- z briefu jde připravit nabídka bez dalšího zjišťování základních údajů,
- je jasné, co ještě chybí a na co se klienta doptat,
- dotazník zvládne vyplnit člověk, který nerozumí designu ani tisku.

## Rozsah

**Umí:**

- vybrat na začátku typ projektu, podle něj se zobrazí otázky (zatím design etikety a branding, další přibudou),
- fungovat na mobilu i počítači, v češtině,
- zobrazovat otázky po částech, s možností vrátit se zpět,
- ukazovat doplňující otázky, jen když jsou potřeba, a přidávat další řádky tlačítkem +,
- možnost „Nechám na vás“ tam, kde může rozhodnout designér („Nevím“ se nepoužívá),
- plán termínů s koly připomínek v kalendáři,
- souhrn odpovědí ke kontrole před odesláním,
- odeslání briefu e-mailem.

**Zatím ne:**

- weby a jiné typy zakázek,
- nahrávání souborů (klient vloží odkaz na úložiště nebo soubory pošle e-mailem),
- přihlašování, databáze a přehled zakázek,
- otázku na rozpočet, výpočet ceny a jiné jazyky.

## Otázky

Přesné znění je v `otazky.js`. Ptáme se jen na to, co se nedá odvodit nebo zjistit jinak než od klienta.

### Společné části

**Kontakt a fakturace**

- Na koho vystavit fakturu: česká firma nebo instituce (název a IČO, sídlo a DIČ dohledá designér v registru), zahraniční firma (název, registrační číslo a DIČ, adresa), soukromá osoba (jméno a adresa).
- E-maily pro návrhy, jde jich přidat víc.
- E-maily pro fakturu: stejné jako pro návrhy, nebo jiné.

**Podklady:** ideálně odkaz na Disk Google nebo podobné úložiště, jinak odpověď na e-mail, ve kterém dotazník přišel.

**Termíny**

- Klient v kalendáři vybere, kdy má být hotovo. Tři kola připomínek se navrhnou sama, vždy po týdnu, a jdou posunout.
- Mezi termíny je nejméně týden, první kolo je nejdřív za týden. Nejkratší termín je tedy za 4 týdny.
- Dá se konečný termín posunout? Když ne, na co je navázaný.
- Kdo spěchá, napíše termín a důvod. Kdo termín nemá, nechá ho na designérovi.

### Design etikety

1. Kontakt a fakturace
2. Technické specifikace: produkty a varianty, obal (ideálně odkaz na konkrétní typ u dodavatele), velikost (pevná, nebo podle čeho se odvíjí), podoba výsledného souboru (PDF s přesahem 3 mm a ořezovými značkami, nebo podle požadavků tiskárny)
3. Obsah etikety: povinné údaje, další prvky, podklady. Za povinné údaje odpovídá klient.
4. Termíny

Neptáme se na tiskárnu, počet kusů, materiál, prostředí, cílovou skupinu ani vzhled.

### Branding

Designér ho vyplňuje osobně s klientem na schůzce, proto je většina otázek otevřená a nepovinná.

1. Kontakt a fakturace
2. O značce
3. Zákazníci a konkurence
4. Osobnost značky
5. Vzhled
6. Co má vzniknout, včetně podkladů
7. Termíny

## Výsledný brief

Předmět: `Brief: [typ projektu] – [zákazník] – [termín]`

1. **Shrnutí:** zákazník a fakturační údaje, e-maily, produkt nebo značka, termín
2. **Co je dané:** konkrétní odpovědi
3. **Co mám domyslet:** odpovědi „Nechám na vás“
4. **Co je potřeba zjistit:** nevyplněné otázky
5. **Podklady:** odkazy, nebo že je klient pošle e-mailem

## Technické řešení

- Statická stránka v HTML, CSS a JavaScriptu, bez instalace dalších nástrojů.
- Zveřejnění přes GitHub Pages z větve `main` na adrese dotaznik.kobrledesign.cz. U bezplatného účtu to vyžaduje veřejný repozitář.
- Odesílání přes formulářovou službu Forminit, tarif zdarma. Vlastní předmět e-mailu umí jen placený tarif, proto je předmět zatím na začátku briefu.
- Když odeslání selže, odpovědi se neztratí a klient si brief může zkopírovat.
- Rozepsané odpovědi přežijí obnovení stránky. Drží se jen v otevřené kartě prohlížeče a po zavření karty nebo odeslání zmizí.

## Osobní údaje

- Odpovědi klientů se nikdy neukládají do repozitáře. Pro testy se používají vymyšlené údaje.
- U odeslání je informace, kdo údaje dostane, k čemu slouží a přes jakou službu projdou.

## Rozhodnuto

- Dotazník klientům vyká.
- Na rozpočet se v první verzi neptáme.
- Briefy odesílá Forminit. Zkušební brief dorazil a je čitelný.
- Vzhled je zatím neutrální. Vlastní styl přijde později, proto budou barvy, písma a rozestupy na jednom místě v CSS.

## Otevřené otázky

Žádné.
