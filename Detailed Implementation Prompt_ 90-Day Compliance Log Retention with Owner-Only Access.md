# Detailed Implementation Prompt: 90-Day Compliance Log Retention with Owner-Only Access

Copy and paste the prompt below into an AI coding assistant, software specification tool, or development brief.

---

## Role

Act as a senior software architect, security engineer, database designer, and test engineer. Design and implement a production-ready compliance logging and retention module for an application. The implementation must be secure by default, easy to audit, resilient to failures, and suitable for deployment in a real business environment.

Do not make unsupported assumptions about a specific regulation. Treat the 90-day period as a configurable organizational requirement, and clearly identify any settings that must be confirmed by the organization’s compliance officer, auditor, legal adviser, or security team.

## Objective

Build a compliance log system that records important application and security events, stores records for a minimum of 90 days, protects them from unauthorized modification or deletion, and allows **only the authenticated system owner account with the Owner role** to view, search, filter, export, or manage compliance logs.

Employees, standard users, guests, unauthenticated visitors, and ordinary application roles must not have access to compliance logs through the user interface, API, database, file system, download endpoint, or direct object-storage URL.

The system must keep a short local buffer only for operational continuity. The authoritative compliance record must be stored centrally in protected storage, preferably using append-only or immutable retention controls.

## Assumptions and configurable values

Implement the following as configuration rather than hard-coded behavior:

| Setting | Default | Requirement |
|---|---:|---|
| Compliance retention period | 90 days | The system must retain records for at least this period. |
| Time zone for retention calculations | UTC | Store timestamps in UTC and document the display-time-zone policy. |
| Local buffer duration | 1–7 days | The local buffer is temporary and is not the authoritative compliance archive. |
| Archive partition | Daily | Use date-partitioned files, objects, or database partitions. |
| Authorized role | System Owner | Only the authenticated system owner may access log-management functions. |
| Export format | JSON Lines and CSV | Exports must preserve original timestamps and event identifiers. |
| Maximum export range | Configurable | Prevent excessively large or abusive export requests. |
| Legal or audit hold | Disabled by default | When enabled, matching records must not be deleted. |

If the application already has an identity and role system, integrate with it rather than creating a second unrelated user database. If the application does not have role-based access control, implement a minimal secure RBAC layer with user identity, role assignment, session management, and owner authorization.

## Events that must be logged

Create a structured log event for each relevant activity. At minimum, record authentication events, successful and failed logins, logout events, password or credential changes, multi-factor authentication events, authorization failures, role and permission changes, owner actions, configuration changes, creation and modification of important records, deletion attempts, exports, administrative actions, validation failures that may indicate abuse, and system errors affecting security or data integrity.

For each event, capture the following fields where applicable:

```json
{
  "event_id": "globally-unique-id",
  "event_time_utc": "2026-08-23T10:30:00.123Z",
  "ingested_time_utc": "2026-08-23T10:30:01.004Z",
  "event_type": "ROLE_CHANGED",
  "severity": "INFO",
  "actor_user_id": "user-123",
  "actor_role": "Owner",
  "target_type": "user",
  "target_id": "user-456",
  "action": "change_role",
  "outcome": "success",
  "source_ip": "203.0.113.10",
  "user_agent": "redacted-or-recorded-according-to-policy",
  "request_id": "request-unique-id",
  "session_id_hash": "non-reversible-or-policy-approved-value",
  "before_value": "Employee",
  "after_value": "Owner",
  "reason": "approved access change",
  "application_version": "1.0.0",
  "schema_version": 1
}
```

Do not store passwords, access tokens, private keys, full payment-card data, or unnecessary sensitive personal information in logs. Redact or pseudonymize data according to the application’s privacy policy. Ensure that user-controlled input is safely encoded so that it cannot forge additional log entries or corrupt the log format.

## Owner-only access model

Enforce owner-only access at every layer, not only in the user interface.

The front end must hide log navigation and log controls from non-owners, but this is only a usability measure and must not be treated as security. Every backend endpoint, service method, export route, file-download route, websocket subscription, background-job trigger, and object-storage access path must independently verify that the authenticated principal has the Owner role and matches the configured system-owner identity.

Use a deny-by-default authorization policy:

| User type | View logs | Search/filter | Export logs | Change retention | Delete logs | View access history |
|---|---:|---:|---:|---:|---:|---:|
| Unauthenticated visitor | No | No | No | No | No | No |
| Employee or standard user | No | No | No | No | No | No |
| System Owner | Yes | Yes | Yes, subject to limits | No by default | No by default | Yes |
| System log writer | Write only through service account | No | No | No | No | No |
| Manager, compliance administrator, or any other staff role | No | No | No | No | No | No |

The default implementation must allow only the System Owner to read and export logs, but the System Owner must not be allowed to edit, rewrite, or permanently delete authoritative compliance records. Retention-policy changes, legal holds, early deletion, and archive destruction must require a separate elevated permission or controlled administrative process. If the product requires that the System Owner perform these actions, implement step-up authentication, reason capture, confirmation, and a separate audit trail.

Protect the log repository from the application’s ordinary database users and from the owner-facing application account where possible. Use separate service credentials for writing logs and reading logs. Never expose direct filesystem paths, database credentials, storage credentials, or unrestricted object-storage URLs to the browser.

## Authentication and session security

Require authenticated sessions for all owner log operations. Apply the application’s existing authentication policy, and require multi-factor authentication or step-up authentication for log exports and other high-risk operations when available. Enforce secure cookies or equivalent session protection, expiration, logout invalidation, CSRF protection for state-changing requests, rate limiting, and reauthentication after prolonged inactivity.

Do not rely on a role value sent by the client. Load the user identity and current role from the trusted server-side session or identity provider. Verify that a user is still active and still has the Owner role and matches the configured system-owner identity on each sensitive request. If the Owner role is removed or the configured owner identity changes, access must stop immediately or after the shortest documented session-revocation interval.

## Storage architecture

Use a hybrid design:

1. Write events to a local or transactional buffer so that a temporary central-storage outage does not silently lose records.
2. Forward events to a central log collector or protected repository with retry and durable acknowledgment.
3. Store authoritative records in daily partitions such as `audit-2026-08-23.jsonl` or equivalent database partitions.
4. Preserve the authoritative archive for at least 90 days using append-only, immutable, or WORM-style controls where available.
5. Keep recent records searchable in a log-management interface, while retaining the protected archive as the compliance source of record.

The system must never delete the oldest archive before the new archive has been successfully written, closed, verified, and made durable. Use a temporary name followed by an atomic rename for file-based implementations. For example:

```text
1. Write audit-2026-08-23.jsonl.tmp.
2. Flush and close the file.
3. Validate syntax, event count, date range, and required fields.
4. Calculate and store a cryptographic hash.
5. Move or copy it to protected authoritative storage.
6. Verify durable acknowledgment and archive availability.
7. Only then evaluate records whose retention period has expired.
8. Skip anything covered by a legal, audit, incident, or investigation hold.
9. Record the deletion result in a separate protected operational audit log.
```

If an immutable storage feature is unavailable, implement compensating controls such as append-only permissions, separate write and delete identities, cryptographic hashes, hash chaining, independent backups, restricted administrator access, and periodic integrity verification. Clearly document that these controls are a fallback and not equivalent to a formal immutability guarantee.

## Retention and deletion policy

Calculate expiration using the event’s approved retention timestamp and UTC. Store both the original event timestamp and the ingestion timestamp so that delayed delivery can be identified. Do not base retention solely on a filename or the local server clock.

The deletion job must:

- retain every authoritative compliance record for at least 90 days;
- use an idempotent process that can be safely retried;
- select records by an explicit `expires_at` value or equivalent retention metadata;
- skip records under an active hold;
- require a successful archive-integrity check before deletion;
- log the number of records evaluated, retained, held, deleted, and failed;
- generate an alert if deletion fails or if storage approaches capacity;
- prevent ordinary users from changing the retention period or triggering permanent deletion;
- support a dry-run mode that reports what would be deleted without deleting anything;
- preserve evidence of the deletion decision and execution result.

The system must support legal, audit, security-incident, and investigation holds. A hold must override normal expiration. The hold record should contain the hold identifier, creator, creation time, scope, reason, and release time or releasing authority. The hold itself must also be protected and audited.

## Integrity and completeness controls

For each daily archive, calculate a cryptographic digest such as SHA-256 and store the digest in protected metadata. Consider chaining each daily digest to the prior day’s digest. Record expected and actual event counts, first and last event timestamps, schema version, source systems, archive size, and upload status.

Create a scheduled integrity job that checks for missing dates, duplicate event IDs, invalid records, changed hashes, unexpected time gaps, and incomplete uploads. Alert an authorized operations or security contact when a check fails. Do not silently repair or overwrite an archive; preserve the failed artifact and record the investigation.

Use reliable time synchronization. Store timestamps in UTC, retain the source timestamp and ingestion timestamp, and document expected clock drift. Generate a globally unique event identifier and request or correlation identifier so that an auditor can trace an event across application components.

## Owner log-viewing interface

Create a restricted Owner-only log console with the following features:

| Feature | Requirement |
|---|---|
| Date-range search | Search by UTC date range, with a configurable maximum range. |
| Filters | Filter by event type, severity, actor, target, outcome, source, request ID, and hold status. |
| Detail view | Display the complete event with redactions applied and show integrity metadata. |
| Pagination | Use server-side pagination; never load the entire archive into the browser. |
| Sorting | Allow sorting by event time and severity without changing the stored records. |
| Export | Allow the authorized System Owner to export filtered results with export ID, reason, timestamp, and row count. |
| Redaction | Apply policy-based redaction consistently to the UI and exports. |
| Access history | Show who viewed or exported logs, subject to the same authorization rules. |
| Error handling | Display safe error messages without exposing storage paths, credentials, or stack traces. |

Every owner access to the log console, search request, record-detail view, export request, export download, failed authorization attempt, and configuration access must itself be recorded in a separate access-audit stream. Avoid creating an infinite audit loop: the system should distinguish compliance events from internal log-access events and document the relationship between them.

## API and backend requirements

Implement server-side endpoints or service methods for log search, event detail, export creation, export download, integrity status, hold management, and retention-job status only where each operation is required. Apply authorization middleware at the router layer and a second authorization check in the service layer for defense in depth.

Use parameterized queries or a safe query builder. Validate all filter values, date ranges, pagination parameters, sort fields, and export formats. Enforce maximum result size, maximum export size, rate limits, and request timeouts. Prevent path traversal, arbitrary object-key access, SQL injection, log injection, CSV formula injection, and unauthorized enumeration of event IDs.

Exports must be generated through a controlled server-side job. Use short-lived, single-purpose download links only if the storage system supports them securely; otherwise stream the file through an authorized backend endpoint. Record the export reason, requesting System Owner, filters, time range, result count, export hash, and download status. Do not place unrestricted permanent archive URLs in API responses.

## Operational monitoring and failure handling

Create alerts for central-delivery failures, local-buffer growth, archive upload failures, missing daily partitions, integrity mismatches, unauthorized access attempts, repeated failed logins to the owner console, abnormal export volume, deletion-job errors, retention-policy changes, and storage-capacity thresholds.

When the central repository is unavailable, buffer events locally with bounded capacity and retry using exponential backoff. If the buffer reaches capacity, fail safely according to business risk: preserve the newest security events, preserve the oldest undelivered events, or stop selected operations rather than silently discarding compliance records. The choice must be configurable and documented. Provide an operational dashboard showing delivery lag, oldest undelivered event, archive completeness, integrity-check status, and retention-job status.

## Privacy and data protection

Log only information necessary for security, operations, and compliance. Redact secrets before persistence, not only when displaying logs. Define retention and deletion behavior for personal data in the log policy. Restrict exports, encrypt them when stored temporarily, and delete temporary export files after the approved short-lived period. Record export access and failed access attempts.

## Testing requirements

Create automated unit, integration, authorization, security, and failure-recovery tests. At minimum, test the following:

1. An unauthenticated user cannot view, search, export, download, or infer log contents.
2. An Employee or standard user receives a consistent authorization failure for every log endpoint and interface route.
3. The System Owner can search and view permitted logs but cannot edit or delete authoritative records.
4. Removal or deactivation of the Owner role immediately prevents further log access.
5. A failed login, failed authorization check, export, and owner log view are recorded.
6. A new daily archive is not deleted or rotated before durable verification succeeds.
7. A failed upload is retried and produces an operational alert without silent data loss.
8. A malformed event, malicious delimiter, newline, CSV formula, or oversized field cannot corrupt the archive or forge another event.
9. A missing or modified archive is detected by the integrity check.
10. An active hold prevents deletion after the normal 90-day expiration point.
11. A deletion job is idempotent and safe to rerun.
12. A user cannot bypass authorization by changing an event ID, date range, object key, API parameter, or download URL.
13. Export limits, rate limits, pagination, and timeout controls work as intended.
14. Restore testing can recover an archive and verify its hash, event count, timestamps, and schema.
15. Clock differences and year boundaries do not cause premature deletion or missing partitions.

Include a threat model covering malicious or compromised owner sessions, compromised application servers, database administrators, stolen sessions, malicious log content, archive deletion, storage outages, and backup compromise. Document residual risks and compensating controls.

## Deliverables

Produce the following outputs:

- a concise architecture diagram;
- a data model or event-schema definition;
- a role and permission matrix proving Owner-only access;
- database migrations or storage layout;
- backend logging and authorization implementation;
- owner-facing search and export interface;
- retention, archival, integrity-check, and deletion jobs;
- configuration documentation with safe defaults;
- threat model and security assumptions;
- automated tests for authorization, integrity, retention, and failure recovery;
- deployment instructions and rollback instructions;
- an operational runbook for outages, missed archives, integrity failures, and storage recovery;
- an audit-readiness checklist showing how to demonstrate that records were retained for 90 days and that only the System Owner accessed them.

## Acceptance criteria

The implementation is complete only when all of the following are true:

- The authoritative audit records are retained for at least 90 days.
- Only the authenticated system owner with the Owner role can access log functions.
- Authorization is enforced on the server and cannot be bypassed through direct URLs or APIs.
- The System Owner can read and export logs but cannot modify or permanently delete authoritative records by default.
- Every log access, export, failed access attempt, retention change, hold action, and deletion attempt is audited.
- Archives are protected against unauthorized modification and deletion using immutable storage or documented compensating controls.
- Timestamps are stored in UTC and retention decisions are deterministic.
- The system detects missing, altered, incomplete, or delayed archives.
- The system handles central-storage outages without silently losing events.
- Sensitive values are redacted before persistence and in displayed or exported results.
- Automated tests demonstrate correct behavior for authorized, unauthorized, failure, recovery, hold, and expiration scenarios.
- The design clearly distinguishes temporary operational logs from the authoritative compliance archive.

Before finalizing implementation, list all assumptions that require approval from the organization’s compliance, security, privacy, or legal stakeholders.

---

## Optional project-specific information to provide with this prompt

Before implementation, fill in the following values if known:

```text
Application name: [name]
Technology stack: [language, framework, database]
Current authentication provider: [provider or custom authentication]
Existing roles: [roles] (the Owner role must be unique and non-shareable)
Owner role identifier: [role name or ID] and owner account identifier: [user ID]
Deployment environment: [on-premises, cloud, hybrid]
Preferred archive storage: [object storage, database, SIEM, file server]
Applicable compliance framework or contract: [name, if any]
Required event categories: [list]
Privacy/data-location constraints: [requirements]
Required report or export format: [format]
Expected daily log volume: [estimate]

Do not start implementation until the owner-only access model, retention clock, archive location, and deletion/hold policy have been confirmed.
```
