# SPEC: Dotazník pro zakázky

Stav: MVP zveřejněné, čtvrtá verze otázek, upravená po druhém testování

## Problém

Na začátku práce designér často nezná všechny specifikace a musí se klienta doptávat.

Dotazník řeší jen tohle. Cenovou nabídku ani fakturaci neřeší, ty se dělají zvlášť.

## Cíl

Klient dostane odkaz, vyplní dotazník a designérovi přijde e-mailem strukturovaný brief se vším, co k návrhu potřebuje.

Funguje to, když:

- z briefu jde začít navrhovat bez dalšího doptávání,
- je jasné, co ještě chybí a na co se klienta doptat,
- dotazník zvládne vyplnit člověk, který nerozumí designu ani tisku.

## Rozsah

**Umí:**

- vybrat na začátku typ projektu, podle něj se zobrazí otázky (zatím design etikety a branding, další přibudou),
- fungovat na mobilu i počítači, v češtině,
- zobrazovat otázky po částech, s možností vrátit se zpět,
- ukazovat doplňující otázky, jen když jsou potřeba, a přidávat další řádky tlačítkem +,
- možnost „Nechám na vás“ tam, kde může rozhodnout designér („Nevím“ se nepoužívá),
- u každé otázky nápověda pod otazníkem, která říká, co přesně udělat (najetí myší, kliknutí nebo klávesnice),
- plán termínů s koly připomínek v kalendáři,
- souhrn odpovědí ke kontrole před odesláním,
- odeslání briefu e-mailem.

**Zatím ne:**

- weby a jiné typy zakázek,
- nahrávání souborů (klient vloží odkaz na úložiště nebo soubory pošle e-mailem),
- přihlašování, databáze a přehled zakázek,
- fakturační údaje, rozpočet, výpočet ceny a jiné jazyky.

## Otázky

Přesné znění je v `otazky.js`. Ptáme se jen na to, co se nedá odvodit nebo zjistit jinak než od klienta.

### Společné části

**Kontakt:** jméno a e-mail každého, kdo návrhy schvaluje.

**Podklady a poznámky** (na konci): seznam podkladů, o které designér žádá (logo, brand manuál, moodboard, fotky, texty a další podle typu projektu). Klient zaškrtne, co má. Předání ideálně odkaz na Disk Google nebo podobné úložiště, jinak odpověď na e-mail, ve kterém dotazník přišel. Pak volné pole na speciální požadavky.

**Termíny**

- Klient v kalendáři vybere, kdy má být hotovo. Tři kola připomínek se navrhnou sama, vždy po týdnu, a jdou posunout.
- Mezi termíny je nejméně týden, první kolo je nejdřív za týden. Nejkratší termín je tedy za 4 týdny.
- Každé datum jde vybrat v kalendáři, nebo napsat ručně. Kalendář zůstává na jednom místě, i když klient přepíná mezi koly.
- Kdo spěchá, vybere ve stejném kalendáři konkrétní den a zvlášť napíše důvod. Kdo termín nemá, nechá ho na designérovi.

### Design etikety

1. Kontakt
2. Společné pro všechny etikety: výrobce nebo prodejce, web a sociální sítě (ano/ne, případně které a s odkazem), podoba výsledného souboru
3. Produkty
4. Termíny
5. Podklady a poznámky

**Karta produktu**

- Co to je (obyčejný popis) a zvlášť přesný název na etiketě.
- Povinné a běžné údaje: zaškrtávací políčka, nic není zaškrtnuté předem. Co se vyplňuje až u varianty (objem, čárový kód), má u políčka odkaz na to místo. Co chybí, klient přidá tlačítkem. Za povinné údaje odpovídá klient.
- Další prvky: jen logo, „Další prvky nechám na vás“ a vlastní prvky přidané tlačítkem. Delší nabídka svádí zaškrtnout všechno.
- Varianty, třeba velikosti nebo speciální edice. Jsou očíslované (Varianta 1, Varianta 2). Každá má obal a rozměr (konkrétní, přibližná představa, nebo ho navrhne designér), případně čárový kód a co je na ní jinak. Jedna varianta je jedna etiketa.
- U textů jde zvolit „Je v podkladech“.

**Méně psaní u víc produktů**

- Další produkt přebírá políčka a varianty z předchozího, dokud v něm klient něco z toho nezmění. Složení, čárové kódy a jiné jedinečné texty se nepřebírají nikdy.
- Našeptávání nabízí hodnoty, které klient napsal u stejného pole jinde. Čárový kód se nenašeptává.
- Víc produktů jde přidat najednou, po řádcích nebo vložením z tabulky.
- Přehled produktů ukazuje, na který produkt a variantu se klient dívá: na počítači vedle formuláře, na mobilu jako lišta nahoře.
- Opravený obal a rozměr jde použít u všech stejně pojmenovaných variant.

Chybějící texty odeslání nebrání, karta i brief na ně upozorní.

### Branding

Designér ho vyplňuje osobně s klientem na schůzce. Patří sem všechno o charakteru a náladě značky, v dotazníku na etikety to není. Proto je většina otázek otevřená a nepovinná.

1. Kontakt
2. O značce
3. Zákazníci a konkurence
4. Osobnost značky
5. Vzhled
6. Co má vzniknout
7. Termíny
8. Podklady a poznámky

## Výsledný brief

Předmět: `Brief: [typ projektu] – [kdo schvaluje] – [termín]`

1. **Shrnutí:** kdo schvaluje, počet produktů a etiket nebo značka, termín
2. **Co je dané:** konkrétní odpovědi
3. **Produkty:** každý produkt s obsahem etikety a variantami (jen u etiket)
4. **Co mám domyslet:** odpovědi „Nechám na vás“ a rozměry k návrhu
5. **Co je potřeba zjistit:** nevyplněné otázky, u produktů po jednotlivých produktech
6. **Podklady:** odkazy, nebo že je klient pošle e-mailem

## Technické řešení

- Statická stránka v HTML, CSS a JavaScriptu, bez instalace dalších nástrojů.
- Zveřejnění přes GitHub Pages z větve `main` na adrese dotaznik.kobrledesign.cz. U bezplatného účtu to vyžaduje veřejný repozitář.
- Odesílání přes formulářovou službu Forminit, tarif zdarma. Vlastní předmět e-mailu umí jen placený tarif, proto je předmět zatím na začátku briefu.
- Když odeslání selže, odpovědi se neztratí a klient si brief může zkopírovat.
- Rozepsané odpovědi se ukládají jen v prohlížeči klienta, takže se k nim může vrátit později. Zmizí po odeslání, po 30 dnech nebo když je klient smaže.

## Osobní údaje

- Odpovědi klientů se nikdy neukládají do repozitáře. Pro testy se používají vymyšlené údaje.
- U odeslání je informace, kdo údaje dostane, k čemu slouží a přes jakou službu projdou.

## Rozhodnuto

- Dotazník klientům vyká.
- Na rozpočet, cenu ani fakturaci se neptáme.
- Briefy odesílá Forminit. Zkušební brief dorazil a je čitelný.
- Pravidla vzhledu jsou v DESIGN.md.
- U potravin se ptáme na toho, pod čím jménem se produkt prodává (jméno nebo název firmy a adresa, podle nařízení EU 1169/2011). Dotazník nenahrazuje právní kontrolu etikety.

## Otevřené otázky

Žádné.
