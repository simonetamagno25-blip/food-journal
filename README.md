# Food Journal 🍽️

Diario gastronomico personale e **100% offline** per tenere traccia di ristoranti,
pizzerie, pub, bar e altri locali visitati: visite, voti, piatti provati, foto e
menu. Nessun account, nessuna recensione pubblica, nessun server. Ispirato a
Letterboxd / MyAnimeList, ma dedicato al cibo.

Costruito con **Expo (React Native) + TypeScript**.

## Funzionalità

- **Locali** con nome, categoria (Ristorante, Pizzeria, Pub, Bar, Fast Food, Altro),
  indirizzo, città, prezzo medio, note, foto e menu (foto o PDF).
- **Visite multiple** per lo stesso locale, ognuna con data, voto 1–10, spesa e note.
  Il voto del locale è la media delle visite.
- **Piatti provati** con nome, prezzo, valutazione, foto e commenti; scheda globale
  ordinata per voto.
- **Dashboard**: numero locali, voto medio generale, locale preferito, piatto
  preferito, spesa totale.
- **Ricerca e filtri** per nome, voto, categoria, città e fascia di prezzo.
- **Tema scuro/chiaro** e **interfaccia bilingue IT/EN** con switch nelle impostazioni.
- **Backup**: esportazione JSON e CSV, importazione da JSON.

## Come avviarla

Requisiti: Node.js (già presente) e uno di questi:
- **Telefono** con l'app **Expo Go** (il modo più rapido), oppure
- Un **emulatore Android** creato in Android Studio.

```bash
npm install            # se non già fatto
npm start              # avvia Metro + QR code
```

- **Su telefono:** apri Expo Go e scansiona il QR code mostrato nel terminale.
- **Su emulatore:** in Android Studio crea un dispositivo virtuale (Device Manager →
  Create Device), avvialo, poi premi `a` nel terminale di `npm start` (oppure
  `npm run android`).

> Nota: al momento non risulta configurato alcun emulatore (AVD) né dispositivo
> collegato, quindi l'avvio "dal vivo" va fatto tu dopo aver creato un AVD o
> collegato il telefono.

## Sviluppo e verifica

```bash
npm test               # 14 unit test (data layer: repository, statistiche, export/import, i18n)
npx tsc --noEmit       # type-check TypeScript (pulito)
npx expo export --platform android   # bundle di produzione (verifica che tutto compili)
```

## Struttura

```
app/                 route Expo Router (tab + schermate di dettaglio/form)
src/db/              schema SQLite + init
src/repositories/    accesso dati (places, visits, dishes, media, backup)
src/domain/          tipi + logica pura (stats, export, import)
src/i18n/            dizionario IT/EN + context
src/theme/           palette dark/light + context
src/ui/              componenti riutilizzabili (Card, RatingBadge, Controls, FilterBar…)
src/media/           salvataggio file + picker foto/PDF
tests/               suite Jest (mock di expo-sqlite basato su node:sqlite)
docs/superpowers/    spec di design e piano di implementazione
```

## Note tecniche

- I dati sono in **SQLite** (`expo-sqlite`); foto e PDF sono file locali
  (`expo-file-system`), nel DB si salva solo il percorso.
- I test girano in Node grazie a un mock di `expo-sqlite` costruito sul modulo
  nativo `node:sqlite` (Node 24), così la logica dei repository è testabile senza
  runtime nativo.
- Tema, palette e testi sono facilmente personalizzabili in `src/theme/themes.ts`
  e `src/i18n/strings.ts`.
