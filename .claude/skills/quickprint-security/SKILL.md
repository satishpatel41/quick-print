---
name: quickprint-security
description: Use when reviewing QuickPrint security, privacy, file handling, auth, tenancy, data retention, abuse prevention, compliance considerations, or threat models.
---
# QuickPrint Security & Privacy Skill

Treat QuickPrint as a service handling private school, family and personal documents. Minimize collection and exposure.

## Threat model areas
- Unauthorized access to another shop's orders.
- Guest-order link guessing or leakage.
- Malicious or malformed files.
- Oversized files and processing denial of service.
- Payment spoofing, replay or webhook abuse.
- Cross-site scripting and injection risks.
- Storage bucket exposure and URL leakage.
- Staff misuse and accidental disclosure.
- Retention beyond the stated period.

## Controls
- Private storage buckets.
- Expiring, scoped file access.
- Strong authorization and tenant isolation.
- Schema validation, file limits, rate limits and resource quotas.
- Secure secrets management; never put secrets in client code.
- CSRF protection where applicable; secure cookies and auth settings.
- Content security and safe rendering of untrusted file metadata.
- Audit logs for privileged operations.
- Deletion jobs and documented retention policy.
- Avoid sensitive file contents in analytics, logs, or notifications.

## Guest access
If guest orders are supported, use a high-entropy access token or equivalent secure mechanism, store only a hash where feasible, limit scopes and expiry, and avoid exposing predictable order identifiers as authorization.

## Review output
Provide prioritized findings with severity, impact, reproducible conditions, and remediation. Do not claim legal compliance; flag areas for qualified legal review when necessary.
