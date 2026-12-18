# Pitwall – Rennstall-Manager (PWA)

Eigenständiger, deutschsprachiger Rennstall-Manager als installierbare Web-App. Läuft über GitHub Pages, gespielt am Handy. Eigene Ideen – keine Inhalte, Namen oder Optik bestehender Spiele übernehmen.

## Arbeitsweise
- Mit dem Nutzer immer **auf Deutsch** sprechen. Alle Texte im Spiel sind deutsch.
- Feedback kommt oft von Alois (Mitspieler). Wenn der Nutzer erst eine Einschätzung möchte, zuerst prüfen/messen und Vorschläge machen, **nichts ändern**, bis er zustimmt.
- Bei jeder Änderung: `VERSION` in `game.js` **und** `CACHE` in `sw.js` um 1 erhöhen (gleiche Zahl).
- Am Ende sagen, welche Dateien hochzuladen sind (meist `game.js` + `sw.js`, bei Stiländerungen auch `style.css`) und welche Versionsnummer auf dem Startbildschirm stehen muss. Der Nutzer lädt die Dateien selbst auf GitHub hoch.
- Der Ordner `tests/` wird nicht hochgeladen.

## Dateien
- `game.js` – das ganze Spiel (Daten, Simulation, Anzeige). Abschnitte sind mit `/* ---------- Titel ---------- */` markiert: Spieldaten, Ligen, Streckengeometrie, Spielstand, Personal, Transfers, Teamführung, Wetter, Rundenzeit-Modell, Setup & Qualifying, Rennsimulation, Boxengasse, KI-Strategie, Renn-Ansicht, Menüs, Bildschirme, Eigenschaften, Gesichter, Stimmung, Verhandlungen, Navigation.
- `style.css` – alle Stile. `index.html`, `manifest.webmanifest`, `icons/` – App-Hülle.
- `sw.js` – Service Worker (lädt zuerst aus dem Netz, offline aus dem Cache).
- Spielstand: `localStorage['pitwall-save-v1']`. Ältere Stände werden in `migrate()` und `ensureMgmt()` aktualisiert – neue Felder dort mit Standardwert ergänzen.

## Wichtige Bausteine in game.js
- Aktionen der Knöpfe: `data-act="name"` → `ACT.name(dataset)`.
- Bildschirme: `R_SCREENS` (start, leagues, teams, hq, weekend, quali, race, …), Reiter der Zentrale: `HQ_TABS`. Anzeigen mit `show(name)`.
- Safety-Car (v71): eigenes Fahrzeug `race.sc` mit Phasen wait → out (Boxengasse) → lead → in → Restart durch den Führenden (`deploySC`, `scControl`).
- Rennen: `initRace()`, `step(dt)` (Physik, Überholen, Wetter), `lapTime(c)`, `wearRate(c)`, `aiDecide(c)`, `finishRace()` (Geld, Laune, Verletzungen, Zufallsereignisse).
- Qualifying live: `qInit`, `qTick`, `qGo`, `qAbort`, `finishQuali`.
- Flüssige Darstellung (v72): Rennen zeichnet mit `rDist(c)` (weich nachgeführt in `smoothVis`, Physik unverändert), Richtung/Versatz über `smoothNormal`, Tempo-Profil stetig (`profAt` linear, feines Zeitraster `geo.tcf`). Quali: schnelle Runde über `pchip`, Ausweichen als gedämpfte Feder (`qView.yo`). Test `fluessig` misst Ruckler Bild für Bild.
- Kamera: nur Gesten (`attachCamGestures`), Werte in `ui.camFree`.
- Ligen: Stufe 1–5, Leistungs-Verschiebung `lvlOff()`, Geld-Faktor `eco()`.
- Saisonablauf: jede Saison (auch die erste) beginnt mit `PRE_WEEKS` Wochen Vorbereitung (`state.week` −4 … 0, `inPre()`), Wochenschritt `ACT.preweek` → `advanceWeek` → `preWeek` (Bewerbungen, Wechsel unzufriedener Ersatzfahrer). Rennen in `CAL_WEEKS`. Transferfenster: in der Vorbereitung viele Wechsel, in der Saison wenige.
- Autoentwicklung: Spieler-Upgrades mit Aufholbonus `catchUp(area)` und Testfahrer-Passung `testRange()`, KI-Entwicklung in `finishRace` (× `AI_DEV`, flacht oben ab), 15 % Angleichung an die Liga in `newSeason`. Reglement-Änderungen alle 3–5 Saisons mit Forschung vorab: `state.reg` (`my` = eigene Forschung, `ai` = KI-Ziele), `regForecast()`, `applyReg()`, `regCard()`. Einmalige Neuordnung alter Stände: `carsInflated()` → `state.carReset` → `carReset()` in `newSeason`.
- Fahrermarkt: KI setzt immer die Besseren ins Cockpit (`aiSeatOrder`), Topteams holen in der Vorbereitung Stärkere (`preWeek`), Vorverträge ablösefrei zur neuen Saison (`canPre`, `d.pre`, `applyPre`), Notfahrer bei Ausfall ohne Ersatz (`pickStandIns`).
- Kader (v70): Spieler-Team hat 2 Stammfahrer + 1 Ersatz + beliebig viele Kaderfahrer (Rolle `squad`, `squadOf`, `toSquad`) – Grenze ist nur das Gehalt. Verdrängte gehen ohne Abfindung in den Kader, Leihrückkehrer auf den freien Ersatzplatz oder in den Kader, Verlängern auch während der Leihe (`d.loan.contract`, `myLoanCtr`). Laune auf der Bank: `benchMood` (Wechselwunsch < 35, Wechselantrag < 15). KI-Teams haben keinen Kader. Alte Stände: `fixLineups()` einmalig über `state.kader1`.
- Akademie: Gehalt je Talent nach geschätztem Potenzial (`juniorCost`, `acadCost`). Scouting: Juwelen (Potenzial 88+) nur über Juwel-Wurf, pro Saison gedeckelt (`JEWEL_EXP`, `JEWEL_CAP`, `jewelLeft`, `state.scouting.jw`).

## Tests
Echte Spiel-Tests laufen im unsichtbaren Edge-Browser (PowerShell):
- `tests\run.ps1` – alle Tests · `tests\run.ps1 rennen ligen` – einzelne · `-Detail` zeigt alle Ausgaben.
- `tests\shot.ps1 race pit weekend` – Bildschirmfotos (390×844) nach `tests\shots\`, Szenen siehe `tests\_shot.html`.
- Neuer Test: eine `tests\name.html` nach dem Muster der vorhandenen anlegen. Sie lädt `../game.js` mit `window.__PITWALL_TEST = true` (schaltet Zufallsereignisse ab), schreibt Zeilen `OK …` / `FAIL …` in `<pre id="out">` und am Ende `ERRS [...]` mit den JS-Fehlern.
- `quali-live` scheitert selten zufällig an der Uhr – einfach noch einmal laufen lassen.
