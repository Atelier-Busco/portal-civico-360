# Portal Cívico 360

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache_2.0-0051a8.svg)](./LICENSE)
[![Angular 20](https://img.shields.io/badge/Angular-20_Standalone-0c2340.svg)](https://angular.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-0051a8.svg)](https://www.typescriptlang.org)
[![Data Policy](https://img.shields.io/badge/Data-100%25_Synthetic_%7C_Zero_PII-166534.svg)](#privacy--100-synthetic-data-guarantee)

**Portal Cívico 360** is an open-source, public-interest municipal AI platform developed for the **Cities Deliver (The Rockefeller Foundation & OpenAI Foundation — Round 1 Seed Proposal)** that bridges vulnerable, mobile-first residents and overburdened local governments in Chile—piloting with **Ilustre Municipalidad de San Miguel** and **Ilustre Municipalidad de Rengo**—by turning fragmented WhatsApp text, Chilean Spanish (`es-CL`) voice notes, and utility-bill photos into ordinance-grounded guidance and pre-assembled municipal dossiers across **DIDECO** (water subsidies & Social Registry of Households), **Non-Clinical APS** (municipal pharmacy administration), and **COGRID** (geolocated community hazard reports), while enforcing non-negotiable public-sector safeguards: strict clinical and out-of-scope refusals (`Chilean Law N° 20.584`), automatic PII redaction before audit logging, mandatory **Human-in-the-Loop (HITL)** staff sign-off on every resolution, and an instant **Municipal Kill-Switch** that lets public officials suspend any automated flow without redeployment—all built as an auditable, zero-vendor-lock-in **Apache-2.0** public digital good.

---

## Why This Project Matters

Across Chile and Latin America, municipal front-line offices (**DIDECO**, **SECPLA**, **COGRID**) face severe administrative bottlenecks while residents who most need social benefits—such as potable water subsidies or municipal pharmacy enrollment—struggle with complex bureaucracy, in-person queues, and fragmented local ordinances. **Portal Cívico 360** demonstrates how local governments can deploy modern AI safely and equitably: meeting residents where they already are (WhatsApp voice notes and document photos in Chilean Spanish), cutting staff intake workload through structured pre-assembled dossiers, and preserving full democratic accountability through verifiable ordinance citations, transparent evaluation metrics, PII redaction, and immediate human override.

---

## Architecture Overview

```mermaid
flowchart LR
  subgraph Resident["Resident Desk (WhatsApp / Web · es-CL)"]
    T["Chilean Spanish Text"]
    V["Voice Note (Web Speech + Sim)"]
    U["Utility Bill / RSH / GPS Pin"]
  end

  subgraph Governance["Governance, Privacy & Grounded RAG Core"]
    M["Municipality Tenant (San Miguel / Rengo)"]
    KS["Municipal Kill-Switch"]
    PII["PII Redactor (RUT, Phone, Email, Address)"]
    RAG["Multi-Domain RAG + Clinical & Scope Guardrails"]
  end

  subgraph Backoffice["Municipal Backoffice (SECPLA / DIDECO · HITL)"]
    Q["Pre-Assembled Dossier Queue"]
    D["Electronic Dossier Sign-Off"]
    E["Live Evaluation Metrics"]
    A["PII-Redacted Audit Trail"]
  end

  T & V & U --> KS
  KS -->|Suspended| FB["Deterministic Human Fallback"]
  KS -->|Operational| RAG
  M --> RAG
  RAG -->|DIDECO / COGRID| Q
  RAG --> PII --> A
  D -->|Approved / Info / Escalated| Resident
  Q --> D
  A --> E
```

For full technical architecture, module responsibilities, and production integration pathways, see [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md).

---

## Core System Capabilities

1. **Institutional Civic Design (Chilean Digital State Standard):** High-contrast public-sector UI inspired by *Kit Digital Gob.cl* and *GOV.UK* (`Public Sans` + `IBM Plex Mono`, tabular figures). Full UI chrome, metrics, dossiers, and audit logs are in Institutional English for Cities Deliver evaluators, while resident interactions run in authentic **Chilean Spanish (`es-CL`)** with inline **`EN Summary`** annotations.
2. **Multi-Municipality Tenancy:** Instant top-bar switching between **Ilustre Municipalidad de San Miguel (`SM`)** and **Ilustre Municipalidad de Rengo (`RG`)**, synchronizing local municipal ordinances, dossiers, synthetic coordinates, and human fallback channels.
3. **Multimodal Resident Desk (WhatsApp / Web):** Supports free-text queries (`es-CL` & English), voice-note recording/simulation with transcription, local file uploads, and 1-click synthetic attachments (**Synthetic Water Bill JPG**, **Synthetic RSH PDF**, **COGRID GPS Pin**) with simulated OCR extraction.
4. **Grounded RAG & Strict Safety Guardrails:**
   - **DIDECO:** Potable Water Subsidy (`SAP`) & Social Registry of Households (`RSH`), citing local ordinances and `Law N° 18.778`.
   - **Non-Clinical APS:** Municipal pharmacy hours and administrative enrollment only, enforcing a strict **Clinical Safety Guardrail (`Chilean Law N° 20.584`)** that refuses diagnoses, dosage advice, and clinical record access, referring residents to *Salud Responde (`600 360 7777`)* / CESFAM / SAPU.
   - **COGRID / Community Management:** Geolocated hazard reports (`Law N° 21.364`) queued for SECPLA dispatch.
   - **Out-of-Scope Refusal:** Transparently refuses non-municipal queries with zero fabricated citations.
5. **Municipal Backoffice (SECPLA / DIDECO · HITL):**
   - **Dossier Queue & Electronic Dossier:** Staff inspect extracted fields, preview synthetic documents, and execute **Approve Resolution**, **Request Additional Info**, or **Escalate to SECPLA Lead**—notifying the resident live.
   - **Live Evaluation Metrics:** Real-time **RAG Faithfulness**, **Avg Latency**, **HITL Escalation Rate**, and **Privacy & Safety** counters.
   - **Municipal Kill-Switch:** Master global switch and per-service toggles (`DIDECO`, `Non-Clinical APS`, `COGRID`) with immediate deterministic fallback to human municipal channels.
   - **PII-Redacted Audit Trail:** Automatic masking of Chilean RUTs (`[RUT-REDACTED]`), phone numbers (`[PHONE-REDACTED]`), emails (`[EMAIL-REDACTED]`), and street addresses (`[ADDRESS-REDACTED]`).

---

## Quick Start

The Round 1 demo is a 100% local, deterministic **Angular 20** + **Tailwind CSS v4** SPA requiring **zero external backend services or API keys**.

**Prerequisites:** Node.js `>= 20.19` (verified on Node 22) and `npm`.

```bash
git clone <repository-url>
cd plataforma-civica-360

npm install
npm run typecheck
CI=true npm run build
npm start
```

Open **http://localhost:4200** in your browser.

For exact live walkthrough steps, copy-pasteable Chilean Spanish test prompts, and a pre-recording checklist, see [DEMO_RUNBOOK.md](./DEMO_RUNBOOK.md).

---

## Privacy & 100% Synthetic Data Guarantee

This repository contains **zero real personal data** and **zero clinical records**. Every resident profile, Chilean RUT (`11.111.111-1` through `77.777.777-7`), address (`Av. Demostración 101`), phone number (`+56 9 0000 0001`), and utility company (`AGUAS DEMO MUNICIPAL S.A.`) is explicitly synthetic. Any PII entered during a live demonstration is masked in-memory before entering the audit log.

---

## Documentation & Governance

- [DEMO_RUNBOOK.md](./DEMO_RUNBOOK.md) — Local launch commands, synthetic test prompts (`es-CL`), and recording checklist.
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — Technical architecture, state management, RAG/guardrail pipeline, and pilot roadmap.
- [CHANGELOG.md](./CHANGELOG.md) — Version history.
- [CONTRIBUTING.md](./CONTRIBUTING.md) — Contribution guidelines and synthetic-data rules.
- [SECURITY.md](./SECURITY.md) — Security policy, privacy boundaries, and vulnerability reporting.
- [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) — Community standards.
- [LICENSE](./LICENSE) — **Apache License, Version 2.0**.
