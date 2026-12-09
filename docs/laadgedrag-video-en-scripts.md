# Laadgedrag van fonts, video en scripts

## Wijzigingen van 8 december 2026

- Alle 77 pagina's met het gedeelde script hebben preload-verwijzingen naar de
  twee bestaande WOFF2-huisstijlfonts, inclusief de juiste crossorigin-modus.
  De bestaande `font-display: swap` blijft behouden.
- Lenis 1.1.18 wordt lokaal geleverd met zijn MIT-licentie. Het externe
  UNPKG-verzoek voor stylesheet en script vervalt. Lenis en `main.js` laden
  met `defer`, in dezelfde onderlinge volgorde. Op aanraakapparaten gebruiken
  we native scrollen; daarvoor wordt geen Lenis-animatielus gestart.
- De Runnr-widget houdt zijn URL, instellingen en bestaande toestemmingsattributen.
  Hij behoudt `async` en krijgt `fetchpriority="low"`. Zo houdt de externe
  widget het DOMContentLoaded-event en de initialisatie van menu en formulieren
  niet op. Dit is geen claim dat de complete chat pas na alle kritieke weergave
  wordt geladen.
- GTM, formulierverzending en conversie-events zijn niet gewijzigd. De inhoud
  van de GTM-snippets en de widgetinstellingen is met de bestaande versie
  vergeleken. De cookietoestemming moet na publicatie in de echte omgeving
  worden gecontroleerd; de CMP wordt niet vanuit deze broncode beheerd.

## Video's

De drie homepages en drie impressiepagina's bevatten samen 15 players. Alle
players hebben aanvankelijk een stilstaand beeld en geen `src`-verwijzing naar
de provider. Het adres blijft in `data-video-src` beschikbaar.

Het gedeelde `js/background-video.js` beheert de knoppen en het laden:

- Op mobiel, bij verminderde beweging, bij databesparing en bij een gemelde
  2G-/3G-verbinding wordt een video uitsluitend na een klik gestart.
- Een achtergrondvideo op een groot scherm met een fijne aanwijzer start pas
  na `window.load`, een idle-moment en bevestiging dat het beeld zichtbaar is.
- De overige video's starten ook op desktop uitsluitend op verzoek.
- Video's worden gestopt bij uit beeld scrollen of een verborgen browsertab.
- Een handmatige stop wordt gerespecteerd bij terugscrollen.
- Zonder IntersectionObserver blijven de handmatige knoppen beschikbaar.
- Stoppen verwijdert de player met `about:blank`; opnieuw starten begint
  opnieuw. Er is geen provider-API nodig voor deze achtergrondbediening.

De video's op de impressiepagina's behouden hun bestaande playerinstellingen,
waaronder de mogelijkheid tot fullscreen. De nieuwe posters gebruiken bestaande
responsieve afbeeldingsbestanden; er zijn geen extra videobestanden toegevoegd.

## Fontonderzoek

Gabriola is circa 363.000 bytes. Opsplitsen van het bronbestand met FontTools
loopt vast bij het lezen van de GSUB-tabel (`KeyError: Coverage`). Beide
aangeleverde versies, WOFF en WOFF2, geven die fout. Verliesvrij herverpakken
leverde slechts 156 bytes besparing op en is niet toegepast.

De oorspronkelijke bestanden en lettervormen zijn daarom behouden. De
fontdownload wordt eerder aangekondigd, maar het bestand is niet verkleind.
Voor een betrouwbare verkleining is een goed verwerkbaar bronbestand van
hetzelfde lettertype nodig.

## Controle

- Vier nieuwe Python-controles controleren preload-verwijzingen, de volgorde
  van lokale scripts, widgetinstellingen en uitgesteld laden van players.
- Acht Node-controles testen videoverzoeken bij mobiel, desktop, zichtbaarheid,
  laadvolgorde, databesparing, verbindingssnelheid en handmatig stoppen.
- Tien bestaande gerichte Python-controles en zes formuliercontroles slagen.
- De controles zijn uitgevoerd zonder browsertoegang tot de lokale pagina's.
  De volledige publicatiekopie is in deze ronde niet opnieuw getest; de
  bestaande buildcontroles blijven onderdeel van de publicatieworkflow.

De bestaande publicatieworkflow voert ook de nieuwe controles uit. Er is geen
nieuwe Lighthouse-score vastgesteld. Vergelijk na publicatie dezelfde URL en
dezelfde apparaat-/netwerkcondities met het aangeleverde rapport. Controleer
dan ook de chat, video-bediening, toestemming en conversiemeting in de browser.
Cacheheaders worden door deze wijziging niet aangepast.

Referenties:

- https://web.dev/articles/optimize-webfont-loading
- https://web.dev/articles/lazy-loading-video
- https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/script
