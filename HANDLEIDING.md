# Strijkpunt Lynn: app en automatische planner

## 1. De app online zetten of bijwerken

**Nieuwe installatie:** maak op GitHub een openbare repository (bijvoorbeeld `strijkpunt-lynn`). Upload de **inhoud** van de map `app-en-planner`, inclusief de verborgen map `.github`. Zet in Settings > Pages de bron op de branch `main` en de hoofdmap `/ (root)`. De app komt op `https://JOUWNAAM.github.io/strijkpunt-lynn/`. Op de gsm kan je een snelkoppeling op het beginscherm maken.

**Bestaande installatie:** maak eerst een back-up van je actuele repository. Schakel tijdens de update de workflow tijdelijk uit. Vervang `index.html`, `planner.mjs`, `planner.test.mjs`, `controleer.mjs`, `.github/workflows/planner.yml` en de handleidingen. Bewaar de meest recente `ingepland.json`, `instellingen.json`, `extra.json`, eigen aanpassingen in `berichten.json` en eigen beelden. Het logbestand voorkomt dubbele posts; overschrijf dit niet met een oude ZIP. Gebruik dezelfde webadres en browser om lokale gegevens te behouden. Controleer de bestanden en activeer de workflow opnieuw.

Lokaal testen kan ook: open een terminal in `app-en-planner` en start bijvoorbeeld
`python -m http.server 8000`. Open daarna `http://localhost:8000`. Rechtstreeks openen via dubbelklik kan in browsers verhinderen dat foto's en JSON-bestanden worden geladen.

## 2. Automatisch inplannen met Buffer

1. Koppel je Facebookpagina aan Buffer en maak een API-sleutel aan in je Buffer-account.
2. Voeg de sleutel in GitHub toe via Settings > Secrets and variables > Actions > New repository secret. Naam: `BUFFER_API_KEY`. Bewaar de sleutel nergens anders.
3. Controleer `paginaNaam` in `instellingen.json`. Die moet exact overeenkomen met de pagina in Buffer.
4. Ga naar Actions > Berichten inplannen > Run workflow. Laat **proefplan** aangevinkt. De uitvoer toont alleen welke acties gepland zouden worden; er wordt niets naar Buffer gestuurd.
5. Als het proefplan en de actuele Buffer-planning kloppen, voer de workflow opnieuw uit met **proefplan** uitgevinkt.
6. Controleer in Buffer of de berichten, beelden, datum en tijd correct zijn. Een groen vinkje in GitHub is niet hetzelfde als een geslaagde publicatie op Facebook.

De geplande GitHub-run vindt iedere maandag plaats om 08:23 UTC (09:23 wintertijd, 10:23 zomertijd). GitHub kan de run vertragen. Met de oorspronkelijke instellingen vult hij 28 dagen vooruit aan op zondag om 19 uur Belgische tijd, plus geselecteerde vaste dagen. Er komt maximaal één nieuw automatisch bericht per kalenderdag. Een al geboekte datum blijft ongemoeid. Bij een afwijkend of eigen siteadres kan je een Actions repository variable `SITE_URL` instellen op de publieke HTTPS-link naar de map waarin `index.html` staat.

## 3. Instellingen wijzigen

- `dagen`, `uur`: gekozen weekdagen en Belgisch uur (24-uursnotatie).
- `dagenVooruit`: 1–365 dagen.
- `overslaan`: ID's van sjablonen die niet automatisch terugkomen.
- `alsConcept`: `true` maakt nieuwe voorstellen als concept in Buffer (ook extra berichten); `false` plant ze normaal in. Een bestaand concept wordt alleen op zijn geregistreerde datum vrijgegeven als die nog geldig is. Controleer oude of verplaatste concepten handmatig in Buffer.
- `paginaNaam`: exacte Facebookpaginanaam in Buffer.
- `extra.json`: expliciete extra berichten met een ID, datum (JJJJ-MM-DD) en uur (UU:MM). Verlopen of bezette dagen worden overgeslagen. De oude extra voor 31 december 2026 blijft bewaard als historisch gegeven.

Tekst voor de automatische planner staat in `berichten.json`. De vaste JPG-beelden in `beelden/` worden daarbij gebruikt. De app heeft daarnaast eigen sjablonen in `index.html`; houd beide bronnen en de tekstbundel in de map `Berichten` gelijk. De workflow geeft een waarschuwing als ze verschillen, maar blijft gewoon inplannen. Voer `node controleer.mjs` uit om de app en JSON-versies te vergelijken. Een gewijzigde prijs of telefoon in de app past vaste JPG-bestanden en de automatische planner niet aan.

Het oudejaarsbericht bevat de jaartallen 2026/2027 en is daarom een archiefsjabloon; het wordt niet automatisch hergebruikt voor latere oudejaarsavonden. Maak voor een nieuwe jaarwisseling een nieuw passend beeld en tekst.

## 4. De app gebruiken

- **Berichten:** zoek en kies een bericht, pas de titel en tekst aan en selecteer formaat, kleur of foto.
- **Facebookgroepen:** open eerst de groep (de tekst wordt waar mogelijk gekopieerd). Plaats het bericht zelf. Tik pas daarna op Geplaatst.
- **Planning:** lokale herinneringen voor handmatig posten en een afzonderlijk overzicht uit het Buffer-log. Hier kan je ook resultaten bijhouden.
- **Nieuw:** maak zelf een bericht en pas contactgegevens aan. AI-tekstgeneratie heeft een externe sample-service nodig en is niet beschikbaar op een standaard GitHub Pages-installatie.
- Je wijzigingen en foto's blijven lokaal in de browser. Ze worden niet meegestuurd naar GitHub of andere toestellen. Wis de browsergegevens niet als je lokale inhoud wil behouden.

## 5. Zelf controleren

Met Node.js 22 of nieuwer, in de map `app-en-planner`:

```sh
node controleer.mjs
node --test planner.test.mjs
node planner.mjs --dry-run
```

Dit gebruikt geen Buffer-sleutel en schrijft niets naar de planning. Controleer ook een keer op je gsm of je beeld kan bewaren, tekst kan kopiëren en een bericht kan delen.

## 6. Stoppen of problemen oplossen

Stop de workflow via Actions > Berichten inplannen > Disable workflow. Berichten die al bij Buffer staan, worden hierdoor **niet** verwijderd. Pas die zelf aan in Buffer.

Bij een netwerkfout of een fout bij het terugschrijven naar GitHub: kijk in Buffer én `ingepland.json` voordat je opnieuw uitvoert. Het bestand is een registratie van bevestigde API-acties, niet een live-synchronisatie. Als iemand iets handmatig verwijdert, verplaatst of publiceert in Buffer, moet het logbestand indien nodig zorgvuldig worden bijgewerkt; verwijder nooit blind de volledige registratie.

De repository is openbaar. Upload geen API-sleutels, klantgegevens of privéfoto's.
