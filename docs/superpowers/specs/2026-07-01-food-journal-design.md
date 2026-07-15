# Food Journal — Design Spec

**Data:** 2026-07-01
**Stato:** Approvato (design), in attesa di piano di implementazione

## Obiettivo

App mobile personale "Food Journal": un diario gastronomico privato per tenere
traccia di ristoranti, pizzerie, pub, bar e locali visitati. Nessuna recensione
pubblica, nessuna classifica online, nessun database esterno obbligatorio.
L'utente inserisce manualmente ogni locale. Funziona completamente offline con
salvataggio locale.

## Stack tecnologico

- **Expo (React Native) + TypeScript** — un solo codice per Android e iOS,
  provabile su emulatore Android Studio o telefono fisico tramite Expo Go (QR code).
- **Navigazione:** Expo Router. Tab bar in basso: Dashboard · Locali · Piatti ·
  Impostazioni. Schermate stack per dettaglio e form.
- **Persistenza dati:** SQLite locale (`expo-sqlite`) per entità e query di
  ricerca/filtro. Foto e PDF salvati come file (`expo-file-system`); nel DB solo
  il percorso relativo.
- **Preferenze:** `AsyncStorage` per tema e lingua.
- **Stato globale:** React Context per tema (chiaro/scuro) e lingua (IT/EN).
- **Media:** `expo-image-picker` (fotocamera + galleria), `expo-document-picker`
  (PDF menu), viewer PDF integrato.
- **Animazioni:** `react-native-reanimated`.
- **100% offline.** Nessun backend, nessun account, nessuna rete richiesta.

## Modello dati (SQLite)

### places
- `id` INTEGER PK
- `name` TEXT NOT NULL
- `category` TEXT — enum: Ristorante | Pizzeria | Pub | Bar | Fast Food | Altro
- `address` TEXT NULL (facoltativo)
- `city` TEXT NULL (derivabile/estratto dall'indirizzo o inserito a parte, usato per filtro)
- `avg_price` REAL NULL — prezzo medio indicativo del locale
- `notes` TEXT NULL
- `created_at` TEXT (ISO)

### visits
- `id` INTEGER PK
- `place_id` INTEGER FK → places.id
- `date` TEXT (ISO) — data della visita
- `rating` INTEGER — voto 1..10
- `spend` REAL NULL — spesa stimata di quella visita
- `notes` TEXT NULL

Più visite per lo stesso locale. Il **voto medio** del locale è la media dei
`rating` delle sue visite.

### dishes
- `id` INTEGER PK
- `place_id` INTEGER FK → places.id
- `visit_id` INTEGER NULL FK → visits.id (facoltativo)
- `name` TEXT NOT NULL
- `price` REAL NULL
- `rating` INTEGER NULL — valutazione personale 1..10
- `notes` TEXT NULL

### media
- `id` INTEGER PK
- `place_id` INTEGER NULL FK → places.id
- `dish_id` INTEGER NULL FK → dishes.id
- `kind` TEXT — enum: place_photo | menu_photo | menu_pdf | dish_photo
- `path` TEXT — percorso file locale

## Schermate

1. **Dashboard**
   - Card statistiche: numero totale locali, voto medio generale, locale
     preferito (voto medio più alto), piatto preferito (rating più alto),
     spesa totale stimata (somma `spend` visite).
2. **Lista Locali**
   - Card grandi stile Letterboxd: foto di sfondo, badge voto in evidenza,
     categoria, città.
   - Barra di ricerca (per nome) + filtri: voto, categoria, città, fascia prezzo.
3. **Dettaglio Locale**
   - Galleria immagini, voto medio, storico visite (lista cronologica),
     piatti provati, menu (foto/PDF), note personali.
   - Azioni: "Aggiungi visita", "Aggiungi piatto", modifica/elimina locale.
4. **Form Locale** (aggiungi/modifica) — nome, categoria, indirizzo, città,
   prezzo medio, note, foto locale, foto/PDF menu.
5. **Form Visita** — data, voto 1..10, spesa, note.
6. **Form Piatto** — nome, prezzo, valutazione, foto, commenti.
7. **Piatti** — lista globale di tutti i piatti provati con foto e voto,
   ordinabile per voto.
8. **Impostazioni** — tema chiaro/scuro, lingua IT/EN, Backup/Esporta (JSON, CSV),
   Importa (JSON).

## Design visivo

Minimalista ed elegante, ispirato a Letterboxd / MyAnimeList ma dedicato al cibo.
- Card grandi con foto, voto evidenziato con badge colorato (scala rosso→verde
  in base al punteggio).
- Tipografia pulita, angoli arrotondati, spaziatura generosa.
- **Tema scuro di default**, opzione chiaro. Palette da rifinire in seguito.
- Animazioni fluide su transizioni e interazioni.

## Ricerca e filtri

Query SQLite parametriche su `places` join `visits`:
- Filtro voto (soglia minima sul voto medio).
- Filtro categoria (enum).
- Filtro città (match su `city`).
- Filtro fascia prezzo (range su `avg_price`).
- Ricerca testuale sul nome.

## Backup ed esportazione

- **Esporta JSON:** dump completo (places + visits + dishes + riferimenti media),
  condiviso/salvato via `expo-sharing`. Include i percorsi dei file media.
- **Esporta CSV:** tabella piatta locali+visite per fogli di calcolo.
- **Importa JSON:** ripristino da backup (merge o sostituzione).
- I file immagine/PDF restano nel filesystem locale dell'app. Estensione futura:
  esportazione ZIP con media inclusi.

## Internazionalizzazione

Interfaccia bilingue IT/EN con switch nelle impostazioni. Dizionario di stringhe
per chiave; lingua persistita in `AsyncStorage`; default = lingua di sistema con
fallback italiano.

## Fuori scope (YAGNI)

- Recensioni pubbliche, classifiche online, social.
- Account utente / sync cloud.
- Geolocalizzazione automatica / mappe (possibile estensione futura).
- Riconoscimento automatico dei menu (OCR).
