# Changelog

All notable changes to **Portal Cívico 360** are documented in this file. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

## [0.2.2] - 2026-11-29
### Added
- Inline `EN Summary` governance annotations on Chilean Spanish (`es-CL`) resident responses, clinical guardrails, and HITL resolutions.
- Open-source public repository suite: `docs/ARCHITECTURE.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `.env.example`, GitHub Actions CI workflow (`.github/workflows/ci.yml`), and GitHub PR/Issue templates.

### Changed
- Localized 100% of operational UI chrome, evaluation metrics, **Municipal Kill-Switch**, **Electronic Dossier**, PII redaction tokens (`[RUT-REDACTED]`, `[PHONE-REDACTED]`, `[ADDRESS-REDACTED]`), `README.md`, and `DEMO_RUNBOOK.md` to Institutional English for Cities Deliver reviewers, while preserving authentic Chilean Spanish (`es-CL`) resident conversations.
- Hardened `.gitignore` to exclude local environment files, Angular cache artifacts, and internal development logs (`TIMELOG.md`).

## [0.2.1] - 2026-11-29
### Changed
- Redesigned visual system to a modern **Chilean Digital State** institutional aesthetic (inspired by *Kit Digital Gob.cl* and *GOV.UK*): 3px top institutional bar, deep navy header (`#0c2340`), differentiated municipal emblems (`SM` / `RG`), `Public Sans` + `IBM Plex Mono` with tabular numerals, 2-column Resident Desk, and Sidebar Municipal Backoffice with Electronic Dossier sheet.
- Removed generic AI template icons (`Sparkles`, `Bot`) and decorative emojis across system responses.

## [0.2.0] - 2026-11-29
### Added
- `Apache-2.0` `LICENSE` at repository root.
- Real-time PII redaction engine (`src/app/core/pii-redactor.ts`) with visible Audit Trail.
- 100% synthetic datasets (`src/app/core/synthetic-data.ts`) for **Ilustre Municipalidad de San Miguel** and **Ilustre Municipalidad de Rengo**.
- Multi-domain grounded RAG & Guardrail engine (`src/app/core/rag-engine.ts`) covering **DIDECO**, **Non-Clinical APS** (strict clinical refusal under `Chilean Law N° 20.584`), **COGRID** geolocated reports (`Law N° 21.364`), and out-of-scope refusals.
- Interactive WhatsApp / Web Resident Simulator (text, voice note with `es-CL` transcription, local & synthetic document uploads with OCR).
- Human-in-the-Loop Municipal Backoffice (**SECPLA / DIDECO**) with live evaluation metrics, **Municipal Kill-Switch** (global and per-service), and **Escalate to SECPLA Lead** action.
- `DEMO_RUNBOOK.md` presenter guide.

### Changed
- Standardized all user-facing branding to **Portal Cívico 360**.
- Configured `angular.json` (`optimization.fonts: false`) for deterministic offline and online production builds.

## [0.1.0] - 2026-10-22
### Added
- Initial Angular 20 standalone SPA prototype with Tailwind CSS v4 and `lucide-angular`.
- Scripted resident water-subsidy chat flow and basic DIDECO review queue.
