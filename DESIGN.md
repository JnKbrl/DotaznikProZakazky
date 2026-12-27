# DESIGN: pravidla vzhledu

Platí pro každou úpravu UI a mají přednost před skillem `frontend-design`. Hodnoty jsou jako CSS proměnné na začátku `style.css`, jinde se nová čísla ani barvy nepíšou.

## Rozestupy

Jen 4, 8, 12, 16, 24, 32 a 48 px.

- 4–8 px: věci, které patří k jednomu poli (label, nápověda, vstup, chyba)
- 12–16 px: položky ve skupině, vnitřek karty na mobilu
- 24 px: mezi otázkami, vnitřek karty na počítači
- 32–48 px: mezi většími celky

## Písmo

- Jedno písmo: Schibsted Grotesk, uložené ve složce `pisma` (nenačítá se z cizích serverů).
- Čtyři velikosti: 14 px (nápověda, chyby), 16 px (text, vstupy), 20 px (podnadpisy), 28 px (nadpis kroku).
- Dva řezy: 400 a 600. Žádná kurzíva.
- Text ve vstupech má vždy aspoň 16 px, jinak iPhone při psaní stránku přiblíží.

## Barvy

- Jediná akcentní barva je tmavá tiskařská azurová `#00687f`. Patří hlavnímu tlačítku, zvolené možnosti, odkazům, postupu a zaměření.
- Zbytek je neutrální. Červená je vyhrazená jen pro chyby.
- Kontrast podle WCAG AA: text aspoň 4,5 : 1, okraje polí a ovládací prvky aspoň 3 : 1.
- Stav nikdy neukazuje jen barva, vždy i text, ikona nebo tvar.

## Rozvržení

- Formulář má jeden sloupec a nejvýš 560 px. Label je vždy nad polem. Vedle něj smí být na široké obrazovce (od 1120 px) jen přehled produktů, na užší je z něj přilepená lišta nahoře.
- Každá otázka má vlastní kartu. Varianty v kartě produktu mají rámeček a záhlaví s číslem.
- Každá otázka má vpravo nahoře otazník s nápovědou. Tmavá bublina je jen pro tuhle nápovědu.
- Co jde rozkliknout, vypadá jako tlačítko: obrys, nebo azurový text s +.
- Na obrazovce je jen jedno primární (plné) tlačítko. Ostatní mají obrys, nebo jsou jen textové.
- Nejdřív mobil, bez vodorovného posunu už od 320 px. Klikací plocha má na výšku aspoň 44 px.
- Poznávací prvek je pruh postupu jako etikety na roli: hotové části jsou vyplněné. Další ozdoby nepřidávat.

## Stavy

| Stav | Jak vypadá |
| --- | --- |
| hover | tmavší akcent, nebo lehký podklad a výraznější okraj |
| focus | azurový obrys 2 px s odstupem, viditelný i při ovládání klávesnicí |
| error | červený okraj pole a hláška s ikonou přímo u něj: pod textovým polem, u výběru nad možnostmi |
| disabled | šedý text a podklad, bez hoveru |
| loading | tlačítko s kolečkem a textem „Odesílám…“, druhé odeslání nejde spustit |
| nepovedené odeslání | červený rámeček hned nad tlačítky, odpovědi zůstanou |
| povedená akce | světle azurový rámeček s textem přímo u místa, kde se to stalo |
| úspěšné odeslání | samostatná obrazovka se symbolem fajfky a dalším krokem |

Chybová hláška říká, co má klient udělat, například „Doplňte prosím e-mail.“

## Kontrola

Po každé úpravě screenshot na 375 a 1440 px, porovnat s tímto souborem, opravit a vyfotit znovu.
