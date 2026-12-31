# Strijkpunt Lynn: app en automatische planner

Je hebt een gratis GitHub-account nodig en de Facebookpagina moet in Buffer gekoppeld zijn. Doe dit op de laptop.

## 1. De app online zetten
1. Maak op github.com een nieuwe repository met de naam `strijkpunt-lynn`. Kies **Public**.
2. Kies **uploading an existing file** en sleep de hele inhoud van deze map erin, ook de map `.github`. Klik op **Commit changes**.
3. Ga naar **Settings > Pages**. Kies bij Branch `main` en `/ (root)` en klik op **Save**.
4. Na enkele minuten staat de app op `https://JOUWNAAM.github.io/strijkpunt-lynn/`.
5. Open die link op de gsm en kies **Zet op beginscherm**.

## 2. Automatisch inplannen
1. Maak in Buffer een sleutel aan: publish.buffer.com/settings/api.
2. Ga in GitHub naar **Settings > Secrets and variables > Actions > New repository secret**. Naam: `BUFFER_API_KEY`. Plak de sleutel bij Secret. Zet hem nergens anders en stuur hem naar niemand.
3. Ga naar **Actions > Berichten inplannen > Run workflow**.
4. Een groen vinkje betekent dat het gelukt is. Bekijk de concepten in Buffer.

Er komt elke zondag om 19 uur een bericht, en op feestdagen op de dag zelf. Dat gaat vanzelf. Wil je alles eerst nakijken in Buffer? Zet dan in `instellingen.json` `"alsConcept"` op `true`.

De planner draait elke maandagvoormiddag en vult telkens vier weken vooruit aan. In de app zie je de lijst bij **Planning**.

## Instellingen (`instellingen.json`)
- `dagen` en `uur`: wanneer er een bericht komt, in Belgische tijd.
- `overslaan`: berichten die je niet wil, bijvoorbeeld `["kerst", "mama"]`. De namen staan in `berichten.json` bij `id`.
- `paginaNaam`: moet exact de naam van de pagina in Buffer zijn.

Teksten pas je aan in `berichten.json`. De beelden staan in de map `beelden`, met dezelfde naam als het `id`.

## Goed om te weten
- De repository is openbaar. Zet er dus geen sleutels of gegevens van klanten in.
- Wat je in de app wijzigt, blijft op dat toestel. De automatische planner gebruikt `berichten.json`.
- Stoppen: **Actions > Berichten inplannen > ... > Disable workflow**. Wat al in Buffer staat, wis je daar.
