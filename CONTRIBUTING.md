# Contributing to Portal Cívico 360

Thank you for your interest in contributing to **Portal Cívico 360**, an open-source public digital good under the **Apache-2.0** license.

## Strict Privacy & Synthetic Data Rule (Non-Negotiable)

- **NEVER commit real personal data** (real Chilean RUTs, real names, real phone numbers, real street addresses, real utility bills, or any clinical/medical records).
- All fixtures, examples, screenshots, and tests must use clearly labeled **100% synthetic data** (e.g., `Vecina Demo - María Sintética`, RUT `11.111.111-1`, `Av. Demostración 101`).
- Never commit `.env` files, API keys, or internal operational logs.

## Development Workflow

1. Fork the repository and create a descriptive feature branch (`feat/<topic>`, `fix/<topic>`, or `docs/<topic>`).
2. Install dependencies and verify your environment (Node.js `>= 20.19`):
   ```bash
   npm install
   npm run typecheck
   CI=true npm run build
   ```
3. Keep code identifiers, commit messages, and technical documentation in **English** (Conventional Commits: `feat:`, `fix:`, `docs:`, `refactor:`, `chore:`). Resident-facing test prompts may use authentic Chilean Spanish (`es-CL`).
4. Ensure all checks pass locally before opening a Pull Request using the repository PR template.

## Code of Conduct

All contributors are expected to uphold our [Code of Conduct](./CODE_OF_CONDUCT.md).
