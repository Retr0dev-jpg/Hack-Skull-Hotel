# Hack Skull Hotel

**SkullHotel.ESP**: overlay e mod menu per la versione Steam di **Skull Hotel**.

By [Retr0dev-jpg](https://github.com/Retr0dev-jpg)

![Mod menu](screenshots/modmenu-closeup.png)

## Funzioni

**ESP (overlay)**
- Stanze contaminate, con numero della porta.
- Tipo di entità per ogni stanza (HIDEOUT, LANDMINE, CLAYMORE, HUNTER, SONAR, RAID).
- Nascondiglio dell'entità e suggerimento su come affrontarla.
- Stanza in cui ti trovi, avvisi di RAID e stato dell'entità.

**MODS**

| Voce | Effetto |
|---|---|
| GOD MODE | L'entità non può ucciderti |
| NO ENTITY | L'entità non compare mai |
| NOCLIP | Attraversi i muri |
| SPEED | Velocità del giocatore da x0.5 a x5 |
| TORCH LOCK | Torcia sempre accesa, senza sfarfallii |
| ROOM LIGHTS ON | Luci di camera e bagno sempre accese |
| FULLBRIGHT | Illumina tutta la scena (OFF / LOW / MID / MAX) |
| KILL ENTITY | Elimina l'entità attuale |
| CLEAN THIS ROOM | Completa la stanza in cui ti trovi |
| CLEAN ALL ROOMS | Completa tutte le stanze e sblocca l'uscita |

Le impostazioni dei mod vengono salvate e restano attive al riavvio del gioco.

## Fullbright

| OFF | MID |
|---|---|
| ![Fullbright spento](screenshots/fullbright-off.png) | ![Fullbright acceso](screenshots/fullbright-on.png) |

## Comandi

| Tasto | Azione |
|---|---|
| `F8` | Mostra / nasconde l'overlay |
| `F9` | Mostra / nasconde le stanze vuote |
| `F7` | Apre / chiude il menu MODS |
| `↑` `↓` | Seleziona una voce |
| `←` `→` | Cambia valore |
| `Invio` | Attiva / esegue |

Mentre il menu è aperto, le frecce e Invio non arrivano al gioco.

## Installazione

1. Chiudi Skull Hotel.
2. Avvia `Installa.bat`.
3. Avvia il gioco da Steam.

Il gioco viene trovato automaticamente nelle librerie Steam. Se è installato altrove puoi indicare la cartella a mano:

```powershell
powershell -ExecutionPolicy Bypass -File Install.ps1 -GamePath "D:\Percorso\Skull Hotel"
```

Dopo un aggiornamento del gioco da Steam basta rilanciare `Installa.bat`. Se il gioco è cambiato al punto che le patch non trovano più il codice atteso, l'installazione si ferma senza modificare nulla.

## Disinstallazione

Chiudi il gioco e avvia `Disinstalla.bat`: ripristina i file originali dai backup. In alternativa puoi usare "Verifica integrità dei file" da Steam.

## Come funziona

- `Install.ps1` modifica `resources/app/build/assets/main.js` e conserva una copia originale in `main.js.skullhack.bak`. Le patch:
  - espongono gli store di gioco e la scena 3D su `window.__SH`;
  - collegano la velocità di movimento a `window.__SH.speed`;
  - collegano le collisioni con i muri a `window.__SH.noclip`.
- `index.html` carica `skullhack/skull-overlay.js`, che disegna l'overlay e applica i mod.

## File

| File | Ruolo |
|---|---|
| `Installa.bat` / `Install.ps1` | Installazione e patch |
| `Disinstalla.bat` / `Uninstall.ps1` | Ripristino dei file originali |
| `common.ps1` | Ricerca del gioco nelle librerie Steam e percorsi |
| `overlay/skull-overlay.js` | Overlay e mod menu |

## Crediti

Skull Hotel è un gioco open source di James Hall, distribuito con licenza MIT. Questo progetto non è affiliato con l'autore del gioco.
