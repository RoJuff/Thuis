# Thuis

Een app voor het huishouden, voor iPhone en iPad: **boodschappenlijst**, **gedeelde agenda**, **huishoudtaken**, **planten** en **baby**,
plus een **muurscherm** voor een iPad aan de muur. Alles wat de een toevoegt of afvinkt, ziet de ander meteen.

De app is een web-app die je op je beginscherm zet. Je hebt geen App Store, Mac of ontwikkelaarsaccount nodig.
Hij werkt ook offline: wijzigingen worden verstuurd zodra je weer verbinding hebt.

## Wat zit erin

- **Boodschappen**: toevoegen, afvinken ("in het mandje") en in één keer wissen. Ongedaan maken kan.
  De lijst is ingedeeld in winkelcategorieën (groente, vlees, zuivel …). Plak een hele lijst in één keer
  (ook uit een recept of chat): de app splitst die op en deelt alles automatisch in. Suggesties van wat je vaak haalt
  kun je met × vergeten. Met **Delen of PDF** kopieer je de lijst als tekst, deel je hem als bericht of stuur je hem
  als nette PDF (per afdeling, met afvinkvakjes) naar iemand anders. Afdrukken kan ook.
- **Snel toevoegen vanaf je beginscherm**: een widget met twee knoppen, **Boodschap** en **Taak**. Tik, spreek in, en het staat
  op de juiste lijst zonder de app te openen. Werkt ook via het toegangsscherm, de actieknop of “Hé Siri, boodschap/taak”. Instellen doe je in **Meer**;
  daar staat ook stap voor stap hoe je de opdracht maakt. Elke persoon krijgt een eigen code die je kunt intrekken.
- **Weekmenu**: kies het aantal dagen, maaltijden (ontbijt/lunch/diner), personen en voorkeuren. Per maaltijd krijg je
  2 opties; als alles gekozen is, maakt de app de boodschappenlijst (hoeveelheden opgeteld en omgerekend).
  Eerdere weken blijven zichtbaar, en jullie kunnen eigen recepten toevoegen.
- **Agenda**: afspraken met tijd of voor de hele dag, voor jou, Isabel of samen (elk een eigen kleur).
  Ze kunnen elke week, maand of jaar terugkomen, handig voor verjaardagen.
- **Taken**: eenmalig of terugkerend (dagelijks, wekelijks, om de week, maandelijks). Afgevinkte terugkerende taken
  schuiven automatisch door naar de volgende keer. Je kunt filteren per persoon.
- **Planten**: maak een foto van een kamerplant (eventueel met een close-up van een probleem). De app herkent de soort,
  ziet gele of bruine bladeren, schimmel en beestjes, legt uit wat de oorzaak is en wat je kunt doen, beoordeelt of de plek
  goed is (licht, raam, afstand) en zegt of de plant giftig is voor kinderen en huisdieren. Je krijgt een waterschema
  (zomer en winter apart); planten die water nodig hebben staan bovenaan en op het muurscherm. Eerdere scans blijven bewaard,
  zodat je ziet of het beter gaat.
- **Baby**: vul de uitgerekende datum in en de app rekent uit wanneer de tien ontwikkelingssprongen ongeveer komen,
  met een tijdlijn, aftellen en de sprongen in de agenda en op het muurscherm. Per sprong lees je wat er verandert,
  hoe je het merkt, welke nieuwe dingen je baby kan gaan doen (aan te vinken, met datum) en spelletjes om samen te doen.
  Verder: een gedeeld **dagboek** met foto's (af te drukken of als PDF te bewaren), **groei** (gewicht, lengte,
  hoofdomtrek met grafiek), een **slaaplogboek** met weekoverzicht en **slaapgeluiden** (witte, roze en bruine ruis,
  sussen en hartslag) met een timer. Alle teksten zijn eigen teksten, geen inhoud uit het boek “Oei, ik groei!”.
- **Mijn account**: koppel je eigen agenda's (iPhone/iCloud, Google, Outlook) via hun iCal-link; de afspraken
  verschijnen in de agenda en op het muurscherm (alleen-lezen, elk half uur ververst).
- **Muurscherm**: een iPad-weergave met klok, wat jullie vandaag eten, agenda voor 7 dagen, taken voor vandaag en de boodschappenlijst.
  Je kunt alles direct op het scherm afvinken.

## Eenmalig instellen (ongeveer 15 minuten)

### 1. Database aanmaken (Supabase, gratis)

1. Maak een account aan op <https://supabase.com> en kies **New project**. Kies als regio bijvoorbeeld *West EU (Ireland)* of *Central EU (Frankfurt)*.
2. Ga naar **SQL Editor → New query**, plak de inhoud van [`supabase/schema.sql`](supabase/schema.sql) en klik op **Run**.
3. Ga naar **Authentication → Sign In / Providers** en zet **Allow new users to sign up** **uit**.
   Zo kan niemand anders een account aanmaken.
4. Ga naar **Authentication → Users → Add user → Create new user** en maak een account voor jezelf en een voor Isabel
   (e-mailadres en wachtwoord, vink *Auto Confirm User* aan).
   Voor de iPad aan de muur kun je een van die accounts gebruiken, of een derde account maken.
5. Ga naar **Project Settings → API** en kopieer de **Project URL** en de **anon public**-sleutel.

6. **Agenda's koppelen (optioneel)**: zet de functie `ics-proxy` online. Die haalt agenda-links op, omdat de browser
   dat zelf niet mag. Met de [Supabase CLI](https://supabase.com/docs/guides/cli):
   ```sh
   supabase functions deploy ics-proxy --no-verify-jwt --project-ref <jouw-project-ref>
   ```
   De functie controleert zelf of de aanvrager is ingelogd.

7. **Plantenscan (optioneel)**: de scan gebruikt Claude van Anthropic om de foto's te bekijken.
   Maak een API-sleutel aan op <https://console.anthropic.com> (Settings → API keys) en zet er wat tegoed op;
   een scan kost ongeveer 1 tot 3 cent. Zet de sleutel als geheim in Supabase en zet de functie online:
   ```sh
   supabase secrets set ANTHROPIC_API_KEY=sk-ant-... --project-ref <jouw-project-ref>
   supabase functions deploy plant-scan --no-verify-jwt --project-ref <jouw-project-ref>
   ```
   (Geheimen kun je ook invullen in het Supabase-dashboard onder **Edge Functions → Secrets**.)
   Ook deze functie controleert zelf of de aanvrager is ingelogd; de sleutel komt nooit in de app.

7. **Planten herkennen (gratis, optioneel)**: maak een gratis account op <https://my.plantnet.org>, ga naar
   *Mijn account → Instellingen* en maak een API-sleutel (500 herkenningen per dag gratis). Zet die sleutel in Supabase
   bij **Edge Functions → Secrets** als `PLANTNET_API_KEY`. De functie `plant-id` (in `supabase/functions/plant-id`)
   stuurt de foto's dan naar Pl@ntNet; de sleutel komt nooit in de app zelf.

8. **Snel toevoegen (optioneel)**: zet de functie `shop-add` online. Die ontvangt wat je in de opdracht inspreekt
   en zet het op de boodschappen- of takenlijst. Hij controleert zelf de persoonlijke code; in de database staat alleen een hash daarvan.
   ```sh
   supabase functions deploy shop-add --no-verify-jwt --project-ref <jouw-project-ref>
   ```
   Daarna in de app: **Meer → Snel toevoegen vanaf je beginscherm → Instellen**.

8. **Afspraken naar Apple Agenda (optioneel)**: maak op <https://account.apple.com> onder *Inloggen en beveiliging →
   App-specifieke wachtwoorden* een wachtwoord aan. Zet in Supabase bij **Edge Functions → Secrets**
   `ICLOUD_APPLE_ID` (e-mailadres van de Apple ID) en `ICLOUD_APP_PASSWORD`. Kies daarna in de app onder
   **Meer → Mijn account → Afspraken naar Apple Agenda** de iCloud-agenda. De functie `apple-cal` zet afspraken via
   CalDAV in die agenda; ze komen niet dubbel terug via de agenda-link.

9. **Gebruikersbeheer (optioneel)**: in **Meer → Beheer** kan de beheerder mensen uitnodigen, een wachtwoordreset sturen,
   een link kopiëren om zelf door te sturen en accounts verwijderen. Zet de functie online en maak jezelf beheerder:
   ```sh
   supabase functions deploy admin-users --no-verify-jwt --project-ref <jouw-project-ref>
   ```
   ```sql
   update auth.users set raw_app_meta_data = raw_app_meta_data || '{"role":"admin"}' where email = 'jij@voorbeeld.nl';
   ```
   Zet in Supabase bij **Authentication → URL Configuration** de *Site URL* op het adres van de app
   (bijv. `https://<gebruikersnaam>.github.io/Thuis/`) en zet dat adres ook bij *Redirect URLs*; anders wijzen de links in de mails naar het verkeerde adres.
   Let op: zonder eigen mailserver (**Authentication → Emails → SMTP Settings**) stuurt Supabase maar een paar mails per uur, en alleen naar leden
   van je Supabase-team. Met **Kopieer link** kun je de link dan zelf versturen, bijvoorbeeld via WhatsApp.

### 2. App koppelen

Vul die twee waarden in [`js/config.js`](js/config.js) in:

```js
window.THUIS_CONFIG = {
  SUPABASE_URL: 'https://jouwproject.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOi...',
};
```

De anon-sleutel mag openbaar zijn. De database laat alleen ingelogde gebruikers toe.

### 3. Online zetten (GitHub Pages)

1. Zet deze code op de `main`-branch.
2. Ga in GitHub naar **Settings → Pages** en kies bij *Source* voor **GitHub Actions**.
3. Na elke wijziging op `main` publiceert de workflow de app op `https://<gebruikersnaam>.github.io/Thuis/`.

> GitHub Pages werkt gratis voor openbare repositories. Bij een privé-repository heb je GitHub Pro nodig.
> Als alternatief kun je de map (zonder `supabase/` en `.github/`) gratis neerzetten op Netlify of Cloudflare Pages.

### 4. Op je iPhone en iPad zetten

1. Open de link in **Safari**.
2. Tik op de deelknop (vierkantje met pijl omhoog) en kies **Zet op beginscherm**.
3. Open de app vanaf het beginscherm en log in.
4. Kies onder **Meer** wie dit apparaat gebruikt en pas de namen aan (standaard "Isabel" en "Ik").

**iPad aan de muur:**

- Zet onder **Meer** de optie **Altijd openen als muurscherm** aan.
- Zet bij Instellingen → **Beeldscherm en helderheid → Automatisch vergrendelen** op **Nooit**, en laat de iPad aan de lader.
- Tip: met **Begeleide toegang** (Instellingen → Toegankelijkheid) blijft de iPad in deze app.

## Zonder database uitproberen

Laat `js/config.js` leeg. De app werkt dan alleen op het apparaat zelf, zonder delen.
Lokaal starten:

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

## Technisch

- Gewone HTML, CSS en JavaScript, zonder build-stap.
- `js/store.js` regelt de opslag: cache in `localStorage`, een wachtrij voor offline wijzigingen en live updates via Supabase Realtime.
- `sw.js` zorgt dat de app offline opstart.
- `js/version.js` bevat het versienummer (onder **Meer → Over Thuis**). Verhoog `VERSION` bij een nieuwe versie; build-code en publicatiedatum vult de publicatie zelf in.
- `js/categories.js` deelt artikelen in en splitst geplakte lijsten; `js/recipes.js` bevat de ingebouwde recepten;
  `js/ical.js` leest agenda's (inclusief herhalingen en tijdzones).
- `supabase/functions/ics-proxy` is de serverfunctie die agenda-links ophaalt.
- `js/admin.js` en `supabase/functions/admin-users` regelen het gebruikersbeheer; alleen accounts met `app_metadata.role = 'admin'` mogen dat.
- `js/baby.js` bevat het sprongenschema, de teksten per sprong en de slaapgeluiden (Web Audio).
- `js/plants.js` verkleint foto's en berekent het waterschema; `supabase/functions/plant-scan` stuurt de foto's naar Claude
  en geeft een vast rapport terug (soort, gezondheid, problemen, plek, verzorging, giftigheid).
- `js/vendor/supabase.js` is de officiële supabase-js-bundel (v2.119.2), zodat de app niet afhankelijk is van een CDN.
