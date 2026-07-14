# Pubblicazione sugli store — Food Journal

**Data:** 2026-07-14
**Stato:** design approvato, in attesa di piano di implementazione

## Obiettivo

Rendere Food Journal pubblicabile su **Google Play** e **App Store**,
mantenendo l'architettura **100% locale** (nessun account, nessun server,
nessuna trasmissione di dati) così da azzerare l'onere GDPR e non gestire
alcun dato personale o sensibile.

## Contesto e vincoli

- App esistente: **Expo (React Native) + TypeScript**, dati in SQLite
  (`expo-sqlite`), foto/PDF come file locali (`expo-file-system`).
- **Verificato:** nessuna chiamata di rete nel codice dell'app; OCR ricevute
  on-device tramite ML Kit; permessi usati solo fotocamera e galleria.
- Sviluppatore su **Windows**, **senza Mac**.
- Account **Google Play già disponibile**; **account Apple non ancora**.
- Nome app confermato: **Food Journal** (l'utente lo mantiene; eventuale
  cambio è possibile in fase di submission senza toccare il codice).
- Package Android confermato: `com.simonetamagno.foodjournal`.

## Strategia di rilascio

1. **Android / Google Play adesso** — l'account c'è, il percorso è diretto.
2. **iOS configurato ma non ancora pubblicato** — configurazione pronta nel
   progetto; build via **EAS cloud** (da Windows, senza Mac) quando l'utente
   avrà attivato l'account Apple Developer (99$/anno).

## Ambito del lavoro

### A. Identità e permessi (`app.json`)

- **iOS**: aggiungere `ios.bundleIdentifier`
  (`com.simonetamagno.foodjournal`), `ios.buildNumber`, e le usage string
  obbligatorie in `ios.infoPlist`:
  - `NSCameraUsageDescription`
  - `NSPhotoLibraryUsageDescription`
  Senza queste, la review App Store rifiuta l'app.
- **Android**: aggiungere `android.versionCode`.
- Aggiungere il **config-plugin `expo-image-picker`** con i testi dei
  permessi (`cameraPermission`, `photosPermission`), così le stringhe valgono
  per entrambe le piattaforme.
- Configurare lo **splash screen** con `expo-splash-screen` (asset
  `splash-icon.png` già presente).

### B. Build di produzione (`eas.json`)

- Creare `eas.json` con profili `development`, `preview`, `production`.
- **Android produzione = AAB** (Android App Bundle, richiesto dallo store;
  non l'APK). ⚠️ Differisce dal workflow attuale (`gradlew` → APK su Desktop):
  per lo store serve l'AAB firmato. Android è ancora buildabile in locale;
  **iOS obbligatoriamente su EAS cloud** (nessun Mac).
- Profilo iOS `production` pronto per l'attivazione futura.

### C. Privacy e conformità (il cuore del "niente GDPR")

- Scrivere una **privacy policy** minimale e veritiera: l'app non raccoglie,
  non trasmette, non condivide alcun dato; tutto resta sul dispositivo;
  fotocamera e galleria sono usate solo localmente per foto e OCR.
- **Pubblicarla online su GitHub Pages** (gratis) per ottenere un URL —
  richiesto sia da Google sia da Apple. Questa è la "pubblicazione online in
  modo locale".
- Preparare le risposte per **Data Safety** (Google Play) e **App Privacy**
  (Apple): "nessun dato raccolto / nessun dato condiviso".
- ⚠️ **Nota account Google nuovo**: gli account personali creati di recente
  devono completare un **closed testing con 12 tester per 14 giorni** prima di
  poter promuovere l'app in produzione. Va pianificato nei tempi.

### D. Materiali per la scheda store (bozze preparate)

- Descrizione breve e lunga in **IT/EN**.
- Icona: già presente.
- Guida agli **screenshot** (formati/risoluzioni richiesti da ciascuno store);
  gli screenshot li cattura l'utente dall'app in esecuzione.

### E. Verifica

- `npx tsc --noEmit` pulito.
- `npm test` verde.
- Build **AAB Android** completata con successo.
- Checklist di submission per Google Play (e per App Store, da usare quando
  l'account Apple sarà attivo).

## Fuori ambito

- Versione web/PWA dell'app.
- Qualsiasi backend, account utente, sync o analytics.
- Pubblicazione effettiva su App Store (rimandata all'attivazione
  dell'account Apple).
- Refactoring non collegato alla pubblicazione.

## Rischi e note

- Se Google Play segnala che "Food Journal" è troppo generico o in conflitto,
  il nome visualizzato è modificabile nella scheda store senza rebuild.
- Il requisito dei 12 tester per 14 giorni può allungare i tempi del primo
  rilascio in produzione su Play.
- ML Kit text-recognition va verificato anche lato iOS in fase di build EAS
  (non blocca Android).
