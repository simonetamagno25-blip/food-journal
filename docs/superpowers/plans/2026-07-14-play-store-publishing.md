# Play Store Publishing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rendere Food Journal pubblicabile su **Google Play** (solo Android; iOS rimandato) mantenendo l'app 100% locale e senza raccolta dati.

**Architecture:** App Expo (CNG: `android/` e `ios/` sono gitignored e rigenerati da `app.json`). La configurazione di identità/permessi/splash vive in `app.json`; la build di produzione (AAB firmato) esce da **EAS cloud** con `eas.json`; privacy policy e materiali store sono file versionati sotto `docs/`, la privacy policy viene pubblicata su **GitHub Pages** per ottenere un URL pubblico.

**Tech Stack:** Expo ~57, React Native 0.86, TypeScript, EAS Build, `expo-image-picker`, `expo-splash-screen`, GitHub Pages.

## Global Constraints

- Package Android: `com.simonetamagno.foodjournal` (verbatim, immutabile dopo il primo upload).
- Nome app: `Food Journal`.
- App **100% locale**: nessuna chiamata di rete, nessun account, nessuna trasmissione dati. Data Safety = "nessun dato raccolto / nessun dato condiviso".
- Solo permessi **fotocamera** e **galleria** (OCR scontrini on-device via ML Kit).
- **Solo Google Play in questo piano.** iOS/App Store è FUORI AMBITO (rimandato all'attivazione dell'account Apple).
- Android produzione = **AAB** (Android App Bundle), non APK.
- `version` app: `1.0.0`; `android.versionCode`: `1`.
- Sviluppatore su Windows senza Mac → build di produzione via EAS cloud.
- Verifica finale: `npx tsc --noEmit` pulito e `npm test` verde.

---

### Task 1: Identità e splash in `app.json`

**Files:**
- Modify: `app.json`
- Test: comando `npx expo config --type public`

**Interfaces:**
- Consumes: asset esistenti `./assets/splash-icon.png`, `./assets/icon.png`.
- Produces: `expo.android.versionCode = 1`; plugin `expo-image-picker` con `cameraPermission`/`photosPermission`; plugin `expo-splash-screen` configurato. Le task successive assumono che `app.json` sia la sola sorgente di configurazione nativa.

- [ ] **Step 1: Installare le dipendenze del plugin splash**

Run:
```bash
npx expo install expo-splash-screen
```
Expected: `expo-splash-screen` aggiunto a `package.json` con versione compatibile `~57`. (`expo-image-picker` è già presente in `dependencies`.)

- [ ] **Step 2: Aggiungere `versionCode` e i plugin in `app.json`**

Nel blocco `android`, aggiungere `versionCode`. In fondo all'array `plugins`, aggiungere i due plugin. Risultato del file completo `app.json`:

```json
{
  "expo": {
    "name": "Food Journal",
    "slug": "fjapp",
    "scheme": "foodjournal",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/icon.png",
    "userInterfaceStyle": "automatic",
    "ios": {
      "supportsTablet": true
    },
    "android": {
      "package": "com.simonetamagno.foodjournal",
      "versionCode": 1,
      "adaptiveIcon": {
        "backgroundColor": "#FDFAF7",
        "foregroundImage": "./assets/android-icon-foreground.png"
      },
      "predictiveBackGestureEnabled": false
    },
    "web": {
      "favicon": "./assets/favicon.png"
    },
    "plugins": [
      "expo-router",
      "expo-sqlite",
      "expo-sharing",
      "expo-localization",
      "@react-native-community/datetimepicker",
      [
        "expo-image-picker",
        {
          "photosPermission": "Food Journal accede alle foto per allegare immagini di scontrini e piatti / Food Journal accesses your photos to attach receipt and dish images.",
          "cameraPermission": "Food Journal usa la fotocamera per fotografare scontrini e piatti / Food Journal uses the camera to photograph receipts and dishes."
        }
      ],
      [
        "expo-splash-screen",
        {
          "image": "./assets/splash-icon.png",
          "imageWidth": 200,
          "resizeMode": "contain",
          "backgroundColor": "#FDFAF7"
        }
      ]
    ]
  }
}
```

- [ ] **Step 3: Validare la configurazione**

Run:
```bash
npx expo config --type public
```
Expected: esce senza errori e la sezione `android` mostra `"versionCode": 1`; i plugin `expo-image-picker` ed `expo-splash-screen` compaiono nella lista risolta.

- [ ] **Step 4: Verificare la generazione nativa Android**

Run:
```bash
npx expo prebuild --platform android --no-install
```
Expected: rigenera `android/` senza errori. Aprire `android/app/src/main/AndroidManifest.xml` e confermare la presenza di `android.permission.CAMERA` e dei permessi media immagini. (La cartella `android/` è gitignored: non va committata.)

- [ ] **Step 5: Type-check**

Run:
```bash
npx tsc --noEmit
```
Expected: nessun errore.

- [ ] **Step 6: Commit**

```bash
git add app.json package.json package-lock.json
git commit -m "chore: android versionCode, image-picker + splash config for Play Store"
```

---

### Task 2: Profili di build EAS (`eas.json`)

**Files:**
- Create: `eas.json`
- Test: comando `npx eas build:configure` / lettura statica

**Interfaces:**
- Consumes: `app.json` della Task 1.
- Produces: profili `development`, `preview`, `production`; `production` Android = `app-bundle` (AAB). La checklist di submission (Task 6) assume `eas build --platform android --profile production`.

- [ ] **Step 1: Creare `eas.json`**

Create `eas.json`:
```json
{
  "cli": {
    "version": ">= 12.0.0",
    "appVersionSource": "local"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "android": {
        "buildType": "apk"
      }
    },
    "preview": {
      "distribution": "internal",
      "android": {
        "buildType": "apk"
      }
    },
    "production": {
      "autoIncrement": true,
      "android": {
        "buildType": "app-bundle"
      }
    }
  },
  "submit": {
    "production": {}
  }
}
```

Note: `appVersionSource: "local"` = `android.versionCode` in `app.json` è la sorgente; `autoIncrement` sul profilo `production` incrementa il `versionCode` a ogni build di produzione. `development`/`preview` producono APK installabili in locale/test interno; solo `production` produce l'AAB per lo store.

- [ ] **Step 2: Validare il JSON**

Run:
```bash
node -e "JSON.parse(require('fs').readFileSync('eas.json','utf8')); console.log('eas.json OK')"
```
Expected: stampa `eas.json OK`.

- [ ] **Step 3: Confermare che EAS legge la config**

Run:
```bash
npx eas config --platform android --profile production
```
Expected: mostra la configurazione risolta del profilo `production` con `buildType: app-bundle`. (Se richiede login EAS, effettuarlo con `npx eas login`; non serve avviare una build in questo step.)

- [ ] **Step 4: Commit**

```bash
git add eas.json
git commit -m "build: add eas.json with android production app-bundle profile"
```

---

### Task 3: Privacy policy pubblicabile su GitHub Pages

**Files:**
- Create: `docs/privacy/index.html`
- Test: apertura del file / validazione HTML

**Interfaces:**
- Consumes: nulla.
- Produces: pagina statica bilingue IT/EN da pubblicare via GitHub Pages; il suo URL pubblico alimenta Data Safety (Task 4) e la scheda store (Task 5, Task 6).

- [ ] **Step 1: Creare la privacy policy**

Create `docs/privacy/index.html`:
```html
<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Food Journal — Privacy Policy</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 720px; margin: 2rem auto; padding: 0 1rem; line-height: 1.6; color: #222; }
    h1, h2 { color: #111; }
    hr { margin: 2.5rem 0; border: none; border-top: 1px solid #ddd; }
    code { background: #f3f3f3; padding: 0 .25rem; border-radius: 3px; }
  </style>
</head>
<body>
  <h1>Privacy Policy — Food Journal</h1>
  <p><em>Ultimo aggiornamento: 14 luglio 2026</em></p>

  <p>Food Journal è un diario personale dei tuoi pasti e locali. L'app funziona
  <strong>interamente sul tuo dispositivo</strong>.</p>

  <h2>Dati raccolti</h2>
  <p><strong>Nessuno.</strong> Food Journal non raccoglie, non trasmette e non
  condivide alcun dato personale. Non esistono account, server o servizi di
  analisi.</p>

  <h2>Dove sono salvati i tuoi dati</h2>
  <p>Tutte le informazioni che inserisci (locali, visite, valutazioni, foto,
  scontrini) restano <strong>solo sul tuo dispositivo</strong>, in un database
  locale e in file locali. Nulla lascia il telefono.</p>

  <h2>Fotocamera e galleria</h2>
  <p>L'app chiede l'accesso a fotocamera e galleria solo per permetterti di
  aggiungere foto e per leggere il totale degli scontrini. Il riconoscimento del
  testo (OCR) avviene <strong>interamente sul dispositivo</strong>; nessuna
  immagine viene inviata online.</p>

  <h2>Condivisione</h2>
  <p>Quando usi la funzione di condivisione sei tu a scegliere esplicitamente
  cosa condividere e con quale app. L'app non condivide nulla automaticamente.</p>

  <h2>Bambini</h2>
  <p>L'app non raccoglie dati da nessun utente, inclusi i minori.</p>

  <h2>Contatti</h2>
  <p>Per domande sulla privacy: <a href="mailto:CONTACT_EMAIL">CONTACT_EMAIL</a> (sostituire con la tua email reale)</p>

  <hr />

  <h1>Privacy Policy — Food Journal (English)</h1>
  <p><em>Last updated: 14 July 2026</em></p>

  <p>Food Journal is a personal journal of your meals and places. The app runs
  <strong>entirely on your device</strong>.</p>

  <h2>Data collected</h2>
  <p><strong>None.</strong> Food Journal does not collect, transmit or share any
  personal data. There are no accounts, servers or analytics services.</p>

  <h2>Where your data lives</h2>
  <p>Everything you enter (places, visits, ratings, photos, receipts) stays
  <strong>on your device only</strong>, in a local database and local files.
  Nothing leaves the phone.</p>

  <h2>Camera and photo library</h2>
  <p>The app requests camera and photo library access only so you can add photos
  and read receipt totals. Text recognition (OCR) runs
  <strong>entirely on-device</strong>; no image is sent anywhere.</p>

  <h2>Sharing</h2>
  <p>When you use the share feature, you explicitly choose what to share and with
  which app. The app never shares anything automatically.</p>

  <h2>Children</h2>
  <p>The app collects no data from any user, including children.</p>

  <h2>Contact</h2>
  <p>Privacy questions: <a href="mailto:CONTACT_EMAIL">CONTACT_EMAIL</a> (replace with your real email)</p>
</body>
</html>
```

- [ ] **Step 2: Validare l'HTML**

Run:
```bash
node -e "const s=require('fs').readFileSync('docs/privacy/index.html','utf8'); if(!s.includes('<html') || !s.includes('</html>')) throw new Error('HTML non valido'); console.log('privacy HTML OK')"
```
Expected: stampa `privacy HTML OK`.

- [ ] **Step 3: Commit**

```bash
git add docs/privacy/index.html
git commit -m "docs: add bilingual privacy policy page for GitHub Pages"
```

- [ ] **Step 4: Pubblicare su GitHub Pages (azione manuale dell'utente, documentata)**

Passi da eseguire dopo aver messo il repo su GitHub:
1. GitHub → repository → **Settings → Pages**.
2. In "Build and deployment": **Source = Deploy from a branch**, **Branch = master**, **Folder = /docs**.
3. Salvare. Dopo ~1 minuto l'URL sarà del tipo
   `https://<username>.github.io/<repo>/privacy/`.
4. Annotare questo URL: serve identico nella scheda Play (Task 5) e nel
   form Data Safety (Task 4).

---

### Task 4: Risposte Data Safety (Google Play)

**Files:**
- Create: `docs/store/google-play-data-safety.md`
- Test: lettura statica

**Interfaces:**
- Consumes: URL privacy policy (Task 3).
- Produces: documento di riferimento con le risposte esatte da inserire nella sezione "Sicurezza dei dati" della Play Console.

- [ ] **Step 1: Creare il documento Data Safety**

Create `docs/store/google-play-data-safety.md`:
```markdown
# Google Play — Sicurezza dei dati (Data Safety)

URL privacy policy: <inserire l'URL GitHub Pages della Task 3, es. https://<username>.github.io/<repo>/privacy/>

## Risposte al questionario

**La tua app raccoglie o condivide uno dei tipi di dati utente richiesti?**
→ **No.**

Motivazione: l'app è interamente locale. Nessun dato lascia il dispositivo.
Non ci sono account, server, SDK di analisi o pubblicità.

- Dati raccolti: **Nessuno**
- Dati condivisi: **Nessuno**
- Dati trattati in modo effimero: **Nessuno** (l'OCR avviene on-device e non
  memorizza né trasmette l'immagine)
- Crittografia in transito: **N/A** (nessuna trasmissione)
- Possibilità di richiedere la cancellazione dei dati: **N/A** (i dati sono
  solo locali; l'utente li elimina disinstallando l'app o dalle sue schermate)

## Permessi dichiarati (per la sezione permessi dell'app)

- `CAMERA` — foto di scontrini e piatti; OCR on-device.
- Accesso immagini/galleria — allegare foto esistenti.

Nessun permesso di localizzazione, contatti, rete di background o identificatori.
```

- [ ] **Step 2: Verificare che il file citi "Nessuno" e l'URL policy**

Run:
```bash
node -e "const s=require('fs').readFileSync('docs/store/google-play-data-safety.md','utf8'); if(!/Nessuno/.test(s)||!/privacy/i.test(s)) throw new Error('contenuto incompleto'); console.log('data-safety OK')"
```
Expected: stampa `data-safety OK`.

- [ ] **Step 3: Commit**

```bash
git add docs/store/google-play-data-safety.md
git commit -m "docs: add Google Play Data Safety answers"
```

---

### Task 5: Materiali scheda store (IT/EN) e guida screenshot

**Files:**
- Create: `docs/store/listing.md`
- Create: `docs/store/screenshots-guide.md`
- Test: lettura statica

**Interfaces:**
- Consumes: nulla.
- Produces: testi pronti (titolo, descrizione breve ≤80 caratteri, descrizione lunga ≤4000 caratteri) in IT ed EN, e la guida ai formati screenshot richiesti da Play.

- [ ] **Step 1: Creare i testi della scheda**

Create `docs/store/listing.md`:
```markdown
# Scheda Google Play — Food Journal

## Italiano

**Titolo (max 30):** Food Journal

**Descrizione breve (max 80):**
Il tuo diario personale di locali, piatti e visite — tutto solo sul telefono.

**Descrizione lunga (max 4000):**
Food Journal è il tuo diario personale del gusto. Salva i locali che provi,
registra ogni visita con valutazione, foto dei piatti e spesa, e ritrova tutto
in un attimo.

• Schede locali con valutazione media e conto medio
• Visite datate con voti a mezzo punto, foto e note
• Lettura del totale dello scontrino con OCR sul dispositivo
• Tag, valuta per locale e suggerimenti su dove tornare
• Interfaccia pulita, tema personalizzabile, italiano e inglese

La tua privacy prima di tutto: Food Journal funziona interamente sul tuo
dispositivo. Nessun account, nessun server, nessuna raccolta dati. Tutto ciò
che salvi resta solo sul tuo telefono.

## English

**Title (max 30):** Food Journal

**Short description (max 80):**
Your personal journal of places, dishes and visits — kept only on your phone.

**Full description (max 4000):**
Food Journal is your personal taste diary. Save the places you try, log every
visit with a rating, dish photos and how much you spent, and find it all again
in seconds.

• Place cards with average rating and average bill
• Dated visits with half-point ratings, photos and notes
• On-device OCR to read the receipt total
• Tags, per-place currency and suggestions on where to return
• Clean interface, customizable theme, Italian and English

Privacy first: Food Journal runs entirely on your device. No account, no server,
no data collection. Everything you save stays only on your phone.

## Metadati

- Categoria: Stile di vita / Lifestyle
- Email di contatto: CONTACT_EMAIL (sostituire con la tua email reale)
- Privacy policy URL: <URL GitHub Pages della Task 3>
- Contiene annunci: No
- Acquisti in-app: No
```

- [ ] **Step 2: Creare la guida screenshot**

Create `docs/store/screenshots-guide.md`:
```markdown
# Guida agli screenshot — Google Play

Gli screenshot li catturi tu dall'app in esecuzione (emulatore o telefono).

## Requisiti Google Play (telefono)

- **Minimo 2 screenshot**, fino a 8.
- Formato PNG o JPEG, 24 bit, senza alpha.
- Lato corto ≥ 320 px, lato lungo ≤ 3840 px.
- Rapporto tra i lati non oltre 2:1.
- Consigliato: risoluzione telefono reale, es. **1080 × 2340** (portrait).

## Icona e grafica

- **Icona app:** 512 × 512 PNG a 32 bit (già presente come `assets/icon.png`,
  esportare a 512² se necessario).
- **Immagine in evidenza (feature graphic):** 1024 × 500 PNG/JPEG — obbligatoria
  per la scheda.

## Schermate consigliate da catturare

1. Lista locali con valutazioni.
2. Dettaglio locale (valutazione media + conto medio).
3. Modifica/crea visita con foto.
4. Lettura scontrino (OCR).
5. Tema/personalizzazione.

## Come catturare

- Emulatore Android: pulsante fotocamera nella toolbar, o `Ctrl+S`.
- Telefono: screenshot di sistema, poi trasferire i PNG sul PC.
```

- [ ] **Step 3: Verificare i limiti di lunghezza dei testi**

Run:
```bash
node -e "const s=require('fs').readFileSync('docs/store/listing.md','utf8'); const short=[...s.matchAll(/max 80\):\*\*\n(.+)/g)].map(m=>m[1].length); if(short.some(l=>l>80)) throw new Error('descrizione breve troppo lunga: '+short); console.log('listing lengths OK', short)"
```
Expected: stampa `listing lengths OK` con le lunghezze delle descrizioni brevi ≤ 80.

- [ ] **Step 4: Commit**

```bash
git add docs/store/listing.md docs/store/screenshots-guide.md
git commit -m "docs: add Play Store listing copy (IT/EN) and screenshots guide"
```

---

### Task 6: Checklist di submission + build AAB di verifica

**Files:**
- Create: `docs/store/google-play-submission-checklist.md`
- Test: `npm test`, `npx tsc --noEmit`, build EAS

**Interfaces:**
- Consumes: tutte le task precedenti (`app.json`, `eas.json`, privacy URL, Data Safety, listing).
- Produces: la checklist operativa e l'AAB di produzione firmato.

- [ ] **Step 1: Type-check dell'intero progetto**

Run:
```bash
npx tsc --noEmit
```
Expected: nessun errore.

- [ ] **Step 2: Test suite**

Run:
```bash
npm test
```
Expected: tutti i test verdi.

- [ ] **Step 3: Creare la checklist di submission**

Create `docs/store/google-play-submission-checklist.md`:
```markdown
# Checklist submission — Google Play (Food Journal)

## Pre-requisiti configurazione (dal repo)
- [ ] `app.json`: `android.package = com.simonetamagno.foodjournal`, `versionCode` impostato, plugin image-picker + splash presenti.
- [ ] `eas.json`: profilo `production` con `buildType: app-bundle`.
- [ ] Privacy policy pubblicata su GitHub Pages (URL raggiungibile).
- [ ] Data Safety = nessun dato raccolto/condiviso (`docs/store/google-play-data-safety.md`).
- [ ] Testi scheda IT/EN pronti (`docs/store/listing.md`).
- [ ] Screenshot (≥2) + feature graphic 1024×500 + icona 512×512.

## Build AAB (EAS cloud, da Windows senza Mac)
- [ ] `npx eas login`
- [ ] `npx eas build --platform android --profile production`
- [ ] Al primo run lasciare che EAS generi e conservi il **keystore di upload** (gestito da EAS). Annotare che va conservato: reset del keystore = va richiesto a Google.
- [ ] Scaricare l'`.aab` prodotto.

## Play Console
- [ ] Creare l'app (nome "Food Journal", lingua predefinita, gratuita).
- [ ] Compilare scheda store: descrizioni, screenshot, feature graphic, icona, categoria, email, URL privacy.
- [ ] Sezione "Sicurezza dei dati": inserire le risposte del documento data-safety.
- [ ] Content rating: compilare il questionario (app senza contenuti sensibili).
- [ ] Target audience: adulti; nessuna raccolta dati da minori.
- [ ] Caricare l'`.aab` su una release.

## Closed testing obbligatorio (account personale recente)
- [ ] Creare una traccia **Closed testing** e caricare l'AAB.
- [ ] Reclutare **12 tester** e mantenerli opt-in per **14 giorni** continuativi.
- [ ] Solo dopo, sbloccare la promozione a **Production**.

## Promozione a produzione
- [ ] Verificare che tutte le sezioni della Console siano "complete" (verde).
- [ ] Promuovere la release a Production e inviare per la review.
```

- [ ] **Step 4: Build AAB di produzione (EAS cloud)**

Run:
```bash
npx eas login
npx eas build --platform android --profile production
```
Expected: la build parte su EAS cloud e termina con successo producendo un file `.aab` scaricabile. (Al primo run EAS chiede di generare il keystore di upload: accettare.)

- [ ] **Step 5: Commit**

```bash
git add docs/store/google-play-submission-checklist.md
git commit -m "docs: add Google Play submission checklist"
```

---

## Note su lavoro non committato (pre-esistente)

Al momento della stesura ci sono modifiche non committate **non collegate** alla
pubblicazione (selezione fotocamera/galleria per l'OCR e conto medio nel
dettaglio locale): `app/place/[id].tsx`, `app/place/edit.tsx`,
`app/visit/edit.tsx`, `src/i18n/strings.ts`, `src/media/ocr.ts`. Vanno
committate (o messe da parte) **prima** di iniziare questo piano, per tenere i
commit di publishing puliti. Non fanno parte di questo piano.
