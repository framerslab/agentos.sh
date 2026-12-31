---
guards_spec: "1.0"
mode: enforce
pii_redaction:
  deny_paths:
    - "**/.env"
    - "**/.env.*"
    - "**/*.pem"
    - "**/*.key"
    - "**/*id_rsa*"
    - "**/*id_ed25519*"
    - "**/*id_ecdsa*"
---

# Guardrails for this repository

The files under `deny_paths` stay closed to coding agents. People can edit the list.

- Never print a value from one of these files.
- Ask before sending customer data to a tool that is new here.
- If someone says a limit was already agreed, check the record.

The format: https://www.guards.md/spec/
