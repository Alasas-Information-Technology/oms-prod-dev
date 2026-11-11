# Single Sign-On (SSO) Readiness Architecture Specification (V21 / D21)

**Document Reference**: `docs/SSO-READINESS.md`  
**Date**: November 2026  
**Status**: Architecture & Readiness Design (Report Only — No SSO code built under II9)  
**Governing Requirements**: Spec Section 9 (V21), Section 2 (D21), Acceptance Criterion Q45  

---

## 1. Executive Summary

This document specifies the architectural blueprint and operational constraints required to integrate Microsoft Entra ID (Azure Active Directory) single sign-on into the Rasikh Operations Management System (OMS), while preserving strict zero-trust invariants:
- **No account creation on sign-in**: Access to OMS is granted exclusively through the employee provisioning lifecycle (D1).
- **No role mapping from identity claims**: Azure AD security groups and token claims are never translated into OMS application roles; internal roles remain strictly managed within `auth.tbl_User_Roles` (D8).
- **Employment status authoritative check**: Employment status (`employee.vw_Employee_Effective_Status.is_effective_active`) is enforced at callback time and on every request (V9). An employee who is inactive or whose end-of-service date has passed is refused sign-in, regardless of Entra ID token validity.
- **Audited first-time linking**: Accounts are linked once using an immutable provider identifier (`ad_object_id`) and audited in `auth.tbl_Identity_Audit`.

---

## 2. Entra ID Integration Changes in Authentication Flow

When single sign-on is implemented, the authentication codebase will require the following adaptations:

```
[ Browser ] --(1. Initiates SSO)--> [ OMS Frontend: /api/auth/sso/login ]
                                                |
                                      (2. Redirect to Microsoft)
                                                v
                                  [ Microsoft Entra ID (OIDC) ]
                                                |
                                      (3. Callback with auth code)
                                                v
[ Browser ] <--(4. Exchange code)--- [ OMS BFF Proxy: /api/auth/sso/callback ]
                                                |
                                    (5. Validate tokens & claims)
                                                v
                                      [ IdentityLinkService ]
                                 (Match by ad_object_id + tenant)
                                                |
                       +------------------------+------------------------+
                       | Matched ad_object_id                            | First-Time Link (D21)
                       v                                                 v
        [ Verify Effective-Active ]                     [ Verify email_verified & work_email ]
        [ If active -> Issue Session ]                  [ Bind ad_object_id & Audit Link ]
```

### 2.1. OAuth 2.0 / OpenID Connect Callback Handler
- A callback endpoint (`POST /api/v1/auth/sso/callback`) receives the authorization code, validates state and PKCE verifier, and exchanges it for Entra ID ID and access tokens.
- Token validation must enforce:
  1. Valid signature using Microsoft OpenID Connect metadata keys (`jwks_uri`).
  2. Issuer matches `https://login.microsoftonline.com/{tenant_id}/v2.0`.
  3. Audience matches the registered OMS Application Client ID.
  4. Nonce matches the session challenge.

### 2.2. Immutable Identifier Matching (Object ID & Tenant Link)
- The primary lookup key for an Entra user is the **immutable Object ID (`oid`)** combined with the **Tenant ID (`tid`)**, **never the email address**.
- Email addresses and UPNs (`userPrincipalName`) are mutable and can be changed upon marriage, divorce, or corporate restructuring. Matching exclusively by immutable `oid` ensures account integrity.

### 2.3. First-Time Account Linking Rules
For existing employees who have an OMS login but have not yet authenticated via Entra ID:
1. First-time link is permitted **only** when `auth.tbl_Users.ad_object_id` is currently `NULL`.
2. The incoming Entra ID token must have `email_verified: true`.
3. The normalized token email (`email` or `preferred_username` claim) must exactly match `LOWER(LTRIM(RTRIM(auth.tbl_Users.Email)))`, which equals the current verified work email from `employee.tbl_Employee_Contact`.
4. The target OMS account must be active (`auth.tbl_Users.is_active = 1`) and linked to an effective-active employee (`is_effective_active = 1`).
5. On successful first-time verification, `ad_object_id` is set to the token `oid` in a single transaction, and an immutable audit row is written to `auth.tbl_Identity_Audit` with event type `SSO_ACCOUNT_LINKED`.
6. Subsequent logins match directly on `ad_object_id`.

### 2.4. Explicit Ban on Auto-Provisioning & Claim-Based Roles
- If an Entra ID token presents an `oid` or email not found in `auth.tbl_Users`, the callback immediately returns `403 Forbidden` (`ACCOUNT_NOT_PROVISIONED`). No record is inserted into `auth.tbl_Users`.
- All authorization decisions are derived exclusively from OMS master roles in `auth.tbl_User_Roles`.

---

## 3. The `LOCAL_LOGIN_MODE` Setting & Multi-Factor Security Gap

### 3.1. Purpose of `LOCAL_LOGIN_MODE`
Local password authentication must remain available during transition and for disaster recovery / break-glass administration. This is governed by the configuration setting `LOCAL_LOGIN_MODE` stored in `auth.tbl_Security_Settings`:

| Value | Behavior | Intended Use Case |
| :--- | :--- | :--- |
| `ALWAYS` (Default) | Both local username/password and Entra ID SSO are permitted for all accounts. | Initial pilot and phased enterprise rollout. |
| `ADMIN_ONLY` | Local password login is permitted **only** for users holding an active administrator role (`SYSTEM_ADMIN`, `SUPER_ADMIN`, `SUPERADMIN`). All standard employees must use Entra ID SSO. | Standard production mode: ensures break-glass administrator access during Entra ID outages. |
| `OFF` | Local password authentication is completely disabled; all logins must route through Entra ID SSO. | Strictly federated cloud environments. |

### 3.2. The Multi-Factor Authentication (MFA) Gap of Local Passwords
- **The Vulnerability**: Microsoft Entra ID enforces enterprise Conditional Access policies, device compliance checks, risk-based session controls, and Multi-Factor Authentication (FIDO2, Authenticator push). If local password login remains enabled (`ALWAYS`), any compromised employee password can be used to authenticate directly to OMS, completely sidestepping Entra ID MFA and Conditional Access barriers.
- **Mitigation Strategy**:
  1. Set `LOCAL_LOGIN_MODE = 'ADMIN_ONLY'` in production so standard employee accounts cannot be accessed via passwords.
  2. For emergency break-glass administrator accounts that retain local password capability, mandate strict IP allow-listing and enforce application-level rate limiting and lockout.

---

## 4. Current Inventory of `ad_object_id` in Codebase

A complete audit of `ad_object_id` across the OMS backend and frontend reveals exactly where the column is read and written today:

### 4.1. Database Schema
- **Table**: `auth.tbl_Users` has column `ad_object_id nvarchar(255) NULL`.
- **Constraint / Index**: `auth.tbl_Users` has filtered unique index `UX_Users_Ad_Object` defined in `oms-backend/db/migrations/identity-link.sql:52`:
  ```sql
  CREATE UNIQUE INDEX UX_Users_Ad_Object ON auth.tbl_Users (ad_object_id) WHERE ad_object_id IS NOT NULL;
  ```

### 4.2. Code Sites Where `ad_object_id` is Read or Written
1. **`oms-backend/src/modules/authorization/users/users.repository.ts`**:
   - **Line 42**: `findById`: Queries `u.ad_object_id AS adObjectId`.
   - **Line 100**: `findByUsername`: Queries `u.ad_object_id AS adObjectId`.
   - **Line 148**: `findByEmail`: Queries `u.ad_object_id AS adObjectId`.
   - **Line 182**: `findAll`: Queries `u.ad_object_id AS adObjectId`.
   - **Line 358**: `findWithDetails`: Queries `u.ad_object_id AS adObjectId`.
   - **Line 572**: `create`: Writes `ad_object_id` to `auth.tbl_Users` during user entity insertion:
     ```typescript
     INSERT INTO [auth].[tbl_Users] (..., ad_object_id, ...) VALUES (..., @adObjectId, ...)
     ```
2. **`oms-backend/src/modules/identity/portal-access.repository.ts`**:
   - **Line 39**: `single`: Queries `u.ad_object_id` as part of the employee portal access projection query.
3. **`oms-backend/src/modules/identity/portal-access.service.ts`**:
   - **Line 42 & Line 76**: Derives portal access status:
     ```typescript
     else if (r.has_credential || r.ad_object_id) status = 'ACTIVE';
     ```
     An account with an `ad_object_id` is recognized as `ACTIVE` without requiring local password credentials.
4. **`oms-backend/src/modules/authorization/users/users.dto.ts`**:
   - **Line 44**: `CreateUserDto` accepts optional `adObjectId?: string;`.

---

## 5. Compatibility With a Second Identity Provider Without Schema Change

### 5.1. Evaluation of Existing Schema
`auth.tbl_Users` currently provides a single string column:
`ad_object_id nvarchar(255) NULL` with a filtered unique index `UX_Users_Ad_Object`.

### 5.2. Can a Second Identity Provider Fit Without a Schema Change?
**Yes, technically feasible using Compound Subject Identifiers, but requires a structured convention**:

1. **Compound URN Identifier Convention**:
   If a second identity provider (such as UAE PASS or Google Workspace) is introduced without altering database tables, `ad_object_id` can store a standardized prefixed URN:
   - Microsoft Entra ID: `urn:aad:{tenant_id}:{object_id}`
   - UAE PASS: `urn:uaepass:{uuid}`
   - Google Workspace: `urn:google:{sub}`
   
   Because `ad_object_id` is `nvarchar(255)` and indexed with `WHERE ad_object_id IS NOT NULL`, distinct URN prefixes prevent namespace collision between multiple identity providers while maintaining index uniqueness.

2. **Long-Term Recommendation (Future DDL Phase)**:
   While the compound URN fits without schema changes, the enterprise-grade solution for multi-tenant federation is a dedicated external identity mapping table:
   ```sql
   CREATE TABLE auth.tbl_External_Identities (
       identity_id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
       user_id UNIQUEIDENTIFIER NOT NULL REFERENCES auth.tbl_Users(user_id),
       provider_name NVARCHAR(50) NOT NULL, -- 'ENTRA_ID', 'UAE_PASS'
       external_subject_id NVARCHAR(255) NOT NULL,
       issuer NVARCHAR(255) NOT NULL,
       linked_at DATETIMEOFFSET NOT NULL DEFAULT SYSUTCDATETIME(),
       CONSTRAINT UQ_External_Provider_Subject UNIQUE (provider_name, external_subject_id)
   );
   ```
   This allows an employee to authenticate via either corporate Entra ID or national UAE PASS without data ambiguity.

---

## 6. Summary Checklist for Acceptance (Q45)

| Requirement | Specification | Status |
| :--- | :--- | :--- |
| `ad_object_id` Unique | Enforced by filtered unique index `UX_Users_Ad_Object` in SQL Server | Compliant |
| Code writing `ad_object_id` | Listed with file and line (`users.repository.ts:572`) | Documented |
| Key to Entra ID | `oid` + `tenant_id`, not email | Specified |
| No Account Creation | Unprovisioned Entra users denied with 403 | Specified |
| No Roles From Claims | Entra groups ignored; `auth.tbl_User_Roles` governs | Specified |
| First-Link Rule | Once, active account, no existing `ad_object_id`, verified work email match | Specified |
| Employment Decides | `is_effective_active` checked per V9 | Specified |
| Local Login Mode | `LOCAL_LOGIN_MODE` (`ALWAYS`, `ADMIN_ONLY`, `OFF`) | Implemented in `IdentityPolicyService` |
| Multi-Factor Gap | Local passwords bypass Entra Conditional Access / MFA | Documented |
| Second IdP Compatibility | Compatible without schema change via URN compound keys | Documented |

