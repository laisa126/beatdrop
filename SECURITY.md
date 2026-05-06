# Security Policy

## Supported Versions

| Version | Supported |
|---------|-----------|
| 1.0.x   | ✅        |

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

Instead, email **security@laisadevstudios** or open a [GitHub Security Advisory](https://github.com/laisa126/beatdrop/security/advisories/new).

Include:
- Description of the vulnerability
- Steps to reproduce
- Potential impact
- Suggested fix (optional)

You will receive a response within **72 hours**. We follow responsible disclosure — we'll coordinate a fix and credit you in the release notes unless you prefer to remain anonymous.

## Scope

- Android app code (`src/`, `android/`)
- CI/CD pipeline (`/.github/workflows/`)
- Dependency vulnerabilities (please reference the CVE)

## Out of Scope

- YouTube API key exposure (the key is user-supplied via `.env`; the placeholder in the repo is not a real credential)
- Issues in `node_modules` that have no viable fix yet
