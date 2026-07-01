# ReconciliAR — Incident Response Procedure

**Status:** Draft — must be reviewed before first production user onboarding.

## 1. Scope

This procedure covers security incidents involving:
- Unauthorized access to customer data (org/client data leakage)
- OAuth token compromise (Gmail or QBO credentials)
- Email spoofing bypass (fraudulent Interac emails processed as legitimate)
- Database breach or unauthorized data export

## 2. Severity Classification

| Level    | Description                                            | Response Time |
|----------|--------------------------------------------------------|---------------|
| Critical | Active data breach, token compromise, financial loss   | 1 hour        |
| High     | Potential breach detected, spoofed email processed     | 4 hours       |
| Medium   | Suspicious activity, failed auth spike, parser errors  | 24 hours      |
| Low      | Non-critical bug affecting data accuracy               | 72 hours      |

## 3. Incident Response Steps

### 3.1 Detection
- Sentry alerts on unhandled errors
- Axiom log anomalies (unusual query patterns, cross-org data access attempts)
- User reports via support channel
- Automated fraud flag count spike (parseStatus = 'flagged')

### 3.2 Containment
1. Revoke compromised OAuth tokens immediately (Gmail and/or QBO)
2. Rotate TOKEN_ENCRYPTION_KEY if encryption key is suspected compromised
3. Disable affected email_connections or qbo_connections (set is_active = false)
4. If cross-tenant access is confirmed, disable the affected organization

### 3.3 Investigation
1. Query reconciliation_actions audit log for unauthorized write-backs
2. Query incoming_transfers for rawBodyHash to identify affected records
3. Review Clerk audit logs for unauthorized user access
4. Correlate with Axiom structured logs (orgId/clientId on every event)

### 3.4 Notification
- **PIPEDA requirement:** Organizations must report breaches involving personal
  information that pose a "real risk of significant harm" to the Office of the
  Privacy Commissioner of Canada and affected individuals.
- **Timeline:** As soon as feasible after determination that a breach has occurred.
- **Template:** Prepare breach notification template before first production user.

### 3.5 Recovery
1. Re-encrypt all OAuth tokens with new encryption key if compromised
2. Force re-authentication for affected organizations via Clerk
3. Re-sync QBO invoice cache to ensure data integrity
4. Document lessons learned and update this procedure

## 4. Contact List

| Role               | Contact                          |
|--------------------|----------------------------------|
| Incident Lead      | _[TBD before production launch]_ |
| Technical Lead     | _[TBD before production launch]_ |
| Legal/Privacy      | _[TBD before production launch]_ |
| Clerk Support      | support@clerk.com                |
| Neon Support       | support@neon.tech                |
| Interac Fraud      | https://www.interac.ca/en/consumers/security/ |

## 5. Post-Incident Review

After every Critical or High severity incident:
1. Conduct blameless post-mortem within 48 hours
2. Document root cause, timeline, and remediation
3. Update this procedure if gaps are identified
4. Communicate resolution to affected customers
