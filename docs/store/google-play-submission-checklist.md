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
