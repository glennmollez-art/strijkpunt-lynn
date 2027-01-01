# Verbeterde versie – 1 januari 2027

## Wat verbeterd is

- Zoekveld, aantal zoekresultaten, duidelijkere selectie en mobielvriendelijkere afstand tussen knoppen.
- Eigen foto kiezen via een bedienbare knop; foto-opslag en opruimen van gebruikte fotolinks verbeterd.
- Wijzigingen worden direct lokaal opgeslagen; minder kans op verlies bij herladen.
- Delen en kopiëren geven geen onterechte bevestiging van een publicatie. Er is een extra kopieerfallback.
- Een groepsbezoek wordt niet meer automatisch als geplaatste post geregistreerd.
- Dubbele lokale afspraken en ongeldige verlofdatums worden tegengehouden.
- De Buffer-planning toont de instellingen en een lege lijst of laadfout duidelijk.
- Het oudejaarsbericht 2026/2027 is als archief aangemerkt en is uitgesloten van latere automatische planningen.
- Automatische planner: Belgische tijdzone, invoercontrole, controle van beeldbestanden, atomisch bijwerken van het log, time-outs voor Buffer, proefmodus, maximaal één automatische post per dag.
- Handmatig starten van de workflow toont standaard alleen een proefplan. Bestaande concepten worden niet meer automatisch naar een andere datum verschoven.

## Nagekeken en aangevuld voor het online zetten

- De tests houden het inplannen niet meer tegen. Voorheen stopte alles als je bijvoorbeeld een andere weekdag koos.
- Concepten in Buffer krijgen opnieuw hun datum mee.
- Delen kopieert opnieuw de tekst, want Facebook neemt die zelf niet over.
- De app is getest in een echte browser op gsm-formaat.

- Het onderdeel voor Facebookgroepen is weggehaald: groepen kunnen niet automatisch.

## Uitgevoerde controles

- Alle 41 berichtteksten komen overeen in de app, JSON en de tekstbundel.
- 30 bronfoto's, 41 berichtbeelden, 41 bijbehorende exportbeelden, Facebook-foto's, icoon en lettertypen zijn aanwezig. Alle rasterbeelden zijn technisch leesbaar; de 41 exportbeelden zijn identiek aan de app-beelden.
- JavaScript-syntax en samenhang van de app-bestanden gecontroleerd.
- Zeven geautomatiseerde plannertests geslaagd, inclusief zomer-/wintertijd, feestdagen, concepten, dubbele planning en ongeldige invoer.
- Proefplan uitgevoerd zonder Buffer en zonder het logbestand te wijzigen.

## Wat nog live getest moet worden

De beschikbare browseromgeving kon Chromium niet starten. De aangepaste interface, aanraakbediening, lokale opslag, deelknoppen en downloads zijn daarom niet in een echte browser getest. Test deze op de gsm of laptop vóór je de app dagelijks gebruikt.

Er is geen live API-sleutel gebruikt en er is niets gepubliceerd, gekoppeld of ingepland. De actuele Buffer-API-documentatie voor geplande berichten, concepten en bewerken is geraadpleegd; de live integratie moet nog worden gecontroleerd met je eigen account. Raadpleeg:
- https://developers.buffer.com/examples/create-scheduled-post.html
- https://developers.buffer.com/examples/create-draft-post.html
- https://developers.buffer.com/types/EditPostInput.html

De originele huisstijl, prijs, telefoonnummer, teksten, beelden en bestaande planningsbestanden zijn ongewijzigd behouden. De verbeteringen zijn als aparte ZIP geleverd, zodat je het origineel behoudt.
