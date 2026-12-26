# SPEC: Dotazník pro zakázky

Stav: schváleno pro MVP, otázky doladíme po testování · 25. 12. 2026

## Problém

Na začátku zakázky se nezjistí všechny důležité informace. Následuje dopisování a schůzky navíc. Klient přitom některé věci neví a nikdo mu neřekne, že to nevadí nebo koho se má zeptat.

## Cíl

Klient po prvním kontaktu dostane odkaz, za zhruba 10 minut vyplní dotazník a designérovi přijde e-mailem strukturovaný brief.

Funguje to, když:

- z briefu jde připravit nabídka bez dalšího zjišťování základních údajů,
- u každé chybějící informace je jasné, kdo ji má doplnit,
- dotazník zvládne vyplnit člověk, který nerozumí designu ani tisku.

## Rozsah první verze

**Bude umět:**

- zakázky typu etikety a obaly,
- fungovat na mobilu i počítači, v češtině,
- zobrazovat otázky po částech, s možností vrátit se zpět,
- možnosti „Nevím“ a „Nechám na vás“ u otázek, kde dávají smysl,
- krátké nápovědy u méně známých pojmů,
- souhrn odpovědí ke kontrole před odesláním,
- odeslání briefu e-mailem.

**Zatím ne:**

- weby, loga a jiné typy zakázek (otázky ale budou oddělené od zbytku kódu, aby šly snadno přidat),
- nahrávání souborů (klient vloží odkaz na úložiště nebo soubory pošle e-mailem),
- přihlašování, databáze a přehled zakázek,
- otázku na rozpočet, výpočet ceny a jiné jazyky.

## Otázky

**\*** = povinná otázka. **N** = nabízí „Nevím“. **D** = nabízí „Nechám na vás“.
„Nevím“ i „Nechám na vás“ se u povinné otázky počítají jako odpověď.

### 1. O vás

1. Jméno a firma *
2. E-mail *
3. Telefon
4. Kdo bude návrh schvalovat? *

### 2. Produkt

5. Co je to za produkt? *
6. Je to nová etiketa, nebo úprava stávající? * (u úpravy: co zachovat a co změnit)
7. Kdo si produkt kupuje a kde se prodává? * N
8. Kolik variant potřebujete, například příchutí nebo velikostí? * N

### 3. Rozměry a tisk

9. Na jaký obal etiketa přijde? * N (láhev, sklenice, krabička, sáček, jiné)
10. Jaký má mít etiketa rozměr a tvar? * N D
    - Nápověda: když rozměr neznáte, napište rozměry obalu nebo jeho přesný název od dodavatele.
11. Máte už tiskárnu? * (ano / ne / potřebuji poradit)
    - Když ano: název, kontakt a odkaz na její požadavky na tisková data.
    - Nápověda: spadávky, ořezové značky a formát souboru určuje tiskárna. Stačí kontakt, zbytek vyřeším s ní.
12. Kolik kusů budete tisknout? N
13. Máte představu o materiálu nebo povrchu? N D (papír, fólie, matný, lesklý, zlacení)
14. Bude etiketa v chladu, vlhku nebo na slunci? N

### 4. Obsah etikety

15. Jaké texty na etiketě musí být? * N (název, slogan, popis)
16. Které povinné údaje na ni patří? * N (složení, alergeny, objem nebo hmotnost, výrobce, datum, čárový kód, symboly, jiné)
    - Nápověda: povinné údaje se liší podle produktu. Za jejich úplnost a správnost odpovídá klient.
17. V jakých jazycích má etiketa být? *
18. Jsou texty hotové? * (ano / zčásti / ne)
19. Které prvky se na etiketě musí objevit? N D (logo, ilustrace, fotka, QR kód, jiné)
20. Jak předáte podklady: logo, písma, fotky, texty? (vložím odkaz / pošlu je e-mailem)
    - Nápověda: menší soubory stačí poslat jako odpověď na e-mail s odkazem na dotazník.

### 5. Vzhled

21. Jak má etiketa působit? * D (výběr nejvýše tří vlastností)
22. Máte dané barvy, písma nebo grafický manuál? * N
23. Co se vám líbí? (odkazy a proč)
24. Čemu se máme vyhnout?

### 6. Termín

25. Kdy potřebujete hotová tisková data? * N
26. Je termín pevný a na co je navázaný?
27. Je ještě něco, co je dobré vědět předem?

## Výsledný brief

Předmět e-mailu: `Brief: etiketa – [firma] – [termín]`

1. **Shrnutí:** klient, produkt, termín, kdo schvaluje
2. **Co je dané:** konkrétní odpovědi
3. **Co mám domyslet:** odpovědi „Nechám na vás“
4. **Co je potřeba zjistit:** odpovědi „Nevím“ a nevyplněné otázky (kromě závěrečné otázky 27), u každé koho se zeptat (klient / tiskárna / dodavatel obalu)
5. **Podklady:** odkazy, nebo že je klient pošle e-mailem

## Technické řešení

- Statická stránka v HTML, CSS a JavaScriptu, bez instalace dalších nástrojů.
- Zveřejnění přes GitHub Pages. U bezplatného účtu to vyžaduje veřejný repozitář.
- Odesílání přes formulářovou službu Forminit, tarif zdarma. Vlastní předmět e-mailu umí jen placený tarif, proto je předmět zatím na začátku briefu.
- Když odeslání selže, odpovědi se neztratí a klient si brief může zkopírovat.

## Osobní údaje

- Odpovědi klientů se nikdy neukládají do repozitáře. Pro testy se používají vymyšlené údaje.
- U odeslání je informace, kdo údaje dostane, k čemu slouží a přes jakou službu projdou.

## Rozhodnuto

- Dotazník klientům vyká.
- Na rozpočet se v první verzi neptáme.
- Vzhled je zatím neutrální. Vlastní styl přijde později, proto budou barvy, písma a rozestupy na jednom místě v CSS.

## Otevřené otázky

- [ ] Dorazí zkušební brief z Forminitu čitelně a stačí nám předmět uvnitř zprávy?
- [ ] Jaké jméno a kontakt uvedeme v informaci o osobních údajích?
