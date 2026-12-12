# Security & Privacy Policy

## Scope & Privacy-by-Design Guarantees

**Portal Cívico 360** is designed for public-sector municipal service delivery under strict privacy and safety boundaries:

- **100% Synthetic Repository Data:** This public repository contains zero real personal data (PII) and zero clinical records.
- **Non-Clinical Boundary (`Chilean Law N° 20.584`):** The system explicitly refuses medical diagnosis, prescription/dosage advice, and clinical record access.
- **Automatic PII Redaction:** Chilean RUTs, phone numbers, email addresses, and street addresses are masked (`[RUT-REDACTED]`, `[PHONE-REDACTED]`, `[EMAIL-REDACTED]`, `[ADDRESS-REDACTED]`) prior to audit logging.
- **Zero Embedded Secrets:** The Round 1 demo runs locally without external API keys or credentials.

## Reporting a Vulnerability or Privacy Issue

If you discover a security vulnerability, accidental PII exposure, or safety-guardrail bypass:

1. **Do not** open a public GitHub issue containing exploit details or sensitive data.
2. Report the finding privately using **GitHub Security Advisories** (*Security → Advisories → Report a vulnerability*) on this repository.
3. Include a clear description, reproduction steps, and suggested remediation. Maintainers will acknowledge reports within 48 hours and coordinate a timely fix.
