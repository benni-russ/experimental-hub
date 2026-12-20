# Experimental Hub

[![CI](https://github.com/benni-russ/experimental-hub/actions/workflows/ci.yml/badge.svg)](https://github.com/benni-russ/experimental-hub/actions/workflows/ci.yml)

Meine Lern-App für Themen aus dem E-Commerce-Alltag: A/B-Tests und Statistik,
Web und APIs, Personalisierung, Digital Experience sowie KI und Automatisierung. Jeder Versuch beginnt
mit einer Alltagsfrage und einer Schätzung aus dem Bauch. Danach kommen eine
interaktive Demo, die Erklärung „Unter der Haube“, ein Quiz, Fragen zum
Nachdenken und Karteikarten, die nach dem Leitner-System wiederkommen. Der Hub
läuft auf einem Raspberry Pi im Heimnetz.

![Lernpfad mit den Versuchen aus Track A](docs/bilder/lernpfad.png)

## Was drin ist

17 Versuche und 12 Mini-Einheiten in fünf Tracks:

| Track | Versuche (Auswahl) |
|---|---|
| Experimentation & Data | Kleinster erkennbarer Unterschied (MDE), Konfidenzintervall, Sample Ratio Mismatch, Simpson-Paradoxon |
| Web & APIs | JSON API Explorer, HTTP Request Visualizer, Event Loop, GA4 Event Builder, Testing Playground |
| Personalisierung | Rule Builder, Product Feed Inspector, Recommendation Demo |
| Digital Experience | Accessibility Playground, Core Web Vitals, Conversion Funnel Simulator |
| AI & Automation | Prompt → Structured JSON, KI als Coding-Co-Pilot |

<table>
  <tr>
    <td width="33%"><img src="docs/bilder/a-001-mde.png" alt="MDE-Demo: Schieberegler für den kleinsten Unterschied, daraus 14.751 Personen je Variante"></td>
    <td width="33%"><img src="docs/bilder/c-003-empfehlungen.png" alt="Recommendation Demo: Ranking mit Anteilen aus Affinität, Beliebtheit und Ähnlichkeit"></td>
    <td width="33%"><img src="docs/bilder/d-003-funnel.png" alt="Conversion Funnel Simulator: Stufen von Besuch bis Kauf mit dem größten Verlust markiert"></td>
  </tr>
  <tr>
    <td>Wie viele Besucher braucht ein A/B-Test?</td>
    <td>Wie entsteht aus Signalen ein Ranking?</td>
    <td>Wo im Funnel gehen die meisten verloren?</td>
  </tr>
</table>

Ein paar Details:

- **Zahlen sind geprüft.** Jede Zahl in einem Lerntext wird in einem Test mit
  derselben Rechenlogik nachgerechnet, die auch die Demo nutzt.
- **Statistik selbst gebaut** (Normalverteilung, Proportionen, Chi-Quadrat-Test
  für Sample Ratio Mismatch), ohne Statistik- oder Chart-Bibliothek.
- **Code-Aufgaben im Browser:** In einigen Versuchen schreibt man selbst
  JavaScript. Der Code läuft in einem Web Worker mit Zeitlimit und ohne
  Netzzugriff und wird gegen typische Fehler geprüft.
- **Keine echten Daten.** Shop, Produkte und Feeds sind erfunden, HTTP-Demos
  laufen gegen einen simulierten Server.
- **Modellantworten prüfen:** Ein nachgebautes Sprachmodell ordnet 20
  Kundenanfragen als JSON ein, mit typischen Fehlern. Man sieht, was
  Schema-Prüfung, Reparatur und Nachfragen bringen und was nicht.
- **Bedienbar mit Tastatur** und auf dem Handy.

## Stack

- TypeScript (strict), npm-Workspaces: `shared`, `server`, `web`
- Oberfläche: React 19, React Router, TanStack Query, Vite, CodeMirror 6,
  eigenes CSS-Designsystem, Diagramme als selbst gezeichnete SVGs
- Server: Fastify 5, Zod, SQLite (better-sqlite3) mit SQL-Migrationen. Ein
  einziger Node-Dienst liefert API und Oberfläche aus.
- Tests: Vitest, rund 1.800 Tests. CI auf GitHub Actions bei jedem Push.
- Betrieb: Raspberry Pi hinter Caddy, Zugriff nur aus dem eigenen Netz

## Wie der Hub entstanden ist

Den Code habe ich mit Claude Code umgesetzt. Von mir kommen Idee, Themenauswahl
und Aufbau der Versuche, die Anforderungen, die Architektur- und
Scope-Entscheidungen und die Gestaltungsvorgaben. Jeden Track habe ich selbst
durchgespielt, Korrekturläufe angestoßen, Ideen für einfachere Bedienung und
verständlichere Erklärungen eingebracht und am Ende abgenommen.

## Entwickeln

```bash
npm install
npm run dev:server   # API auf 127.0.0.1:4300
npm run dev:web      # Vite-Entwicklungsserver
```

Weitere Skripte: `npm run build`, `npm run test`, `npm run lint`.

Einmalig nach dem Klonen `npm run hooks:einrichten`: Der Commit-Hook in
`.githooks/` hält Datenbanken, `.env`-Dateien, IP-Adressen, E-Mail-Adressen
und Zugangsschlüssel aus dem Repo.

## Auf einem Raspberry Pi betreiben

Gebaut wird auf dem eigenen Rechner, auf den Pi wandert nur das Ergebnis.
Voraussetzungen, Ersteinrichtung, Aktualisieren und Fehlersuche stehen in
[`docs/AUF-DEN-SERVER.md`](docs/AUF-DEN-SERVER.md). Der Hub hat keine
Anmeldung; er gehört deshalb nur ins eigene Netz, nicht ins offene Internet.

## Ordner

- `shared/` – Lerninhalte-Typen und Track-Liste, von Web und Server genutzt
- `server/` – Fastify-API, SQLite-Migrationen
- `web/` – React-Oberfläche, Versuche unter `web/src/projects/`
- `docs/` – Betrieb auf dem Pi, [neue Versuche anlegen](docs/NEUES-PROJEKT.md),
  [Backlog](docs/backlog.md)

## Vorgemerkt

- **AI-002 RAG einfach visualisiert:** Wie findet ein System die passenden
  Stellen, bevor das Modell antwortet?
- **Einstellungen:** ein eigener Bereich mit Zahnrad-Icon unten in der
  Seitenleiste, über der Statuskarte. Was hineinkommt, ist noch offen.

## Lizenz

[MIT](LICENSE)
