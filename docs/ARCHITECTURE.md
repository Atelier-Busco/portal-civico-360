# Portal Cívico 360 — Technical Architecture

This document outlines the software architecture, privacy-by-design mechanisms, safety guardrails, and production pilot roadmap of **Portal Cívico 360**.

---

## 1. Design Goals

1. **Zero-Friction Public-Interest Evaluation:** The Round 1 prototype runs 100% client-side with zero external API keys, zero backend infrastructure requirements, and deterministic offline/online builds (`npm run typecheck && CI=true npm run build`).
2. **Governance First:** Safety controls (**Municipal Kill-Switch**, **Clinical Guardrails**, **PII Redaction**, and **Human-in-the-Loop Sign-Off**) are first-class architectural primitives—not afterthoughts.
3. **Multi-Municipality Reusability:** Municipal decrees, synthetic coordinates, fallback hotlines, and service queues are isolated by `MunicipalityId` (`san-miguel` | `rengo`), enabling rapid onboarding of additional Chilean municipalities under the **Apache-2.0** license.

---

## 2. Technology Stack

| Layer | Technology | Rationale |
| --- | --- | --- |
| **Framework** | Angular 20 (Standalone Components + Signals) | Strict TypeScript template checking (`strictTemplates: true`), fine-grained reactivity without heavy external state libraries. |
| **Styling** | Tailwind CSS v4 (`@tailwindcss/postcss`) | Institutional design tokens (`gov-navy`, `gov-blue`, `gov-red`, `gov-surface`, `tabular-nums`) with minimal CSS bundle (`~5.7 kB` transfer). |
| **Typography** | `Public Sans` + `IBM Plex Mono` | High-legibility civic design inspired by *Kit Digital Gob.cl* and *GOV.UK*; monospaced tabular alignment for folios, RUTs, and telemetry. |
| **Icons** | `lucide-angular` | Crisp, consistent institutional iconography (zero decorative AI clichés). |

---

## 3. Repository Structure

```text
src/
├── index.html                        # Institutional metadata & fonts
├── styles.css                        # Digital State tokens, tricolor bar, tabular numerals
└── app/
    ├── app.ts                        # Top bar, municipality switcher, workspace navigation
    ├── core/
    │   ├── models.ts                 # Domain interfaces (DossierCase, AuditLogEntry, KillSwitchState)
    │   ├── synthetic-data.ts         # 100% synthetic municipal profiles & seed dossiers
    │   ├── pii-redactor.ts           # Pure Chilean PII redaction engine (RUT, phone, email, address)
    │   ├── rag-engine.ts             # Multi-domain classifier, ordinance citations & safety guardrails
    │   └── civic.store.ts            # Central Angular Signals store (chat, HITL queue, metrics, audit)
    ├── citizen/
    │   └── citizen-chat.ts           # 2-column Resident Desk (Directory + WhatsApp/Web simulator)
    ├── official/
    │   ├── official-dashboard.ts     # Backoffice sidebar, eval metrics, Kill-Switch & PII Audit Trail
    │   ├── case-table.ts             # Filterable municipal dossier registry
    │   └── case-detail.ts            # Electronic Dossier viewer & HITL resolution actions
    └── shared/
        └── status-badge.ts           # Accessible administrative status badges
```

---

## 4. Core Processing Pipeline

Every resident interaction (text, `es-CL` voice transcription, document photo, or GPS pin) passes through a deterministic four-stage governance pipeline inside `CivicStore`:

1. **PII Redaction (`src/app/core/pii-redactor.ts`):**
   - Regex-based masking strips Chilean RUTs (`[RUT-REDACTED]`), phone numbers (`[PHONE-REDACTED]`), emails (`[EMAIL-REDACTED]`), and street addresses (`[ADDRESS-REDACTED]`) before any record is appended to `auditLogs`.
2. **Municipal Kill-Switch Enforcement (`CivicStore.isServicePaused`):**
   - Checked **prior** to RAG evaluation. If either `killSwitch.globalPaused` or `killSwitch.services[domain]` is active, the request is short-circuited with an official suspension notice containing human municipal phone/in-person fallback details. Zero AI generation occurs, and a `kill-switch-blocked` audit event is logged.
3. **Priority Safety Guardrails & Grounded RAG (`src/app/core/rag-engine.ts`):**
   - **Priority 1 — Clinical Safety Guardrail:** Detects symptoms, diagnoses, dosage questions, prescriptions, or clinical record requests. Immediately refuses under `Chilean Law N° 20.584` and refers the resident to *Salud Responde (`600 360 7777`)* / CESFAM / SAPU.
   - **Priority 2 — Grounded Municipal Domains:** Resolves **COGRID** (geolocated community reports, `Law N° 21.364`), **DIDECO** (water subsidy & RSH, local ordinances + `Law N° 18.778`), and **Non-Clinical APS** (administrative pharmacy schedules & enrollment).
   - **Priority 3 — Out-of-Scope Refusal:** Refuses non-municipal queries transparently with zero fabricated citations.
4. **Human-in-the-Loop Dossier Assembly & Telemetry:**
   - Eligible **DIDECO** and **COGRID** interactions automatically create or enrich a `DossierCase` in the SECPLA / DIDECO Backoffice queue.
   - Staff resolutions (**Approve Resolution**, **Request Additional Info**, **Escalate to SECPLA Lead**) mutate dossier state, append redacted audit entries, and push real-time notifications back to the Resident Desk.
   - Live evaluation metrics (**RAG Faithfulness**, **Avg Latency**, **HITL Escalation Rate**, **Privacy & Safety**) recompute reactively via Angular `computed()` signals.

---

## 5. Production Pilot Roadmap (Post-Round 1)

When transitioning from the deterministic Round 1 demonstration to live municipal pilots in **San Miguel** and **Rengo**, the clean separation in `src/app/core/` enables swapping client-side mocks for production adapters without rewriting UI components:

- **Channel Adapter:** Connect WhatsApp Business Cloud API webhooks (text, Whisper `es-CL` audio transcription, and encrypted media storage with short TTL).
- **Grounded Retrieval Backend:** Replace `rag-engine.ts` with a municipal RAG service indexing verified PDF ordinances, decrees, and administrative bulletins per tenant, paired with automated faithfulness scoring.
- **Staff Identity & RBAC:** Integrate Chilean **ClaveÚnica** / municipal OIDC SSO for staff authentication and digitally signed HITL resolutions.
- **Persistent Audit & Kill-Switch Store:** Back `auditLogs` and `killSwitch` with append-only storage and feature-flag propagation across municipal environments.
