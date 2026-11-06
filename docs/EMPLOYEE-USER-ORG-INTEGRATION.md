# Employee, user and organization integration: one person, one record, one login (6 Nov 2026)

Scope: make an employee and a login account the same person in the database, not just by convention; make the organization the single owner of "where"; keep the three in step through hiring, transfers, leaving and returning; remove the demo data and keep the live DIEZ data and the administrator; and close the routes by which an account, a role or an organization unit could be created or changed outside these rules.

Inputs I used: your table catalog (133 tables, structure only), `SITEMAP.md` (111 pages and 96 handler patterns), and the earlier specs `EMPLOYEE-SELF-SERVICE-PORTAL.md`, `EMPLOYEE-BACKEND-BUILD.md`, `EMPLOYEE-HISTORY-AND-VERSIONING.md`, `APPROVAL-ENGINE-DESIGN.md`, `LEAVE-APPROVAL-ENGINE-INTEGRATION.md`. **I have not seen the code or the data.** Every statement about code is checked by prompt II0 before anything is built, and the SQL in the companion `IDENTITY-LINK-AND-CLEANUP-RUNBOOK.md` is parsed and name-checked against the catalog but has not been run.

**Updated after your eight answers of 6 Nov 2026.** The live root is **CHAIRMAN**. Every employee has a work email, and the **sign-in name is that work email** (D2, D13); that is also what a later Microsoft Entra ID single sign-on will match (D21). The administrator is no longer an exception: it is linked to the employee **Suyog Pazhayapurayil Sanjeevan**, whose code changes from `DEMO-EM9-002` to a system-administrator code (D5, D22, runbook B0). Logins that match no employee are removed, collateral rows are deleted, outsourced staff are internal accounts in the internal portal, and this is the development database. Section 15 shows what each answer changed and what is still open.

---

## 0. Summary and what you need to decide first

1. **One person is one employee record and one login.** Today the database does not know this. The only link is `auth.tbl_Users.employee_id`, a free-text column with no foreign key and no uniqueness, so two logins can claim one employee, a login can point at nothing, and a login can exist with no employee at all.
2. **The link becomes real.** A new column `auth.tbl_Users.linked_employee_id` with a foreign key and a one-to-one unique index. A rule in the database says a person-type account must have an employee, or a written exception (none is needed today: the administrator is a real person's login).
3. **The employee screen is the only door.** Creating an employee creates the login (its sign-in name is the work email, so the work email is required), grants the `EMPLOYEE` role and sets the organization copy in the same database transaction. The separate "invite an internal user" screen, the alternate `users2` screens, the user import, `/register` and the demo persona switch are retired or locked (section 10).
4. **Access follows employment.** One definition, "effective active", is held in one database view and enforced four ways: a trigger that switches the login off the moment the employee stops being active, a guard that refuses to switch it on again, a check at sign-in, refresh and every request, and a daily job for the end-of-service date (a date passing fires no trigger).
5. **The organization has one owner.** An employee's unit is the `org_unit_id` of the current assignment. The unit on the login, and its primary unit assignment, are copies written only by one service, checked by a view, and repaired by a nightly job. The tree cannot loop, and a unit with active people cannot be switched off.
6. **Unit heads and approvers are people, not just logins.** A unit head must be the login of an active employee, one head per unit, and when that person leaves or moves the vacancy is surfaced instead of silently stranding approvals.
7. **Demo data is removed by you, not by my guess.** I cannot see your data, so a worksheet suggests what looks like demo and you decide row by row. A metadata-driven script (prompt II2) deletes only what you marked, follows the live foreign keys, runs as a dry run first, saves every removed key, and is tested on a copy of the database. You keep: the live organization under the root CHAIRMAN, its employees and logins, and the administrator (Suyog's login).
8. **One health view tells the truth.** `auth.vw_Identity_Integrity` lists every place the three drift apart. The finish line is that it is empty.
9. **The sign-in name is the work email, and it is ready for Entra ID.** Username and sign-in email are the same address, the employee's work email in lower case, required for every employee and unique. The identity key for a later single sign-on is the provider's immutable object id, not the email, and no account is ever created by a sign-in (D21).
10. **The administrator is a real person.** The login you use is linked to Suyog Pazhayapurayil Sanjeevan's employee record, and the last active administrator cannot be removed by any route (D22).
11. **Order of work:** freeze writers, make a database copy, read-only discovery (II0), the administrator becomes a real person (runbook B0), your decisions, clean-up on a rehearsal copy and then on the dev database, link migration with the sign-in names aligned to work emails, code, bulk provisioning of the kept employees, verification (II12). Prompts II0 to II12 are in section 13, acceptance Q1 to Q47 in section 14.

```
 Organization unit   masters.tbl_Org_Unit            one owner of "where"; a tree; no loops
        ^
        |  org_unit_id of the CURRENT assignment
 Employee            employee.tbl_Employee           one owner of "who works here, in which unit, in what status"
 (+ Assignment, Contact, Personal ...)
        ^
        |  auth.tbl_Users.linked_employee_id   (foreign key, one to one)
 Login account       auth.tbl_Users                  owner of "how this person signs in and what they may do"
        |-- roles                 auth.tbl_User_Roles   EMPLOYEE is automatic; every other role is an explicit decision with a scope unit
        |-- unit head position    masters.tbl_Org_Unit_Manager   must be an active employee's login
        '-- copies (read only)    Users.org_unit_id, primary unit assignment, names   written only by the sync service

 Outside the rule, on purpose, and written down:
   vendor staff (UserType VENDOR, vendor_id set, never an employee), and system and service accounts.
   The administrator is not outside the rule: it is a normal linked login.
```

Your eight answers of 6 Nov are applied throughout; section 15 shows what each one changed.

---

## 1. What the structure shows

These are facts from the catalog, not guesses. Each has a fix in this spec.

| ID | Finding | Why it matters | Closed by |
| :--- | :--- | :--- | :--- |
| L1 | `auth.tbl_Users.employee_id` is `nvarchar(50)`, no foreign key, no unique index. Earlier specs assumed a real link | Two logins can claim one employee; a login can reference nothing; the code may hold a code or a GUID | D3, runbook D1 to D4 |
| L2 | Nothing requires an employee to have a login or a login to have an employee. `POST /api/authorization/users`, the user import and `users2/new` all create logins on their own | Staff without logins, logins without staff, and nothing to say which is right | D1, I1 to I3, section 10 |
| L3 | No unique constraint on `Username` or `Email` is visible (A2 in the runbook confirms with `sys.indexes`) | Duplicate sign-in names; a password reset sent to a shared email reaches two accounts | I14, runbook D4c |
| L4 | `auth.tbl_User_Roles` has no foreign key to users or roles and no uniqueness; `effective_from` is required with no default | Orphan role rows, duplicate grants, roles that survive a deleted user | I10, runbook D4d |
| L5 | A password hash is stored twice: `auth.tbl_Users.password_hash` and `auth.tbl_Local_Credentials` | A reset in one place can leave the old password valid in the other | D14, I12, II11 |
| L6 | Employment status exists on the employee header and again on the temporal `tbl_Employee_Core` row, next to `is_active`, `is_deleted`, `archived_on` and `end_of_service_date`, all nullable | No single answer to "may this person sign in?"; disabling on archive is only application code | D6, `employee.vw_Employee_Effective_Status` |
| L7 | "Which unit" is stored in five places: `Employee_Assignment.org_unit_id` (nullable), three free-text names beside it, `Users.org_unit_id`, `User_Org_Unit_Assignment`, `User_Roles.org_unit_id`. Employee header also carries `organization_id` and `organization_name` with no foreign key | The places can disagree, and nothing says which wins | D7, O1 to O3 |
| L8 | The org unit table only prevents a unit being its own parent. No loop check, no guard against switching off a unit that still has people | A loop breaks every subtree query; a switched-off unit strands active staff | D11, trigger `TR_Org_Unit_Guard` |
| L9 | Unit heads (`masters.tbl_Org_Unit_Manager.user_id`) point at logins, not employees; several active heads per unit are possible | A head can be a login with no employee, or someone who left | D10, runbook D4f |
| L10 | Many references to people have no foreign key: approval requester, assignee and decider; approval events; notifications; security events; logout history; API call logs; file events and staging | A person can be removed or disabled while approval tasks keep waiting for them | D17, I13, section 11 |
| L11 | `created_by` and `modified_by` on employee tables are free text (`nvarchar(100)`), while other schemas use user GUIDs | The audit trail cannot be joined to a person | V16 |
| L12 | Nothing stops two current assignment rows for one employee, or a current assignment with no unit | The employee's unit is ambiguous or missing | I6, runbook D4e |
| L13 | `UserType` has INTERNAL, VENDOR, SYSTEM, SERVICE_ACCOUNT, and an outsourced employee also carries a `vendor_id` on the assignment | Unclear whether an outsourced worker is an INTERNAL or a VENDOR account | D4 |
| L14 | The sitemap shows alternate creation and change paths: `/register`, `/api/demo/set-persona`, `users2/*`, user import, `PATCH` and `DELETE` on users, role assignment independent of employees, catch-all forwarders, proxy bypasses | Every one is a way around the rules | Section 10, V1 to V22 |
| L15 | `employee.tbl_Employee_Core` repeats the header's names, status and dates | The two copies can disagree | I6 check `EMPLOYEE_STATUS_DIFFERS_FROM_CORE_COPY`; II0 finds which one the code reads |
| L16 | `employee.tbl_Employee_Contact.work_email` is nullable and not unique; `Users.Username` is free text and `Users.Email` is a separate column; nothing makes the three agree | A person may have no usable address, two people may share one, the sign-in name can differ from the address a reset goes to, and a later single sign-on has nothing reliable to match | D2, D13, D21, I14, I16; runbook D2d, D4g, D4h |

---

## 2. Decisions and my defaults (tell me which is wrong)

| ID | Decision | Default |
| :--- | :--- | :--- |
| D1 | The door | Every employee that is not deleted has exactly one login, created in the same transaction as the employee. If the login cannot be created, the employee is not created either. The work email is required (D13): an employee without one, or with one that another login already uses, is refused on the same screen with a plain message, so a login always has a sign-in name |
| D2 | Username | The employee's **work email** in lower case, which is also the sign-in email (`Username` = `Email`, enforced by CHECK `CK_Users_Username_Is_Email`). It is what a later Entra ID single sign-on matches (D21). It changes only through the verified action in D13. The employee code is no longer a sign-in name. Guessing the address is harmless because sign-in errors are generic, failures lock the account, and rate limits apply (V8) |
| D3 | The link | New column `auth.tbl_Users.linked_employee_id` (uniqueidentifier, foreign key to `employee.tbl_Employee`, filtered unique index). The old `employee_id` text column is kept in step until prompt II11 removes it (expand, then contract) |
| D4 | Account types | **INTERNAL** = a person with an employee record, including outsourced staff deployed to DIEZ; `vendor_id` stays empty and the vendor is shown from the assignment. **VENDOR** = staff of a vendor company for the vendor portal: `vendor_id` required, never linked to an employee. **SYSTEM** and **SERVICE_ACCOUNT** = not a person: never linked. Enforced by a database CHECK. Your decision of 6 Nov: outsourced employees are INTERNAL accounts in the internal portal |
| D5 | Exceptions | A person-type account without an employee needs `identity_exception_reason` (written text). **Today there is none:** the administrator is linked to the employee Suyog Pazhayapurayil Sanjeevan, whose code changes from `DEMO-EM9-002` to `SYSADMIN-001` (my suggestion; runbook B0). The mechanism stays for a future special case. An exception can only be set by a database administrator or a script, never by a screen |
| D6 | Access follows employment | "Effective active" = not deleted, `is_active` not 0, not archived, status not INACTIVE, and `end_of_service_date` empty or not yet passed in Dubai time (the whole last day counts). Defined once in `employee.vw_Employee_Effective_Status`. Enforced by trigger, by an enable guard, at sign-in, refresh and every request, and by a daily job |
| D7 | Organization owner | The employee's unit is `org_unit_id` of the current assignment. `Users.org_unit_id` and the primary row in `User_Org_Unit_Assignment` are copies written only by the sync service. The three free-text names on the assignment become display copies of the unit path |
| D8 | Roles | The `EMPLOYEE` role is granted automatically to every employee-linked login and cannot be given to anyone else. Every other role stays an explicit decision with a scope unit. Being an employee of a unit never grants access to that unit's data |
| D9 | After a transfer | Roles scoped to the old unit or its subtree are ended on the transfer date (fail closed). Roles with no scope unit are untouched. HR and the system administrator receive a "re-grant for the new unit" list. Open item 9 asks whether you prefer "flag only" |
| D10 | Unit heads | Must be the login of an effective-active employee. At most one active HEAD per unit. When the head leaves or moves, the head position is ended and a vacancy notice is raised |
| D11 | Organization guards | The tree cannot contain a loop. A unit cannot be switched off while it has active people or active sub-units. A unit that is referenced is never hard-deleted by the application |
| D12 | Employee code | Immutable once a login exists. A genuine correction is a controlled administrator operation with a reason: it changes the code only and writes an audit row. The sign-in name is the work email (D2), so no login and no session is touched. The one-time change of the administrator's code (runbook B0) is a script that writes the same kind of audit row |
| D13 | Sign-in email and work email | **The work email is required** for every employee (the employee screen and any import refuse a person without one) and is unique among current work emails. At creation `Users.Username` and `Users.Email` are both set to it, in lower case. There is no placeholder address, and the personal email never feeds it. Changing the work email of a person who has a login is **one verified action**, never an edit of the contact screen alone (that would let anyone with HR rights redirect a password reset): the system administrator, or a role you name that holds the new permission `IDENTITY_SIGNIN_EMAIL_CHANGE`, starts it; a link goes to the new address and the old address is told; when the link is used the contact row, `Username` and `Email` change in one transaction and all sessions end. A kept employee who has no work email yet is listed for HR and gets no login until the address is added |
| D14 | Passwords | One store: `auth.tbl_Local_Credentials`. II0 confirms which one the login reads; hashes are moved and `Users.password_hash` is emptied, then the column is dropped (II11) |
| D15 | No hard deletes | The application never deletes a person. `DELETE` on a user becomes disable; an employee is archived, not deleted. Hard delete exists only in the reviewed clean-up script |
| D16 | Invitations | The login always exists. An invitation goes to the work email automatically after the employee is saved when the creation toggle is on (default on); the existing employees receive theirs through a bulk, previewed, throttled send. Once Entra ID single sign-on is live (D21) the first sign-in with the work account replaces the invitation |
| D17 | Leaving | Pending approval tasks of a user who becomes unavailable are re-assigned to the active delegate if there is one, otherwise flagged to HR with a visible "needs a new approver" status. Delegations involving the person end. The unit head position ends |
| D18 | Returning | Reinstating an employee does **not** switch the login back on; HR enables it explicitly (the guard allows it only if the employee is effective active again). A rehire is the same record if it is the same person, otherwise a new employee with a new code and a new login |
| D19 | Demo data | Decided in a worksheet by you, executed by a script, tested on a copy, run on the dev database only (you confirmed on 6 Nov that this is the development database). Nothing is deleted that you did not mark |
| D20 | Database logins | The running application's database login must not be able to alter tables or disable triggers (no `db_owner`). Migrations and the clean-up use a separate administrator login from environment variables. Otherwise the guard triggers protect nothing |
| D21 | Ready for Entra ID single sign-on | Not built now; designed so that it can be added later without a data change. (1) The key to Entra ID is the provider's immutable **object id** (`Users.ad_object_id`, already in the table, unique when filled) together with the tenant id, never the email, because emails change. (2) The sign-in email equals the work email, so a first-time link can be offered when the verified email claim (the user principal name) equals the sign-in email of an active, employee-linked account that has no object id yet; the link is written once and audited. (3) **No account is created by a sign-in.** Accounts come only from employees (D1): a Microsoft user with no employee gets no access. (4) Group or role claims from Entra never grant OMS roles; roles stay explicit (D8). (5) Employment status still decides: an inactive employee cannot sign in even when Entra says yes (D6, V9). (6) When single sign-on is switched on for a person, that person's local password is disabled; whether one local break-glass administrator stays is decided at that time. (7) A rename in Entra changes the principal name, not the object id; the verified action in D13 keeps the sign-in email in step. Needs from you: confirm the work email equals the Entra principal name (open item 17) |
| D22 | Administrator and last-administrator protection | The administrator is an employee like any other (code `SYSADMIN-001`), so HR could in principle archive him. The last active login holding an administrator role cannot be disabled or lose the role, and its employee cannot be archived, set INACTIVE or given a past end-of-service date: the service answers 409 `LAST_ADMINISTRATOR_PROTECTED`. A direct database change can still bypass the service, so the health view has the check `NO_ACTIVE_ADMINISTRATOR` (added by II4). I recommend a second administrator who is a linked employee (open item 18) |

---

## 3. Rules that must always hold

| ID | Rule | Enforced by | Checked by |
| :--- | :--- | :--- | :--- |
| I1 | Every employee that is not deleted has exactly one login | Provisioning in one transaction; unique index on `linked_employee_id` | View check `EMPLOYEE_WITHOUT_ACCOUNT` |
| I2 | Every INTERNAL login has an employee or a written exception | CHECK `CK_Users_Identity` | `PERSON_ACCOUNT_WITHOUT_EMPLOYEE` |
| I3 | VENDOR logins have a vendor and no employee; INTERNAL logins have no vendor; SYSTEM and SERVICE_ACCOUNT have no employee | CHECK `CK_Users_Identity` | `ACCOUNT_TYPE_RULE_BROKEN` |
| I4 | A login is active only if its employee is effective active | Trigger `TR_Users_Identity_Guard`; sign-in, refresh and request checks | `ACTIVE_ACCOUNT_INACTIVE_EMPLOYEE` |
| I5 | When an employee stops being effective active, the login stops working at once and its sessions end | Trigger `TR_Employee_Disable_Account`; daily job for dates; request-time check | Same check; Q10 to Q13 |
| I6 | Every active employee has exactly one current assignment, with an active organization unit; the status copy on the Core row equals the header | Filtered unique index, CHECK, service | `EMPLOYEE_WITHOUT_ORG_UNIT`, `EMPLOYEE_STATUS_DIFFERS_FROM_CORE_COPY` |
| I7 | `Users.org_unit_id` and the primary unit row equal the employee's current unit | Sync service in the same transaction as the assignment change; nightly repair | `ACCOUNT_ORG_DIFFERS_FROM_EMPLOYEE_ORG`, `ACCOUNT_PRIMARY_UNIT_MISSING` |
| I8 | The organization tree has no loop; a unit with active people or sub-units cannot be switched off | Trigger `TR_Org_Unit_Guard` | Runbook A6 (unreachable units) |
| I9 | Unit heads are logins of effective-active employees; one HEAD per unit | Service, unique index, view | `UNIT_HEAD_NOT_ACTIVE_EMPLOYEE`, `UNIT_WITH_TWO_ACTIVE_HEADS` |
| I10 | Role rows point at a real user and a real role; no duplicate active grant | Foreign keys; unique index `UX_User_Roles_Active` | `ROLE_ROW_WITHOUT_USER_OR_ROLE` |
| I11 | Every employee-linked active login holds `EMPLOYEE`; nobody else does | Provisioning; role-assignment guard | Added to the view by II4 |
| I12 | A password lives in one place only | Credential service | `PASSWORD_IN_TWO_PLACES` |
| I13 | No approval task waits for someone who cannot act | Leaving flow (D17) | `OPEN_TASK_FOR_UNAVAILABLE_USER` |
| I14 | Username and email are unique; for a person the username **is** the sign-in email, which is the employee's current work email in lower case | Unique indexes `UX_Users_Username`, `UX_Users_Email`; CHECK `CK_Users_Username_Is_Email`; provisioning and the verified action in D13 | `USERNAME_IS_NOT_SIGN_IN_EMAIL`, `SIGN_IN_EMAIL_DIFFERS_FROM_WORK_EMAIL`, runbook A9 |
| I15 | The application never hard-deletes a person, a login or a unit that is referenced | No `DELETE` statements in those services; foreign keys; D20 | Static scan and Q36 |
| I16 | Every employee has a work email, and no two current employees share one | Required field in the employee create and update services; unique index `UX_Employee_Contact_Work_Email_Current` | `EMPLOYEE_WITHOUT_WORK_EMAIL` |
| I17 | At least one active administrator login exists and belongs to an effective-active employee | Services refuse the last removal (409 `LAST_ADMINISTRATOR_PROTECTED`, D22) | `NO_ACTIVE_ADMINISTRATOR` (added by II4) |

---

## 4. Who owns each fact

A fact has one place where it is written. Anything else is a read-only copy, written by one named service and checked by the view.

| Fact | Owner (written here) | Copies (never edited by hand) | Kept in step by |
| :--- | :--- | :--- | :--- |
| Name, date of birth, nationality, IDs | `employee.tbl_Employee_Personal` and the header (versioned) | `Users.first_name`, `last_name`, `job_title`, `mobile_no` | Sync service on every employee change |
| Employment status, dates, deleted/archived | `employee.tbl_Employee` header | `tbl_Employee_Core` current row | Employee service writes both in one transaction; view check |
| Where the person works | `Employee_Assignment.org_unit_id` (current row) | `Users.org_unit_id`; primary `User_Org_Unit_Assignment`; the three name columns | Sync service; nightly repair; view checks |
| Who the person's manager is | `Employee_Assignment.reporting_manager_employee_id` | `reporting_manager_name` | Employee service; view check `REPORTING_MANAGER_NOT_ACTIVE` |
| Whether the person may sign in | The effective-active view (computed) | `Users.is_active` | Trigger, guard, job, request-time check |
| Sign-in name and sign-in email (one address) | `auth.tbl_Users` (`Username` and `Email`, equal) | The work email on `tbl_Employee_Contact` (the same address; never edited on its own for a person with a login) | Only the identity service changes them, by the verified action in D13; view check `SIGN_IN_EMAIL_DIFFERS_FROM_WORK_EMAIL` |
| Identity at the single sign-on provider (later) | `Users.ad_object_id` with the tenant | none | Written once by the audited first-link action (D21) |
| Password | `auth.tbl_Local_Credentials` | none (the column on `Users` is removed) | Credential service |
| What the person may do | `auth.tbl_User_Roles` with `org_unit_id` scope, plus overrides and delegations | The permission cache (60 s) | Role service; cache cleared on change |
| Who heads a unit | `masters.tbl_Org_Unit_Manager` | none | Organization service with the head rule |
| The unit tree | `masters.tbl_Org_Unit` | none | Organization service and the guard trigger |

---

## 5. Data model changes

All SQL is in the runbook (Part D). Conventions as always: `tbl_` plus Capitalized_Words, snake_case columns, GUID keys with `NEWSEQUENTIALID()`.

| Object | Change |
| :--- | :--- |
| `auth.tbl_Users` | add `linked_employee_id` and `identity_exception_reason`; foreign key `FK_Users_Linked_Employee`; unique indexes `UX_Users_Linked_Employee`, `UX_Users_Username`, `UX_Users_Email`, `UX_Users_Ad_Object`; CHECKs `CK_Users_Identity` and `CK_Users_Username_Is_Email` (added unchecked, validated after the data is fixed). Existing person logins get their sign-in name aligned to the work email first (runbook D2d) |
| `auth.tbl_User_Roles` | foreign keys to `tbl_Users` and `masters.tbl_Roles` (unchecked, then validated); unique index `UX_User_Roles_Active` |
| `employee.tbl_Employee_Assignment` | unique index `UX_Employee_Assignment_Current`; CHECK `CK_Employee_Assignment_Current_Org` |
| `employee.tbl_Employee_Contact` | unique index `UX_Employee_Contact_Work_Email_Current` (one current row per work email) |
| `masters.tbl_Org_Unit_Manager` | unique index `UX_Org_Unit_Manager_One_Head` |
| View `employee.vw_Employee_Effective_Status` | The one definition of "may have access" |
| Triggers | `employee.TR_Employee_Disable_Account`, `auth.TR_Users_Identity_Guard`, `masters.TR_Org_Unit_Guard` |
| View `auth.vw_Identity_Integrity` | Every drift check (section 3). II4 adds the checks that need the `EMPLOYEE` role, and `NO_ACTIVE_ADMINISTRATOR` (it needs the administrator role codes that II0 finds) |
| `auth.tbl_Identity_Audit` (new, only if II0 finds nothing reusable) | Append-only (UPDATE and DELETE refused by trigger): `audit_id bigint identity`, `event_type`, `actor_user_id`, `subject_user_id`, `subject_employee_id`, `old_json`, `new_json`, `reason`, `created_at` |
| Employee tables | `created_by` and `modified_by` stay text for old rows; new writes store the actor's username **and** the audit table stores the actor GUID (V16) |
| Later (II11) | drop `Users.employee_id` and `Users.password_hash`; validate every unchecked constraint |

---

## 6. What happens when ...

Every row is one service operation, in one database transaction, with an audit row (V16). "Login off" means `is_active = 0`, all sessions and refresh tokens revoked, invitations revoked.

| Event | Employee side | Login side | Organization side |
| :--- | :--- | :--- | :--- |
| **Employee created** (screen, onboarding completion, or bulk import: all call the same service) | Employee, Core, Assignment with a unit, Contact | Login created (INTERNAL, username and email = the work email in lower case; refused if the work email is missing or already used by another login), `EMPLOYEE` role granted, no password until the invitation is accepted | Copies set. Invitation sent after the transaction commits (a mail failure never rolls back HR's work; the status shows "invitation failed, retry") |
| **Transfer** (new current assignment with another unit) | Old assignment closed, new one current | Copies updated; roles scoped to the old unit ended (D9); sessions kept | Head position of the old unit ended with a vacancy notice; approval tasks routed by the old unit are listed for review |
| **Reporting manager changed** | Assignment updated; the new manager must be effective active | none | none |
| **Employee code corrected** | Code changed with a reason (system administrator only) | none: the sign-in name is the work email, so nothing changes and sessions stay | none |
| **Work email changed** | Only through the "Change work email and sign-in name" action. The contact screen, the import and the API refuse to change the work email of someone who has a login (409 `WORK_EMAIL_CHANGE_VIA_IDENTITY`) | Verification link to the new address, old address told. When the link is used: contact row, `Username` and `Email` change in one transaction and all sessions end. An Entra ID link, if there is one, stays (it is by object id) | none |
| **On leave** (`ON_LEAVE`) | Status set | Login stays on | none |
| **End-of-service date set** | Date saved | Login stays on through the whole last day; the daily job (and the request-time check) turns it off after | Head position ended after the date |
| **Marked INACTIVE or archived** | Status or `archived_on` set (refused for the employee of the last active administrator, 409 `LAST_ADMINISTRATOR_PROTECTED`) | **Login off at once** by trigger; open tasks re-assigned or flagged; delegations ended | Head position ended; vacancy notice |
| **Reinstated** | Status back to active | Login stays off until HR enables it; enabling is refused unless the employee is effective active | none |
| **Rehired** | Same person: reinstate the old record. Different record: new employee | New record gets a new login; the old one stays off | none |
| **Outsourced contract ends** | Warnings to HR at 30, 7 and 0 days; if the setting `portal_disable_after_contract_end` is on, access is turned off after the date plus grace days | Login off by the lifecycle service with reason `CONTRACT_ENDED` | none |
| **Login disabled by hand** | none | Reason required; sessions ended; tasks handled as above | none |
| **Login enabled by hand** | Must be effective active | Guard refuses otherwise (error 50101) | none |
| **Role granted or removed** | none | Rules in section 8 | none |
| **Unit head assigned** | Must be an effective-active employee with a login | none | One active HEAD per unit |
| **Unit renamed** | none | none | Name copies refreshed |
| **Unit moved** | none | none | Loop check; subtree scopes follow automatically |
| **Unit switched off** | Refused while active employees are assigned | none | Refused while active sub-units exist |
| **Vendor deactivated** | Outsourced employees are listed for HR (not changed automatically) | VENDOR logins of that vendor are switched off (existing route) | none |
| **First sign-in with Entra ID** (later, D21) | none | Matched by object id and tenant. The first time, linked once by verified work email equal to the sign-in email, only for an active employee-linked account; audited. No account is created, no role comes from a claim | none |

---

## 7. Organization flow rules

| ID | Rule |
| :--- | :--- |
| O1 | The unit is the current assignment's `org_unit_id`. The three free-text names become display copies derived from the unit path. II3 maps today's text to units where the match is exact and unique, and lists the rest for HR |
| O2 | An active employee must have a current assignment pointing at an **active** unit. Which unit types may hold people is reported by II0 (distribution by level); default: any active unit |
| O3 | Copies on the login are written only by the sync service (`OrgProjectionService`), inside the transaction that changes the assignment. A nightly job repairs any drift it finds and reports each repair |
| O4 | A unit's head is a row in `masters.tbl_Org_Unit_Manager` whose user is linked to an effective-active employee. Approval routing that resolves to a head who is no longer available falls back to the engine's own fallback (II0 reports what it is) and raises a vacancy |
| O5 | After a transfer, scoped roles for the old unit end (D9). The new scope is a separate, explicit grant |
| O6 | The tree is acyclic and moves are checked in the database (`TR_Org_Unit_Guard`) as well as in the service |
| O7 | Visibility of data by unit keeps using the existing recursive subtree from `User_Roles.org_unit_id`. Employment in a unit does not create visibility |
| O8 | A unit that is switched off is hidden from pickers; history keeps pointing at it. Hard delete of a referenced unit is refused by the foreign keys, and the API answers with "switch it off instead" |
| O9 | Switching off a unit with open requisitions or active budget lines shows a warning with the counts (not a block) |

---

## 8. Roles and access for the linked person

- **Base-level employee.** Holds only `EMPLOYEE` (SELF-class permissions, `/app/me` pages) as in `EMPLOYEE-SELF-SERVICE-PORTAL.md`. Granted automatically at provisioning (this supersedes the self-service spec's "granted when linked", because everyone is linked now).
- **More roles are additive.** An HR manager is also an employee; permissions and menu are the union, and `/workforce/me/*` stays self-only.
- **No one edits their own roles.** A role change on one's own account is refused (V5).
- **Escalation.** A person cannot grant a role holding permissions beyond their own; administrator-level roles can be granted only by the system administrator.
- **Last administrator.** The last active login holding an administrator role cannot be disabled or lose the role, and its employee cannot be archived, set INACTIVE or given a past end-of-service date (409 `LAST_ADMINISTRATOR_PROTECTED`, D22).
- **Unit heads** get approvals through the engine's routing; they get no role automatically (open item 10).
- **Vendor staff** use the vendor portal with VENDOR roles and see nothing internal; the proxy's separation of internal and vendor accounts is tested (Q38).
- **The administrator** is Suyog Pazhayapurayil Sanjeevan's own login (employee code `SYSADMIN-001`), not an exception. Because it is a personal login: a strong credential held outside the repository, MFA when the platform has it, an alert whenever the administrator role is used, and a second administrator who is also a linked employee (open item 18), so nobody is locked out and no one person is a single point of failure. When Entra ID single sign-on is introduced, decide whether one local break-glass administrator stays (D21).

---

## 9. Security hardening

| ID | Control |
| :--- | :--- |
| V1 | `/register` is removed (the route returns 404). `/api/demo/set-persona` is deleted, or hard-gated by an environment flag that is off by default and refuses to work against any database not named in an allow-list |
| V2 | Creating a person login happens only inside the provisioning service. `POST /api/authorization/users` for INTERNAL answers 422 `USE_EMPLOYEE_CREATE`; VENDOR and SYSTEM creation keep their own services |
| V3 | `PATCH /api/authorization/users/:id` has a whitelist DTO and rejects unknown fields. It cannot change `Username`, `UserType`, `linked_employee_id`, `vendor_id`, `employee_id`, `org_unit_id`, `is_active` or `Email`. Each of those has its own audited action or is not changeable |
| V4 | `DELETE` on a user answers 405 (or performs a disable with the same checks); no code path deletes a user row |
| V5 | Role assignment: `EMPLOYEE` only through provisioning (409 `EMPLOYEE_ROLE_MANAGED`); no self-assignment; no escalation beyond the grantor's own permissions; the last administrator is protected; every change needs a reason |
| V6 | Self routes take the employee from the session only (static test), as in the self-service spec |
| V7 | Account takeover: reset and invitation tokens are 256-bit random, only the hash is stored, single use, short expiry, bound to one user and one email at issue, older tokens revoked when a new one is issued, rate-limited, never logged. A completed reset ends all sessions. Reset goes only to `Users.Email`, which is the work email and changes only through the verified action (D13). A disabled account cannot reset |
| V8 | No user enumeration: sign-in, reset and invitation validation return the same message and similar timing whether the account exists or not. Lockout (5 failures, 15 minutes) and rate limits stay in force |
| V9 | Sign-in, refresh and every authenticated request apply the effective-active definition. A missed job or a skipped trigger cannot leave a door open |
| V10 | Disabling revokes sessions and refresh tokens and invalidates the permission cache for that user |
| V11 | Mass assignment: employee create and update DTOs reject unknown fields; `employee_id`, `linked_employee_id`, `employee_code` (after creation) and projection fields are never accepted from a client |
| V12 | Parameterised SQL only; a static scan fails the build on string-built SQL in the identity, employee and organization modules |
| V13 | The Next.js catch-all forwarders (`approval`, `leave`, `requisition`, `salary-grade`, `notifications`, `workforce/*`) forward only an allow-list of path prefixes and methods, strip hop-by-hop and internal headers, and never trust the browser's claim about who the user is. The backend decides every permission itself |
| V14 | `/api/internal/*` is reachable only with the internal key (never from a browser session); II0 lists how it is protected today; the retention job must not delete identity rows |
| V15 | The proxy's "explicit bypasses" are listed one by one in II0 with a reason; any bypass that is not a public page (login, invitation accept and validate, candidate token, static assets) is removed |
| V16 | Every identity change writes an audit row with the actor's **GUID**, the subject, old and new values and a reason. The audit table cannot be updated or deleted. No password, hash, token or invitation link appears in any audit row, log, CSV or response |
| V17 | Logging hygiene scan: after the full run, a scan of logs and reports finds no token, no `Authorization` value, no password and no link with a token |
| V18 | Administrator accounts: MFA required by the Cybersecurity Architecture v1.2; II0 reports whether it exists. If not, it is recorded as a gap, not built here |
| V19 | Database separation (D20): the runtime login has no `ALTER`, `CONTROL` or `db_owner`; II0 reports what it has today |
| V20 | Development-only pages (`/design-system`, `/app/dev/*`, `*-demo`, `primitives-demo`) are not served in a production build |
| V21 | Single sign-on readiness (D21), written as rules now and built later: the callback never creates an account and never sets roles from claims; it matches by object id and tenant; it links by email once, only for an active, employee-linked account with no object id, and only when the provider marks the email verified; employment status still decides; the first link and every later change of `ad_object_id` is audited |
| V22 | Work email takeover: the work email of a person with a login cannot be changed by the contact screen, the import or any API except the verified action in D13 (409 `WORK_EMAIL_CHANGE_VIA_IDENTITY`). `work_email` is added to the fields that `PATCH` on users and the employee contact update refuse for linked employees |

---

## 10. Every screen and API in the sitemap

### 10.1 Pages

| Page | Today | Decision |
| :--- | :--- | :--- |
| `/register` | Placeholder | Remove; 404 (V1) |
| `/users`, `/users/[id]`, `/users/vendors` | Redirects to the admin users pages | Keep as redirects |
| `/users/new` | Redirect to the internal invitation form | Redirect to `/app/employees/new` |
| `/users-demo` | Redirect to a demo | Remove |
| `/app/employees/new` | Create employee | **The single door.** The work email is required and checked for uniqueness as it is typed; shows what the person will get (the sign-in name, which is the work email, the role, the invitation) and the resulting status |
| `/app/employees/[id]` | Employee record | Add the **Portal access** sheet (status, invite, resend, disable, enable, change work email and sign-in name) and the linked-login block |
| `/app/employees/[id]/edit` | Edit | Unit and manager changes go through the transfer rules (section 6); `employee_code` is read-only, and so is the work email of an employee with a login (it changes through the Portal access sheet) |
| `/app/administration/users` | List of internal and vendor accounts | Add columns: linked employee (code, name), derived status (not activated, invited, active, locked, disabled), type, exception flag; filters for each |
| `/app/administration/users/[id]` | Account detail | Linked-employee card with a link to the employee; identity fields read-only; actions as in section 8 |
| `/app/administration/users/new` | Invite an internal user | Retire (redirect to employee creation) |
| `/app/administration/users/import` | Bulk user import | Retire for INTERNAL. The employee bulk import (from the client Excel template) creates employees and logins through the same provisioning service |
| `/app/administration/users/vendors` | Vendor accounts | Keep; VENDOR rules (D4) |
| `/app/administration/users2` and `/users2/[id]` | Redirects | Delete |
| `/app/administration/users2/new`, `/import`, `/vendors`, `/primitives-demo` | Alternate UI | Delete (a second way to create accounts) |
| `/app/administration/master-data/organization` and `[id]` | Org tree and unit detail | Add rules O2, O6, O8; members come from the assignment; show head and vacancy |
| `/app/administration/roles` | Overview | Hosts the roles and permissions screen from the self-service spec |
| `/app/administration/security-dashboard`, `/security/settings` | Sessions, locks, events | Add the integrity view (new page or tab) with the checks and a repair action for the safe ones |
| `/app/profile`, `/app/user-dashboard`, `/app/my-docs` | Personal pages | Merge into `/app/me` as the self-service spec defines |
| `/app/approvals`, `/app/leave*`, `/app/requests*` | Work areas | Behave per section 6 when people leave or move; self mode as in the self-service spec |
| `/vendor/*` | Vendor portal | VENDOR logins only (Q38) |
| `/c/[token]` | Candidate token page | Out of scope except token hygiene; when onboarding completes and creates an employee it must call the provisioning service |
| `/design-system`, `/app/dev/*`, `*-demo`, `primitives-demo` | Demos | Not served in production (V20) |

### 10.2 APIs

| API | Today | Decision |
| :--- | :--- | :--- |
| `POST /api/authorization/users` | Creates a login on its own | INTERNAL refused (V2) |
| `GET /api/authorization/users`, `GET /users/:id` | Read | Add linked employee and derived status |
| `PATCH /api/authorization/users/:id` | Update | Whitelist (V3) |
| `DELETE /api/authorization/users/:id` | Remove | 405 (V4) |
| `POST .../deactivate` | Disable | Reason, revoke sessions, handle tasks and delegations (D17) |
| `POST .../reactivate` | Enable | Refused unless the employee is effective active (409 `EMPLOYEE_NOT_ACTIVE`) |
| `POST .../invite`, `.../reset-password`, `.../force-password`, `.../unlock` | Credential actions | V7, V8; audited; never return a token or link in the response or the log |
| `GET/POST .../roles`, `DELETE .../roles/:roleId` | Role assignment | V5 |
| `.../scopes`, `.../overrides` | Scopes and overrides | Audited; scope units must be active; no self-edit |
| `.../delegations` | Delegation | Both users must be effective active; ends when either is not |
| `POST /api/authorization/users/import/*` | Bulk user import | Retire for INTERNAL |
| `/api/authorization/vendor-users*` | Vendor logins | D4 rules; vendor deactivate cascades |
| `/api/authorization/invitations/accept` and `/validate` | Public | Generic errors, rate-limited (V7, V8) |
| `/api/auth/login`, `/refresh`, `/logout`, `/sessions*` | Session | Effective-active check on login and refresh (V9); generic errors; the lookup is by the lower-cased, trimmed work email |
| Change work email and sign-in name (new) | does not exist | One audited action in two steps: start (sends the verification link) and confirm (public, token). Generic errors, rate-limited (V7, V8). Path and name follow the convention II0 finds |
| `/api/workforce/employees/[[...path]]` | Forwarder | Allow-list (V13); creation calls the provisioning service; a contact update that changes the work email of a linked employee is refused (V22) |
| `/api/organization/units` (POST, PATCH, DELETE), `/units/:id/move`, `/activate`, `/deactivate` | Unit changes | Guards (section 7); DELETE refused for a referenced unit |
| `/api/organization/units/:id/managers`, `/managers/:managerId` | Unit heads | Rule D10 (422 `HEAD_MUST_BE_ACTIVE_EMPLOYEE`, 409 `UNIT_ALREADY_HAS_HEAD`) |
| `/api/organization/units/:id/members` | Members | Derived from current assignments |
| `/api/organization/users/:userId/managed-units` | Managed units | Active heads only |
| `/api/demo/set-persona` | Demo persona | Delete or hard-gate (V1) |
| `/api/internal/*` | Jobs and security | Internal key only (V14); add the identity jobs |
| `/api/approval`, `/leave`, `/requisition`, `/salary-grade`, `/notifications` forwarders | Forwarders | Allow-list (V13) |

---

## 11. Demo data: what goes and what stays

Decided on 6 Nov 2026: the live root is **CHAIRMAN**; logins that match no employee are **removed**; rows that depend on a removed record are **deleted** (after you read the collateral list); this is the **development** database.

### 11.1 The three groups of tables

Of the 133 tables:

**Group A: the script may delete rows (74 tables).** Rows belonging to a removed person, unit or vendor, and everything that depends on them.

| Schema | Tables |
| :--- | :--- |
| approval (3) | `tbl_Instance_Steps`, `tbl_Instances`, `tbl_Tasks` |
| auth (13) | `tbl_Delegation_Permissions`, `tbl_Delegations`, `tbl_Failed_Login_Attempts`, `tbl_Local_Credentials`, `tbl_Login_History`, `tbl_Login_Sessions`, `tbl_Org_Unit_Change_Log`, `tbl_Password_History`, `tbl_User_Invitations`, `tbl_User_Org_Unit_Assignment`, `tbl_User_Permission_Overrides`, `tbl_User_Roles`, `tbl_Users` |
| budget (4) | `tbl_Budget_Balance`, `tbl_Budget_Lines`, `tbl_Budget_Revision`, `tbl_Budget_Transactions` |
| employee (27) | `tbl_Employee` and its 26 child tables: Additional_Info, Address, Approval_Right, Assignment, Audit_Log, Award, Benefit, Contact, Core, Disciplinary, Document, Emergency_Contact, Experience, Family, Family_Sponsorship, File, File_Variant, Language, Personal, Qualification, Religious_Leave, Section_Progress, Skill, Tenancy, Version, Version_Change |
| leave (10) | `tbl_Employee_Leave_Enrollment`, `tbl_Employee_Work_Schedule`, `tbl_Leave_Approval_History`, `tbl_Leave_Audit_Log`, `tbl_Leave_Balance_Ledger`, `tbl_Leave_Balance_Snapshot`, `tbl_Leave_Payroll_Integration`, `tbl_Leave_Plan_Eligibility`, `tbl_Leave_Request`, `tbl_Leave_Request_Day` |
| masters (2) | `tbl_Org_Unit`, `tbl_Org_Unit_Manager` |
| notification (1) | `tbl_Notifications` |
| requisition (9) | `tbl_Requisition_Amendments`, `tbl_Requisition_Approvals`, `tbl_Requisition_Budget_Allocations`, `tbl_Requisition_Documents`, `tbl_Requisition_Line_Grades`, `tbl_Requisition_Lines`, `tbl_Requisition_Members`, `tbl_Requisition_Positions`, `tbl_Requisitions` |
| sourcing (3) | `tbl_Candidates`, `tbl_Contracts`, `tbl_Position_Vendors` |
| vendor (2) | `tbl_Vendor_Service_Charges`, `tbl_Vendors` |

Three of these (`approval.tbl_Instances`, `approval.tbl_Tasks`, `notification.tbl_Notifications`) reach a person or a unit only by a plain GUID with no foreign key, so the script finds their rows by those columns, not by the foreign-key graph; `approval.tbl_Instance_Steps` follows its instance. `requisition.tbl_Requisition_Approvals` has the same kind of plain-GUID column for the approving unit.

**Group B: history logs that mention people by id (9 tables), left as they are by default.** `approval.tbl_Events`, `approval.tbl_Outbox`, `employee.tbl_Employee_File_Event`, `employee.tbl_Employee_File_Staging`, `auth.tbl_Security_Events`, `auth.tbl_Logout_History`, `audit.ApiCallLog_Auth`, `audit.ApiCallLog_Business`, `audit.ApiCallLog_Org`. They have no foreign keys, so leaving them breaks nothing; code that reads them must cope with an id that no longer exists. Trimming the rows of removed people is an option (open item 11).

**Group C: never touched (50 tables).**

| Schema | Tables |
| :--- | :--- |
| approval (5) | `tbl_Process_Bindings`, `tbl_Process_Definitions`, `tbl_Process_Versions`, `tbl_Step_Definitions`, `tbl_Subject_Types` |
| audit (2) | `Devices`, `Sessions` |
| auth (2) | `tbl_Rate_Limit_Events`, `tbl_Security_Settings` |
| grade (1) | `tbl_Grade_Benifit` |
| leave (6) | `tbl_Holiday_Calendar`, `tbl_Holiday_Calendar_Day`, `tbl_Leave_Accrual_Run`, `tbl_Leave_Plan`, `tbl_Work_Schedule`, `tbl_Work_Schedule_Day` |
| masters (28) | `tbl_Banks`, `tbl_Benefit`, `tbl_Budget_Categories`, `tbl_Budget_Period`, `tbl_Data_Access_Policies`, `tbl_Data_Access_Rules`, `tbl_Dependency_Tier`, `tbl_Deployment_Model`, `tbl_Designation`, `tbl_Employee_Document_Type`, `tbl_Field_Visibility_Rules`, `tbl_Fiscal_Year`, `tbl_Grade_Category`, `tbl_Grades`, `tbl_LeaveTypes`, `tbl_Leave_Type`, `tbl_Org_Unit_Types`, `tbl_Permission_Conditions`, `tbl_Permissions`, `tbl_Role_Hierarchy`, `tbl_Role_Permission_Conditions`, `tbl_Role_Permissions`, `tbl_Roles`, `tbl_User_Types`, `tbl_Visibility_Policies`, `tbl_Visibility_Types`, `tbl_Workflow_Permission_Matrix`, `tbl_Workflow_States` |
| onboarding (1) | `CandidateAccessTokens` |
| requisition (2) | `tbl_Requisition_Number_Sequence`, `tbl_Requisition_Settings` |
| vendor (3) | `tbl_Deployment_Models`, `tbl_Grade_Benefits`, `tbl_Job_Grades` |

Two points to check in II0 rather than assume: whether any of the 50 holds demo rows you consider demo (for example demo designations or grades; the script never touches them, so you would remove those by hand), and whether `onboarding.CandidateAccessTokens` rows point at removed candidates (they expire by themselves).

### 11.2 Clean-up rules for the script (prompt II2)

| ID | Rule |
| :--- | :--- |
| R1 | It deletes only the roots that the worksheet marks `DELETE` (units, employees, logins, vendors) and what depends on them. Nothing else |
| R2 | A unit marked DELETE takes its whole subtree with it; the worksheet check refuses a KEEP unit below a DELETE unit |
| R3 | Order comes from the live foreign keys in `sys.foreign_keys` at run time, children before parents, not from a list in the script |
| R4 | A dependent row behind a required (NOT NULL) link is deleted; behind an optional link the column is set to NULL (for example a reporting manager who is removed) |
| R5 | **Collateral report.** Any row belonging to something you keep that would still be removed because it depends on a removed record through a required link (for example a requisition of a kept unit created by a demo login) is listed per table. Your decision of 6 Nov is that these rows are deleted, but the run still stops until you read the list and pass `--allow-collateral` |
| R6 | Plain-GUID references (the three tables named under Group A, the approving unit on requisition approvals, and the soft references in section 1, L10) are handled by a table of column rules in the script, each unit-tested |
| R7 | Append-only guard triggers on history tables are disabled only inside the transaction, only for tables in Group A, and re-enabled and verified before commit. The script fails if any trigger is left disabled |
| R8 | One transaction, `--apply` required (default is dry run), abort thresholds (`--max-delete-orgs`, `--max-delete-employees`, `--max-delete-users`) so a wrong worksheet cannot empty the database, and an abort if the keep list has no active administrator with a credential |
| R9 | Before deleting it saves the primary keys of every removed row in `zz_cleanup.manifest` (table, key, time), so what was removed can be found later |
| R10 | Idempotent: a second run removes nothing |
| R11 | It never touches Group C. Group B only with an explicit flag, and only rows of removed ids |
| R12 | After the run it executes `DBCC CHECKCONSTRAINTS ... WITH ALL_CONSTRAINTS`, the soft-reference queries (no kept row points at a removed id) and the health query A9 from the runbook, and prints all three |
| R13 | It cannot run unless the connection string names the dev database in an allow-list and a database copy taken today exists (Q5) |

---

## 12. Cutover order

1. **Freeze writers:** stop the backend, Antigravity test runs and scheduled jobs.
2. **Copy the database** (runbook section 0). This is your undo. Name it with the date.
3. **II0:** read-only discovery. You read the audit.
4. **Two empty columns (runbook D1) and the administrator becomes a real person (runbook B0).** Dry run first, then save. This comes before the worksheet because the old code contains "demo", so the worksheet would suggest deleting him.
5. **Worksheet** (runbook Part B, prompt II1). **You decide** and the safety check returns no blocking rows.
6. **Rehearse:** make a second copy (after step 4, so it matches reality), run the clean-up (II2) there, compare the results with what you expected.
7. **Run the clean-up on the dev database** after you approve the rehearsal.
8. **Link migration** (II3): backfill, sign-in names aligned to work emails (runbook D2d), fixes, constraints, triggers, views. Rehearse first on the second copy. After D2d is saved, update `E2E_ADMIN_USER` in your environment to the administrator's work email.
9. **Code** (II4 to II10), each on top of the migrated database.
10. **Provision the kept employees in bulk** (II5) with a previewed dry run.
11. **Contract phase** (II11): drop the old columns, validate every constraint.
12. **Verification** (II12) and the integrity view empty.

---

## 13. Prompts (for Antigravity)

### 13.1 Order and dependencies

| Prompt | Needs | Notes |
| :--- | :--- | :--- |
| II0 | nothing | Read-only audit (database and code). Send me the report before anything else. Covers the same ground as SS0 items 1, 3, 4, 6; run SS0 after it and reuse the answers |
| II1 | II0, and runbook D1 and B0 saved by you | Same-day database copy, then the worksheet. **You decide here** |
| II2 | II1 and your decisions | Clean-up script. Rehearsal copy first, dev database after my go |
| II3 | II2 | Link migration (runbook Part D) with data fixes and sign-in names aligned to work emails (D2d) |
| II4 | II3, and SS1 (the `EMPLOYEE` role and classes). If SS1 is not done, run it first | Identity module: provisioning, lifecycle, organization sync, integrity services |
| II5 | II4 | Employee creation calls provisioning; bulk provisioning for the kept employees. Replaces SS5's provisioning tasks 1 to 3 |
| II6 | II4 | Lifecycle events and the daily jobs |
| II7 | II4 | Organization flow rules |
| II8 | II4 | Retire alternate paths |
| II9 | II4 to II8 | Security hardening V1 to V22 |
| II10 | II5 to II9, and SS7 | Frontend |
| II11 | II10 and a clean integrity view | Contract phase |
| II12 | all | End-to-end verification and report |

### 13.2 House rules for every prompt

1. Read `CLAUDE.md`, this spec, the runbook `IDENTITY-LINK-AND-CLEANUP-RUNBOOK.md`, `docs/EMPLOYEE-SELF-SERVICE-PORTAL.md`, `docs/EMPLOYEE-BACKEND-BUILD.md`, `docs/EMPLOYEE-HISTORY-AND-VERSIONING.md`, `docs/APPROVAL-ENGINE-DESIGN.md`, `docs/LEAVE-APPROVAL-ENGINE-INTEGRATION.md`, `docs/NESTJS-STRUCTURE-SIMPLIFICATION.md`, and the Cybersecurity Architecture v1.2 sections 6, 7 and 9.
2. Backend: Controller, Service, Repository; raw parameterised SQL through the existing DataSource; class-validator DTOs with `whitelist` and `forbidNonWhitelisted`; other modules only through exported services; no table reads across modules. Follow the layout and response envelope the audit found.
3. Frontend: theme, fonts and control sizes from `globals.css` and existing components; logical CSS only; no mock data in shipped code; no new library without reporting it first.
4. Never show codes, GUIDs, keys or the words null/undefined to users. Dates `4 Aug 2026`, Asia/Dubai.
5. **Credentials.** The development administrator signs in with `E2E_ADMIN_USER` and `E2E_ADMIN_PASSWORD` from the environment (after runbook D2d, `E2E_ADMIN_USER` is the administrator's work email). The runtime database login comes from `DB_*` variables; migrations and the clean-up use a separate administrator login from `DB_ADMIN_*` variables; the database name allow-list is `ALLOWED_DB_NAMES`. None of these is ever written into a spec, script, test, report, log or commit.
6. **No secret in any output.** No password, hash, token, `Authorization` value or invitation link in logs, reports, CSVs, audit rows, test output or commits.
7. **Destructive work.** Dry run is the default. `--apply` is required to change anything. Run only against a database named in `ALLOWED_DB_NAMES`. Before any destructive step, check that a database copy taken today exists and print its name and state. Rehearse on a copy before the dev database.
8. **Row-level evidence stays private.** Counts, codes and check names go in committed reports. Row-level output (usernames, emails, names) goes only into `docs/evidence/identity/private/`, which is listed in `.gitignore` and never committed.
9. **Evidence rules.** Real SQL Server (the rehearsal copy, then the dev database), real logins through the login endpoint, personas created through the real APIs, no token signed in test code, no SQL inserts for users. A skipped test counts as FAIL. No illustrative output: paste the real command and its real output. Write NOT PROVEN where something could not be proven, never PASS.
10. **Do not change anything beyond what a prompt names.** If a change outside the named files is needed, stop and report. Existing tests keep passing; paste the summary lines.
11. End every prompt with a verify table `check | expected | actual | pass`. One commit per prompt.

### II0: Discovery (read-only) 🛑

```
CONTEXT
Read docs/EMPLOYEE-USER-ORG-INTEGRATION.md fully, the runbook and the house rules. Change nothing, in the code or the database. Write docs/IDENTITY-AUDIT.md (counts, codes and file paths only; row-level output goes to docs/evidence/identity/private/ which must be in .gitignore).

TASK — answer each point with file paths and line numbers; "not found" is acceptable, a guess is not.
1) Database: run runbook Part A (A1 to A9) read-only with the runtime login or the admin login as the audit needs. Paste the summaries: rows per table, triggers (including every append-only guard by name and the tables they protect), temporal tables, unique indexes on the identity tables, foreign keys that reference users, employees, units and vendors with their delete actions, the account mix (A4), the org tree with counts (A6), the unreachable units, the health counts (A9). Confirm that CHAIRMAN is the live root and show its tree; list any other root and what hangs on it.
2) The database login the running app uses: its roles and permissions (can it ALTER a table? DISABLE a trigger? is it db_owner?). Same for the migration login if one exists.
3) Every code path that INSERTs or UPDATEs auth.tbl_Users (create, invite, import, vendor users, seed scripts, demo persona, onboarding conversion, tests, scripts). For each: file, function, the columns it writes.
4) Every code path that INSERTs or UPDATEs employee.tbl_Employee, tbl_Employee_Core, tbl_Employee_Assignment (create, import, onboarding conversion, edit). Which of header or Core does the code read for status, names and dates; do they agree in the data (count of disagreements)?
5) Every writer and reader of Users.org_unit_id, auth.tbl_User_Org_Unit_Assignment, and User_Roles.org_unit_id; what Employee_Assignment.org_unit_id is set from today; what the free-text name columns and employee.organization_id and organization_name contain; how many current assignments have no org_unit_id.
6) Login: which table holds the password the login reads (Users.password_hash or Local_Credentials); how many users have each; what happens at login, at refresh and in the session check for a disabled user, a locked user, and an employee who is archived or past end of service (today: nothing?). Lockout, rate limits and MFA state.
7) How auth.tbl_Users.employee_id is written and read today; its content in rows (code, GUID, empty; counts); the existing link, create-with-invitation and unlink code; how invitations are delivered in the dev environment; the username rule; how many active employees have no work email (current contact row), how many work emails are shared by two or more employees, how many logins have a sign-in email equal to an employee's work email; whether any code writes `ad_object_id`; how the login looks a user up (by username or by email, and case handling).
8) Roles: every role with user count; whether EMPLOYEE exists; which roles count as administrator (this fills the AdminRoleCodes list in runbook B2); role assignment code and its checks (self-assignment, escalation, last administrator).
9) Approval engine: how a task's assignee is resolved (user, unit head, role, delegate); what happens to PENDING tasks of a disabled or removed user today; how reassignment works (REASSIGNED status, which function); how unit heads are used; what happens when a unit has no active head.
10) Where else user GUIDs or employee GUIDs are stored without foreign keys (the list in spec section 1, L10 and anything else the code writes): table, column, written by.
11) The Next.js proxy: the full list of explicit bypasses (path, reason); how it separates internal and vendor users (by UserType, by role, by token claim?); what the catch-all forwarders validate (path, method, headers); how /api/internal/* is protected and whether a browser session can reach it; /api/demo/set-persona: what it does, where it is enabled, how it is gated; CORS.
12) Organization: how unit moves, deactivation, deletion and manager assignment are validated in the code today; distribution of employees by unit type level.
13) Existing tests: baseline pass counts for backend, frontend and e2e (paste summary lines).
14) Conflicts between this spec and the code, and any statement in this spec that the code makes false.
15) Single sign-on readiness (D21): where the login looks the user up, what the token carries, where `ad_object_id` is read or written, and whether a second identity provider could be added without a schema change.

FINISH with: questions this spec does not answer, risks, and a table "need | exists? | path | reuse or build".
```
🛑 Send me the audit.

### II1: Database copy and the worksheet 🛑

```
CONTEXT
Read spec sections 11 and 12, the runbook Parts B and C, and the II0 audit.

TASK 1 — Database copy. Create a copy of the dev database named DIEZ-BUILD-DB-before-identity-<YYYYMMDD> (runbook section 0: CREATE DATABASE ... AS COPY OF, executed in master with the admin login). Poll until state_desc is ONLINE, then compare row counts per table between the source and the copy (they must match, except for rows written in the seconds between). Print the copy name, state and the comparison summary. If the copy cannot be created, STOP and tell me; do not continue.
TASK 2 — Worksheet. First check that B0 has been saved by me (runbook D2c returns one row: the administrator linked to the employee with the new code, a unit inside CHAIRMAN); if not, STOP. Create the zz_cleanup tables (runbook B1). Fill the suggestions (B2) with the live root code and administrator role codes the II0 audit identified, and the demo patterns plus any patterns the audit found in the data. Do not set any decision.
TASK 3 — Review pack. Write docs/evidence/identity/private/worksheet-review.md with, for units, employees, logins and vendors: the suggested KEEP and DELETE lists with reasons, grouped so I can read them in minutes (units as a tree). Add the "needs a look" list: KEEP rows whose reason is not "inside the live organisation" or "no demo marker", administrators, logins with no employee, employees with no unit, and the WARN rows from check B4. Put counts only in the committed report.
TASK 4 — A small script scripts/identity/apply-worksheet-decisions.ts that reads a file I give you (docs/evidence/identity/private/decisions.csv with columns entity, code, decision) and writes the decisions, rejecting anything that is not KEEP or DELETE, and then runs check B4 and prints the blocking rows. Dry run by default.
STOP. Do not decide anything yourself.
```
🛑 I decide, then run the apply script. Continue only when check B4 returns no blocking row.

### II2: Clean-up script

```
CONTEXT
Read spec section 11 (groups A, B, C and rules R1 to R13), runbook Part C, the II0 audit and the worksheet. The decisions are mine and are final.

TASK 1 — scripts/identity/cleanup-demo-data.ts (TypeScript, the admin DB login from DB_ADMIN_*; plain SQL through the DataSource). Build everything from the live metadata:
  - guards first: ALLOWED_DB_NAMES, a copy dated today exists, check B4 returns no blocking row, the keep list has an active administrator with a credential, thresholds not exceeded;
  - the deletion plan from sys.foreign_keys (children before parents), plus a table of column rules for the plain-GUID references of Group A (approval.tbl_Instances.requester_user_id and org_unit_id, tbl_Tasks.assignee_user_id and assignee_org_unit_id and decided_by_user_id, tbl_Instance_Steps via instance, notification.tbl_Notifications.user_id, requisition.tbl_Requisition_Approvals approver unit, and any more found in II0 point 10), each with a unit test;
  - nullable links are set to NULL, required links delete the child (R4); the collateral report (R5) is printed before anything is applied and the run stops unless --allow-collateral is passed;
  - the manifest table zz_cleanup.manifest (R9);
  - append-only triggers disabled only inside the transaction for Group A tables and re-enabled and verified before commit (R7); fail if any is left disabled;
  - default is a dry run printing table | action | rows; --apply changes data, in ONE transaction;
  - after: DBCC CHECKCONSTRAINTS WITH ALL_CONSTRAINTS, the soft-reference queries, runbook A9, and the list of what remains (counts and codes).
TASK 2 — Never touch Group C; Group B only with --trim-history and only rows of removed ids.
TASK 3 — Rehearsal. On a SECOND copy (DIEZ-BUILD-DB-rehearsal-<date>) run the script: dry run, read the output, apply, apply again (second run must delete nothing). Print the before and after counts for every Group A table, the collateral report, the manifest total (must equal the rows deleted), the DBCC result, the soft-reference result, A9, and a checksum of the core columns of every KEPT unit, employee, login and vendor before and after (equal, except rows named in the collateral report).
TASK 4 — Failure test on the rehearsal copy: inject an error halfway (a test hook) and prove the transaction rolls back (counts equal the start) and no trigger is left disabled (query pasted).
TASK 5 — Refusal tests: no --apply (no change), an undecided worksheet row, a KEEP unit under a DELETE unit, no kept administrator, a threshold exceeded, a database not on the allow-list, no copy dated today. Each must refuse with a plain message.
STOP after the rehearsal. Do not run against the dev database.
```
🛑 Send me the rehearsal report. I approve, then you run it once on the dev database.

### II3: Link migration

```
CONTEXT
Read spec sections 2, 3, 5, the runbook Part D and the II2 results.

TASK 1 — db/migrations/identity-link.sql, idempotent, with a rollback section, built from runbook D1 to D6 (columns, backfill logic as a script, constraints added WITH NOCHECK then validated, view, triggers, indexes, integrity view). Run with the admin login. Keep the runbook and the migration identical; if you change the SQL, change the runbook too.
TASK 2 — Backfill script scripts/identity/link-existing-users.ts (dry run default): fills linked_employee_id only for clean one-to-one matches (D2); writes the ambiguous pairs, the references pointing at nothing and the INTERNAL logins still unlinked to docs/evidence/identity/private/link-report.csv; suggests links by the old reference or by sign-in email = work email (D2, D2b) but never applies a suggestion without my confirmation file (decisions in link-decisions.csv: user, employee code, action LINK or EXCEPTION or REMOVE). Then the sign-in names: run runbook D2d as a dry run, report counts only (changed, already correct, blocked with the reason), apply after my go, and write the blocked list to docs/evidence/identity/private/work-email-report.csv for HR. When it has saved, remind me to update E2E_ADMIN_USER.
TASK 3 — Org mapping: for current assignments with no org_unit_id, map the free-text unit, department and section names to units where the match is exact, case-insensitive and unique; write the rest to the report for HR; apply only the exact matches (dry run first). Fix duplicate current assignments by keeping the latest effective_from and closing the others, listing each.
TASK 4 — Check that the administrator is linked to the employee with the new code (runbook B0 and D2c: one row, unit inside CHAIRMAN, administrator role, no exception text). Do not set an exception for the administrator.
TASK 5 — Run the whole migration on the rehearsal copy, then the rollback, then the migration again; then on the dev database after my go. Validate the constraints (D4) and print is_not_trusted for each new constraint (must be 0). Run D5b and print what was switched off.
TASK 6 — Tests on the real database for every rule in section 3 that the database enforces: duplicate link refused; second login for one employee refused; INTERNAL with no employee and no exception refused; VENDOR with an employee refused; enabling a login for an inactive employee refused (50101); an employee going INACTIVE, archived, deleted, or past end of service turns the login off and ends the sessions in the same statement; a loop in the tree refused (50111); switching off a unit with active people refused (50112); two current assignments refused; two active heads refused; duplicate username and email refused; a person login whose username differs from its email refused; two current contact rows with one work email refused. Each test shows the real error.
```
✅ `feat(identity): link, constraints, guards, integrity view`

### II4: Identity module

```
CONTEXT
Read spec sections 2 to 9, the II0 audit and the SS1 results (role EMPLOYEE, permission classes).

TASK 1 — IdentityModule exporting services (other modules call them; none reads identity tables directly):
  a) EffectiveStatusService.isEffectiveActive(employeeId) and a batch form, implementing exactly the definition in employee.vw_Employee_Effective_Status. A test compares the service and the view over a matrix of cases (deleted, inactive flag, archived, INACTIVE, ON_LEAVE, end date yesterday, today, tomorrow, empty, around midnight Asia/Dubai).
  b) IdentityProvisioningService.provision(tx, employeeId, options): username and email = the lower-case work email (D2, D13), refused with 422 WORK_EMAIL_REQUIRED when it is missing and 409 WORK_EMAIL_TAKEN when another login or a current contact row already uses it; INTERNAL; linked_employee_id; EMPLOYEE role; copies; audit; takes the caller's transaction so the employee and the login commit together. No password is created.
  c) IdentityLifecycleService: disable, enable (guarded), archive handling, end-of-service handling, contract end, reinstate (no re-enable), code correction (D12: the code only), change of work email and sign-in name with verification (D13), the last-administrator protection (D22), all with reasons, session and refresh-token revocation, cache invalidation, audit.
  d) OrgProjectionService.sync(tx, employeeId): copies the unit, names and job title; ends scoped roles on a transfer (D9); returns what changed.
  e) IdentityIntegrityService reading auth.vw_Identity_Integrity and adding the EMPLOYEE-role checks (I11) and NO_ACTIVE_ADMINISTRATOR (I17, the role codes from II0) in code; GET /administration/identity-integrity with permission IDENTITY_INTEGRITY_VIEW (new, class GLOBAL, system administrator only), grouped by check with counts and a capped list of subjects (no secrets).
  f) Audit: reuse the audit mechanism II0 found; otherwise create auth.tbl_Identity_Audit (spec section 5) with the append-only guard. The actor is a user GUID.
TASK 2 — Errors with plain messages: EMPLOYEE_NOT_ACTIVE 409, USE_EMPLOYEE_CREATE 422, USERNAME_TAKEN 409, EMPLOYEE_CODE_LOCKED 409, HEAD_MUST_BE_ACTIVE_EMPLOYEE 422, UNIT_ALREADY_HAS_HEAD 409, REASON_REQUIRED 422, WORK_EMAIL_REQUIRED 422, WORK_EMAIL_TAKEN 409, WORK_EMAIL_CHANGE_VIA_IDENTITY 409, LAST_ADMINISTRATOR_PROTECTED 409.
TASK 3 — Tests on the real database: each service operation, each error (including every last-administrator refusal and the same actions succeeding when a second administrator exists), transaction behaviour (a failure after the login insert rolls back the employee), the status service versus the view matrix, audit rows with actor GUIDs and no secrets.
```
✅ `feat(identity): provisioning, lifecycle, projection, integrity services`

### II5: Provisioning at employee creation, and bulk for existing employees

```
CONTEXT
Read spec sections 2 (D1, D13, D16), 6, 10 and the II4 results.

TASK 1 — Employee creation (the existing create service, and the onboarding-completion path, and the bulk employee import if it exists) calls IdentityProvisioningService inside the same transaction. The work email is a required field and is checked for uniqueness before anything is written. A failure of the login rolls back the employee. After commit, send the invitation to the work email when the toggle is on; a mail failure never rolls back; the status becomes INVITATION_FAILED with a retry action. The response includes the account status (never a token or link).
TASK 2 — Duplicate-person warning at creation: same national ID or passport number as an existing employee returns a warning the HR user must confirm (not a block).
TASK 3 — Status per employee, derived and not stored twice: NOT_ACTIVATED, INVITED (expiry), ACTIVE (last sign-in), LOCKED, DISABLED (reason), INVITATION_FAILED, and for a kept employee that has no work email yet NO_LOGIN_NEEDS_WORK_EMAIL. Expose through the existing portal-access endpoints from the self-service spec (SS5 tasks 1 and 2 are replaced by this).
TASK 4 — Bulk provisioning for the kept employees: scripts/identity/provision-existing.ts and the API behind the Portal access bulk page. Dry run first: how many get a login, how many already have one, who is skipped and why (no work email: NEEDS_WORK_EMAIL, listed for HR; the same address on two employees: WORK_EMAIL_SHARED). Apply creates logins and the EMPLOYEE role; invitations are a separate, previewed, throttled step (up to 500 per batch, resumable, idempotent per employee, CSV result without secrets).
TASK 5 — Tests on the real database with real logins: create an employee and sign in through the real invitation flow; forced failure paths; two employees with the same work email (the second is refused); an employee with no work email (refused at creation, skipped in bulk); the bulk dry run, apply and second apply; no secrets in the CSV or the logs (scan pasted).
```
✅ `feat(identity): provisioning on employee creation, bulk for existing`

### II6: Lifecycle and the daily jobs

```
CONTEXT
Read spec section 6 and the II4 services.

TASK 1 — Wire every row of section 6 to the services: transfer (copies, scoped roles ended, head position ended, review lists), manager change (new manager must be effective active), code correction (the code only), work email change (the verified action changes the work email and the sign-in name together), end-of-service, INACTIVE, archive, reinstate (login stays off), rehire, contract end, manual disable and enable, unit head assigned, vendor deactivated. Each archive, INACTIVE, end-of-service, disable and role-removal path is refused for the last active administrator (D22).
TASK 2 — Leaving flow (D17): re-assign PENDING and QUEUED approval tasks of the user to the active delegate through the engine's own reassign function; if none, mark the task "needs a new approver" and notify HR; end delegations involving the person; end head positions and raise a vacancy notice. Report what the engine does when nobody is available.
TASK 3 — Daily job POST /internal/jobs/identity-lifecycle (existing job protection): turns off logins whose employee passed the end-of-service date (Asia/Dubai); contract-end warnings (30, 7, 0 days) and the optional automatic disable; repairs copy drift (O3) and reports each repair; reports integrity counts. Idempotent. No change to HR data except the copies.
TASK 4 — Request-time check (V9): sign-in, refresh and the session validation apply the effective-active definition with no extra statement per request beyond one indexed lookup (measure).
TASK 5 — Tests on the real database with real logins for every event: login behaviour before and after, sessions revoked, tasks handled, audit rows, job idempotency, a session of an employee whose end date passes while signed in is rejected on the next request without the job having run.
```
✅ `feat(identity): lifecycle events and daily jobs`

### II7: Organization flow rules

```
CONTEXT
Read spec section 7 and the II0 answers on units.

TASK 1 — Organization services use the rules: no loop (service check plus the database trigger), move recalculates nothing stale, deactivation refused while active people or sub-units exist (409 with the counts and a plain sentence), warning with counts for open requisitions or budget lines (O9), DELETE of a referenced unit refused ("switch it off instead").
TASK 2 — Unit heads: only a linked effective-active employee's login (422), one active HEAD per unit (409), ended automatically when the person leaves or moves, vacancy list visible to HR and the system administrator; GET /api/organization/units/:id/members derived from current assignments.
TASK 3 — Employee assignment changes always go through OrgProjectionService in one transaction; a unit that is not active or does not exist is refused; the free-text name columns are filled from the unit path.
TASK 4 — Tests on the real database with real logins: every refusal and its message, move with scoped roles, transfer flow end to end, vacancy, members list equals assignments.
```
✅ `feat(organization): flow rules, head rules, guards`

### II8: Retire alternate paths

```
CONTEXT
Read spec section 10 (pages and APIs) and the II0 audit.

TASK 1 — Pages: remove /register (404), /users-demo, /app/administration/users2/** (all), redirect /users/new and /app/administration/users/new to /app/employees/new; retire /app/administration/users/import (INTERNAL). Update every link that pointed at them (grep proof).
TASK 2 — APIs: POST /api/authorization/users INTERNAL returns 422 USE_EMPLOYEE_CREATE; the user import routes are removed for INTERNAL; DELETE /api/authorization/users/:id returns 405; /api/demo/set-persona deleted. If something still needs it, tell me what, and gate it behind DEMO_PERSONA_ENABLED (off by default) so that it also refuses any database not on ALLOWED_DB_NAMES.
TASK 3 — Development-only pages (/design-system, /app/dev/**, *-demo, primitives-demo) excluded from production builds (V20); prove with the build output.
TASK 4 — Tests: every removed route 404 or 405, redirects, the employee screen as the only creation path (a test enumerates every route that can insert into auth.tbl_Users and asserts exactly the provisioning service, the vendor-user service and the invitation acceptance).
```
✅ `chore(identity): retire alternate account paths`

### II9: Security hardening

```
CONTEXT
Read spec section 9 (V1 to V22) and the II0 audit points 2, 6, 8, 11.

TASK 1 — Implement and test V3 (PATCH whitelist; each forbidden field tried), V5 (EMPLOYEE role rules, no self role edit, no escalation, last administrator, reason), V7 and V8 (token properties, single use, expiry, revocation of older tokens, identical responses and similar timing for unknown and known users on sign-in, reset and invitation validation, no reset for disabled accounts, sessions ended after a reset, rate limits), V9 and V10, V11 (unknown fields rejected on employee create and update), V12 (static scan for string-built SQL in the identity, employee and organization modules), V16 and V17 (audit completeness, log scan), V22 (every path that could change the work email of a linked employee tried: contact screen, import, API, direct PATCH; only the verified action succeeds).
TASK 2 — Forwarders (V13): allow-list of path prefixes and methods per forwarder, header stripping, no trust of client identity headers; tests with allowed and disallowed paths. /api/internal/* (V14): internal key only; a browser session gets 401 or 403. Proxy bypasses (V15): remove any that are not public pages; list the remaining ones with reasons in the report.
TASK 3 — Database separation (V19): propose the permission set for the runtime login and provide scripts/identity/runtime-login-permissions.sql (a script for me to run, not to apply yourself); prove with the current login what it can and cannot do today.
TASK 4 — MFA state for administrator roles (V18): report only.
TASK 5 — Single sign-on readiness (V21): report only. Write docs/SSO-READINESS.md: what the login code would need to change for Entra ID (callback, object id and tenant link, disabling the local password per person, break-glass decision), where `ad_object_id` is used today, and whether a second identity provider fits without a schema change. No single sign-on code is built here.
```
✅ `feat(security): identity hardening`

### II10: Frontend

```
CONTEXT
Read spec section 10, the SS7 foundation and the II4 to II9 APIs.

TASK 1 — Employee creation page: the work email is required with a live uniqueness check; shows the sign-in name the person will get (the work email), the roles, the invitation toggle (default on), the duplicate-person warning, and the resulting account status after saving; clear sentences for the email cases (missing, already used by someone else).
TASK 2 — Employee detail: Portal access sheet (status with icon and words, last sign-in, invitation expiry; Send invitation, Resend, Disable with reason, Enable, Change work email and sign-in name with the verification step; code correction for the system administrator only).
TASK 3 — Administration > Users: linked-employee columns and the derived status; filters (type, status, exception, no employee); the account detail shows the linked-employee card and read-only identity fields; remove the retired actions.
TASK 4 — Organization pages: show the head and vacancy, the guard messages, members from assignments, a transfer dialog that previews the effects (copies, roles that will end, head position, tasks to review) before saving.
TASK 5 — Administration > Identity health page (or a tab on the security dashboard): counts by check and severity with links to the subjects; the safe repairs (copy drift) as buttons with confirmation; no secrets shown.
TASK 6 — Sign-in page wording: the field is labelled "Work email" and the value is trimmed and lower-cased before the lookup; errors stay generic (V8); nothing else on the page changes.
TASK 7 — Playwright on the real routes with real logins: every page and state, 390 / 768 / 1440 px, RTL at 390 and 1440, axe 0 serious or critical, keyboard-only path through creating an employee and disabling a login; screenshots saved.
```
✅ `feat(identity-ui): creation, portal access, users, organization, health`

### II11: Contract phase

```
CONTEXT
Read spec sections 2 (D3, D14), 5 and the integrity view result.

TASK 1 — Precondition: auth.vw_Identity_Integrity is empty (paste). If not, STOP.
TASK 2 — Stop writing the legacy columns; prove with grep that nothing reads auth.tbl_Users.employee_id or auth.tbl_Users.password_hash. Move any remaining hash from Users to Local_Credentials (dry run, then apply, count only), then drop both columns in a migration with a rollback section that restores the columns empty.
TASK 3 — Validate every constraint added unchecked and print is_not_trusted for all of them (must be 0).
TASK 4 — Remove compatibility code and the retired routes' leftovers.
```
✅ `chore(identity): contract phase`

### II12: Verification and report 🛑

```
CONTEXT
Read spec section 14 and house rules 7 to 9.

TASK 1 — Stack and logins: admin through the login endpoint (credentials from the environment). Create ID-prefixed personas through the real APIs and sign them in through the real login endpoint: employees A and B (internal, different units), C (outsourced), D (end of service tomorrow), E (end of service yesterday, job not yet run), F (no work email: creation is refused with the plain message), G (department head with only the Employee role, with approval tasks), H (HR manager who is also an employee), I (employee who will be transferred), J (employee who will be archived), a vendor user, and an administrator with the new permissions.
TASK 2 — Run every check Q1 to Q47. For each: the command or Playwright test name, the real output, the screenshot path, saved under docs/evidence/identity/. A skipped test is a FAIL. Anything not proven is NOT PROVEN.
TASK 3 — Break-and-repair table: for every check in auth.vw_Identity_Integrity, break the rule on the rehearsal copy (by SQL, with the admin login), show the check fires, repair it through the product (or the nightly job), show it clears. Columns: check | how it was broken | fired | repaired by | cleared.
TASK 4 — List every file changed outside the modules this spec names (git diff --stat per commit) and justify each in one sentence.
TASK 5 — Report docs/EMPLOYEE-USER-ORG-ACCEPTANCE.md with "id | check | evidence file | what it shows | pass". State total tests, skipped (must be 0), console errors (must be 0). Paste unedited summary lines of the backend tests, Playwright, the existing suites, scripts/check-logical-css.sh, and git log --oneline.
TASK 6 — Clean up only the ID-prefixed data you created, through the APIs, and report what remains. Final state: integrity view empty (pasted).
```
🛑 Send me the report.
✅ `test(identity): end-to-end verification`

### 13.3 Changes to the self-service spec

| In `EMPLOYEE-SELF-SERVICE-PORTAL.md` | Change |
| :--- | :--- |
| D3 role lifecycle | The `EMPLOYEE` role is granted at provisioning to every login, because every employee now has one; it is still never grantable by hand |
| Section 7 and SS5 tasks 1 to 3 | Replaced by II5. SS5 task 4 (the daily job) is merged into II6 |
| SS0 | Items already answered by II0 are reused, not repeated |
| SS1 | Runs before II4. Its backfill of the `EMPLOYEE` role becomes part of provisioning (II5 bulk step) |
| Open item 1 (username) | Answered: the sign-in name is the work email (D2) |
| Open item 2 (no email) | Answered: everyone has a work email; no placeholder and no activation-code flow (D13) |
| Anything that builds the username from the employee code | Replaced: the username is the work email |

---

## 14. Acceptance (used by II12)

| ID | Check |
| :--- | :--- |
| Q1 | A database copy dated today exists and is online; row counts of the copy equal the source at copy time (pasted) |
| Q2 | Every worksheet row has a decision made by the owner; check B4 returns no blocking row; the decision counts are in the report (no row-level data) |
| Q3 | Rehearsal run on a second copy: before and after counts for every Group A table; the manifest total equals the rows deleted |
| Q4 | Kept data intact: row counts and a checksum of core columns for kept units, employees, logins and vendors are equal before and after, except rows named in the collateral report |
| Q5 | The script refuses: without `--apply`; with an undecided row; a KEEP unit under a DELETE unit; no kept active administrator with a credential; a threshold exceeded; a database not on the allow-list; no copy dated today |
| Q6 | `DBCC CHECKCONSTRAINTS WITH ALL_CONSTRAINTS` reports zero violations; the soft-reference queries return zero; Group C row counts are identical before and after |
| Q7 | A second run deletes nothing; an injected failure rolls everything back (counts equal the start); no trigger is left disabled (query pasted) |
| Q8 | The units, employees, logins and vendors that remain equal the KEEP rows exactly (codes pasted); no demo pattern matches any remaining row |
| Q9 | Every INTERNAL login is linked (no exception rows exist); the administrator login is linked to the employee `SYSADMIN-001` (runbook D2c: one row, a unit inside CHAIRMAN, the administrator role); the D3 queries are empty; every new constraint has `is_not_trusted = 0` |
| Q10 | An employee set to INACTIVE, archived, deleted, or given a past end-of-service date: the login is off in the same statement, sessions are ended, and the old session fails on its next request |
| Q11 | Enabling the login of such an employee fails with the plain message; after the employee is effective active again, HR can enable it |
| Q12 | An employee whose end-of-service date was yesterday (Asia/Dubai) cannot sign in or refresh even before the daily job runs; the job then switches the login off; an employee whose end date is today can still sign in |
| Q13 | The midnight boundary in Asia/Dubai is tested with a computed date and not the UTC date |
| Q14 | Creating an employee creates the login, the `EMPLOYEE` role and the copies in one transaction; a forced failure of the login insert leaves no employee row; a failed invitation leaves the employee and login with status INVITATION_FAILED and a working retry |
| Q15 | Doors closed: `POST /api/authorization/users` for INTERNAL gives 422; `/register` 404; the `users2` pages, the user import and the old invitation form are gone or redirect; `set-persona` is deleted or refused (calls pasted); a test lists every route that can insert into `auth.tbl_Users` and finds only the allowed services |
| Q16 | The database refuses a second login for one employee, a duplicate username and a duplicate email (direct SQL on the rehearsal copy); two employees with the same work email: the second is refused with a plain message (409 `WORK_EMAIL_TAKEN`) |
| Q17 | Role rules: `EMPLOYEE` cannot be assigned or removed by hand (409); nobody edits their own roles; no grant beyond the grantor's own permissions; the last administrator is protected |
| Q18 | `PATCH` on users rejects each forbidden field (each tried, 422); `DELETE` on a user gives 405 |
| Q19 | Transfer: copies update in the same transaction; roles scoped to the old unit end; unscoped roles stay; the head position of the old unit ends with a vacancy notice; the review lists are produced |
| Q20 | Corrupt a copy by hand: the integrity view shows it; the nightly job repairs it and reports the repair |
| Q21 | A loop in the tree is refused (50111) through the API and by direct SQL; switching off a unit with active people is refused (50112); deleting a referenced unit is refused; a move keeps subtree scopes correct |
| Q22 | Unit head rules: only a linked effective-active employee; a second HEAD is refused; when the head leaves the position ends and the vacancy is visible; approval routing for a vacant unit behaves as II0 described |
| Q23 | Leaving flow: pending tasks are re-assigned to the delegate or flagged; delegations end; `OPEN_TASK_FOR_UNAVAILABLE_USER` and `DELEGATION_WITH_UNAVAILABLE_USER` are empty afterwards |
| Q24 | Employee code correction: only the code changes (the username and the sessions are untouched), audit row; a collision is refused; refused for anyone but the system administrator; the code is read-only everywhere else |
| Q25 | The personal email never changes the sign-in email; the contact screen, the import and the API refuse to change the work email of an employee with a login (409 `WORK_EMAIL_CHANGE_VIA_IDENTITY`); the change-work-email action needs the verification link, notifies the old address, then changes the contact row, `Username` and `Email` together and ends all sessions; reset goes only to the sign-in email |
| Q26 | One password store: sign-in reads only `Local_Credentials`; no hash in `Users` (query pasted after II11); a completed reset ends all sessions |
| Q27 | Takeover and enumeration: identical messages and similar timing for known and unknown users on sign-in, reset and invitation validation; reset for a disabled account refused; a used, expired or superseded token refused; rate limits trigger |
| Q28 | Self-service isolation (P6 of the self-service spec) holds for every linked employee; an Employee-only login's permission list contains only SELF-class permissions |
| Q29 | The integrity view is empty at the end (pasted). The break-and-repair table shows each check firing on a deliberately broken case and clearing after repair |
| Q30 | Bulk provisioning: dry run counts, apply, second apply changes nothing; employees without email are listed with the reason; no secrets in the CSV or the logs |
| Q31 | Every identity operation in Q10 to Q26 has an audit row with the actor's GUID, old and new values and a reason; the audit table refuses UPDATE and DELETE; no secret in any row |
| Q32 | The log scan finds no token, password, `Authorization` value or link with a token (scan command and result pasted) |
| Q33 | The runtime database login cannot `ALTER TABLE` or `DISABLE TRIGGER` (the attempts and the permission errors pasted), or the gap is reported with the script that closes it |
| Q34 | Forwarders and bypasses: every proxy bypass listed with its reason; disallowed paths and methods are refused; client identity headers are ignored; `/api/internal/*` refuses a browser session |
| Q35 | Unknown fields are rejected on employee create, employee update and user update; client-supplied `linked_employee_id`, `employee_id` and `employee_code` (after creation) are rejected |
| Q36 | A static scan finds no `DELETE` of users, employees or units in application code; API attempts get 405 or 409 |
| Q37 | The production build contains none of the development-only pages |
| Q38 | Vendor separation: a VENDOR login cannot open `/app/*` or internal APIs; an INTERNAL login cannot open `/vendor/*`; an outsourced employee is an INTERNAL account: signs in to the internal portal, sees `/app/me`, and cannot open `/vendor/*` |
| Q39 | After a transfer the employee appears in the new unit's members and not the old one; approval routing and requisition visibility follow the new scope |
| Q40 | Existing suites still pass (summary lines pasted); every change outside the named modules is listed with a reason |
| Q41 | Performance reported, not assumed: bulk provisioning time per 1,000 employees on the rehearsal copy; statements per request for `/auth/me/context` and the request-time check do not grow with roles or menu items |
| Q42 | The rollback of the link migration runs on a rehearsal copy and the application still starts |
| Q43 | Frontend: creation page, Portal access sheet, Users list and detail, organization pages, Identity health: every state at 390, 768 and 1440 px; RTL at 390 and 1440; axe 0 serious or critical; keyboard-only run |
| Q44 | Work email is the sign-in name: an employee cannot be created without a work email (422) or with one that another login or a current contact row uses (409); the created login has `Username` = `Email` = the lower-case work email; the database refuses a person login whose username differs from its email, two logins with one email, and two current contact rows with one work email (direct SQL on the rehearsal copy, errors pasted); runbook D2d on the rehearsal copy changes the sign-in names, lists the blocked ones with reasons and ends the sessions of the changed ones |
| Q45 | Single sign-on readiness: `ad_object_id` is unique when filled (direct SQL); no code writes it today (grep pasted); `docs/SSO-READINESS.md` exists and states the object id and tenant as the key, no account creation by sign-in, no roles from claims, one audited first link by verified work email, employment status still deciding, and the local-password and break-glass decision; the login can take a second identity provider without a schema change (II0 point 15) |
| Q46 | Administrator: the login is linked to `SYSADMIN-001` and holds the administrator role; archiving its employee, setting it INACTIVE, giving it a past end-of-service date, disabling the login and removing the role are each refused while it is the last active administrator (409 `LAST_ADMINISTRATOR_PROTECTED`, calls pasted); with a second administrator the same actions on the first succeed; the audit row for the code correction exists |
| Q47 | Evidence rules met: real database, real logins from the environment, no token signed in test code, no SQL inserts for users, 0 skipped, nothing illustrative, NOT PROVEN where unproven |

---

## 15. Your answers and what is still open

### 15.1 Answered on 6 Nov 2026

| # | Question | Your answer | What it changed |
| :--- | :--- | :--- | :--- |
| 1 | Which organization is the live root? | `CHAIRMAN` | Default in the worksheet (runbook B2) and the live-root guard in B0; II0 shows the tree (A6) and any other root |
| 2 | Employees with no email | Everyone will have an email | The work email is required (D13, I16); no placeholder address and no activation-code flow. A kept employee without one is listed for HR and gets a login once the address is added |
| 3 | Username | Default to the work email; later to be linked with Azure Entra ID single sign-on | Username = Email = lower-case work email (D2, I14); D21, V21 and Q45 prepare the single sign-on; the employee code is no longer a sign-in name |
| 4 | The administrator | A real person: link it to the employee Suyog Pazhayapurayil Sanjeevan and change his code from `DEMO-EM9-002` to something that resembles system admin | Runbook B0 (suggested code `SYSADMIN-001`), no exception (D5), last-administrator protection (D22, Q46) |
| 5 | Logins that match no employee | Remove | The worksheet marks them DELETE (runbook B2); the list in D2b should be empty after the clean-up |
| 6 | Outsourced employees | Internal portal | INTERNAL accounts in the internal portal, vendor shown from the assignment (D4, Q38) |
| 7 | Collateral data | Deleted | R5: deleted after you read the collateral list and pass `--allow-collateral` |
| 8 | Is this the development database? | Yes | `ALLOWED_DB_NAMES` holds this database only (D19, R13) |

### 15.2 Still open

Reply with the number and your answer; anything you do not answer keeps the default. **None of these blocks the clean-up.**

9. **After a transfer**, end the roles scoped to the old unit automatically (default), or only flag them for review?
10. **Unit heads.** Should being named head of a unit also grant a role (for example line manager) automatically? Default no: roles stay explicit.
11. **History logs of removed people** (group B): leave as they are (default) or trim the rows of removed ids?
12. **Invitations.** Sent automatically to the work email when an employee is created (default), or only when HR clicks Send?
13. **Employee code corrections.** System administrator only (default). Should HR managers be able to request one for approval?
14. **Requisition number sequence.** Default: untouched, so numbers keep counting from where they are. Do you want it reset to continue after the highest kept requisition?
15. **Employee bulk import.** The client Excel template can feed an employee import that creates the employee and the login together. Build it as part of II5 (default: later, after this work is verified)?

### 15.3 New questions that come from your answers

Item 16 is needed before runbook B0 is saved; the others can wait.

16. **The administrator's new employee code, and the unit he sits in.** Default code `SYSADMIN-001` and unit `CHAIRMAN`. If the CHAIRMAN tree has an IT or administration unit (runbook A6 shows the tree), give its code. B0 refuses if the unit is outside CHAIRMAN.
17. **Entra ID: is the work email the same address as the Microsoft sign-in name (the user principal name)?** If staff sign in to Microsoft with a different address than their mail address, tell me which one the OMS should hold. Nothing needs it now, but the first-time link in D21 matches on it.
18. **A second administrator.** Recommended: a second linked employee who holds the administrator role, so the system is never left without one (D22). Give me the employee code, not a password.
19. **Employees without a work email.** The B4 check lists each one as `WARN_KEPT_EMPLOYEE_WITHOUT_WORK_EMAIL`. HR enters the address; until then they have no login and appear under `EMPLOYEE_WITHOUT_WORK_EMAIL`. If any of them is demo, mark it DELETE in the worksheet.
20. **Who may change a work email, and with it the sign-in name.** Default: the system administrator only, through the verified action (D13). Alternative: a role you name, such as HR manager, holding the new permission `IDENTITY_SIGNIN_EMAIL_CHANGE`.
21. **Local passwords after single sign-on.** When Entra ID is introduced: disable the local password per person and keep one local break-glass administrator (default), or keep local passwords as a fallback? Not needed now.

---

## 16. What I could not verify

- **The data.** I have not seen a single row. Which units, employees and logins are demo is your decision, supported by suggestions that match names and codes only.
- **The code.** Every statement about what the application does is from the sitemap and the earlier specs; II0 confirms or corrects each one.
- **The SQL.** It is parsed and every table and column is checked against your catalog, and I have read each trigger and view for logic. It has not been run on SQL Server. The first execution is on a copy.
- **What the catalog does not list.** Indexes, triggers and temporal settings. Runbook A2 asks the database for them; if a unique index on username or email already exists, the matching line in D4c is skipped.
- **The administrator's employee record.** I assume Suyog Pazhayapurayil Sanjeevan's record exists, is active and has a work email. Runbook B0 refuses with a plain message (errors 50210 to 50217) if any of that is wrong.
- **Your Entra ID tenant.** I have not seen how staff sign in to Microsoft (principal name or mail address), whether the tenant is single or multiple, or which claims it issues. D21 is a design rule for later, not a build.
- **The approval engine's behaviour** when an approver disappears, and how the proxy separates internal and vendor accounts. Both are in II0 and shape II6 and Q38.
