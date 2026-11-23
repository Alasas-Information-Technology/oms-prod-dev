# Sourcing Personas Selection (Spec Section 10)

## Internal Requesters Configuration for Sourcing Phase 1

Per spec section 10 and prompt SC1, internal personas were selected from existing users in the system without renaming or creating new internal users:

| Role Assignment | Username | Display Name | Sourcing Status / Reason |
| :--- | :--- | :--- | :--- |
| **Procurement Role (`PROCUREMENT`)** | `ahmed.mansoori` | Ahmed Al Mansoori | Can act as sourcing case owner (`ownerCanAct: true`), invite vendors, extend, manage cases |
| **Procurement Role (`PROCUREMENT`)** | `zz_e2e_r1` | ZZ_E2E Requester 1 | Can act as sourcing case owner (`ownerCanAct: true`), used in integration tests |
| **No Procurement Role** | `zz_e2e_r2` | ZZ_E2E Requester 2 | Stays without Procurement role for testing Rule R3 (`ownerCanAct: false`, notifies Procurement team) |

## Key Roles and Permissions Mapping

- **Administrator**: Suyog Sanjeevan (`suyog.sanjeevan`) holds `SYSTEM_ADMIN` and `SUPER_ADMIN` with all 5 internal sourcing permissions (`SOURCING_MANAGE_OWN`, `SOURCING_VIEW_ALL`, `SOURCING_REASSIGN`, `SOURCING_CV_VIEW`, `SOURCING_SETTINGS_MANAGE`). Only role permitted to see vendor together with CV under Masking Rule M1.
- **HR Specialist / HR Head**: Mariam Al Zaabi (`mariam.zaabi`) holds role `HR` with `SOURCING_CV_VIEW` (can view CV files and candidate details with no vendor information).
- **Vendor Users**: 10 users across 9 dev vendors (`DEV-V01` through `DEV-V09`) hold role `VENDOR` with `VENDOR_SOURCING_RESPOND`.
