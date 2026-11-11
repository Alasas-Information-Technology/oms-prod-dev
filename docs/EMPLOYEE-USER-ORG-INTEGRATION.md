# Employee, user and organization integration: one person, one record, one login (6 Nov 2026)

Scope: make an employee and a login account the same person in the database, not just by convention; make the organization the single owner of "where"; keep the three in step through hiring, transfers, leaving and returning; remove the demo data and keep the live DIEZ data and the administrator; and close the routes by which an account, a role or an organization unit could be created or changed outside these rules.

Inputs I used: your table catalog (133 tables, structure only), `SITEMAP.md` (111 pages and 96 handler patterns), and the earlier specs `EMPLOYEE-SELF-SERVICE-PORTAL.md`, `EMPLOYEE-BACKEND-BUILD.md`, `EMPLOYEE-HISTORY-AND-VERSIONING.md`, `APPROVAL-ENGINE-DESIGN.md`, `LEAVE-APPROVAL-ENGINE-INTEGRATION.md`. **I have not seen the code or the data.** Every statement about code is checked by prompt II0 before anything is built, and the SQL in the companion `IDENTITY-LINK-AND-CLEANUP-RUNBOOK.md` is parsed and name-checked against the catalog but has not been run.

**Updated after your eight answers of 6 Nov 2026.** The live root is **CHAIRMAN**. Every employee has a work email, and the **sign-in name is that work email** (D2, D13); that is also what a later Microsoft Entra ID single sign-on will match (D21). The administrator is no longer an exception: it is linked to the employee **Suyog Pazhayapurayil Sanjeevan**, whose code changes from `DEMO-EM9-002` to a system-administrator code (D5, D22, runbook B0). Logins that match no employee are removed, collateral rows are deleted, outsourced staff are internal accounts in the internal portal, and this is the development database. Section 15 shows what each answer changed and what is still open.

**Updated again after the II0 audit and your answers 9 to 21 (6 Nov 2026, evening).** All 21 questions are now answered (section 15.1). The audit is in section 15.2: it changes the plan in five places. (1) Every requisition and the only budget line sit outside the CHAIRMAN tree, so the worksheet is decided with activity counts per root (II1). (2) Not one login matches an employee by sign-in email or by the old reference, so links come from a decision file, not from a backfill. (3) The running database login is `db_owner`, and 49 guard triggers stand in the way of deleting demo employees. (4) Roles are granted to unit heads automatically (D23), invitations go out only when HR clicks Send (D16), and HR may change a sign-in email within limits (D13). (5) A second administrator is to be created (D22, open item 22). Open items now run from 22 to 29 (28 and 29 added 7 Nov: who the administrator is, and which administrator logins stay).

**Decision of 7 Nov 2026: start fresh.** After II1b you decided: units stay (CHAIRMAN, DAFZA, DCC, DIEZ and DSOA with their trees; only ZZ_E2E_ORG and ZZ_LV_ORG go); **all requisitions are deleted; every employee and every login is deleted except the administrator(s)**. Consequences: (1) the 42 employees that the worksheet suggested to keep are deleted as well, so people are loaded afresh later, and the 38 DAFZA logins (open item 29) go with the rest; (2) II1c now carries wildcard decisions and a requisition scope, and II2 gains a requisition root, protected administrators, a list of orphaned stored files and a budget check (R14, R15); (3) the link migration (II3) only has the administrator(s) to link, and bulk provisioning (II5 task 4) only the administrator(s); (4) the stored files of deleted employees and requisition documents stay on the file server until you purge them, and II2 lists them. The undo is the database copy plus `zz_cleanup.manifest`.

---

## 0. Summary and what you need to decide first

1. **One person is one employee record and one login.** Today the database does not know this. The only link is `auth.tbl_Users.employee_id`, a free-text column with no foreign key and no uniqueness, so two logins can claim one employee, a login can point at nothing, and a login can exist with no employee at all.
2. **The link becomes real.** A new column `auth.tbl_Users.linked_employee_id` with a foreign key and a one-to-one unique index. A rule in the database says a person-type account must have an employee, or a written exception (none is needed today: the administrator is a real person's login).
3. **The employee screen is the only door.** Creating an employee creates the login (its sign-in name is the work email, so the work email is required), grants the `EMPLOYEE` role and sets the organization copy in the same database transaction. No invitation goes out until HR clicks Send (D16). The separate "invite an internal user" screen, the alternate `users2` screens, the user import, `/register` and the demo persona switch are retired or locked (section 10).
4. **Access follows employment.** One definition, "effective active", is held in one database view and enforced four ways: a trigger that switches the login off the moment the employee stops being active, a guard that refuses to switch it on again, a check at sign-in, refresh and every request, and a daily job for the end-of-service date (a date passing fires no trigger).
5. **The organization has one owner.** An employee's unit is the `org_unit_id` of the current assignment. The unit on the login, and its primary unit assignment, are copies written only by one service, checked by a view, and repaired by a nightly job. The tree cannot loop, and a unit with active people cannot be switched off.
6. **Unit heads and approvers are people, not just logins.** A unit head must be the login of an active employee, one head per unit, and when that person leaves or moves the vacancy is surfaced instead of silently stranding approvals. A head also receives the role for the unit type automatically, and loses it with the position (D23).
7. **Demo data is removed by you, not by my guess.** I cannot see your data, so a worksheet suggests what looks like demo and you decide row by row. A metadata-driven script (prompt II2) deletes only what you marked, follows the live foreign keys, runs as a dry run first, saves every removed key, and is tested on a copy of the database. You keep: the live organization under the root CHAIRMAN, its employees and logins, and the administrator (Suyog's login).
8. **One health view tells the truth.** `auth.vw_Identity_Integrity` lists every place the three drift apart. The finish line is that it is empty.
9. **The sign-in name is the work email, and it is ready for Entra ID.** Username and sign-in email are the same address, the employee's work email in lower case, required for every employee and unique. The identity key for a later single sign-on is the provider's immutable object id, not the email, and no account is ever created by a sign-in (D21).
10. **The administrator is a real person.** The login you use is linked to Suyog Pazhayapurayil Sanjeevan's employee record, and the last active administrator cannot be removed by any route (D22). A second administrator is created (open item 22).
11. **Order of work:** freeze writers, make a database copy, read-only discovery (II0, done 6 Nov), the administrator becomes a real person (runbook B0), your decisions, clean-up on a rehearsal copy and then on the dev database, link migration with the sign-in names aligned to work emails, code, bulk provisioning of the kept employees, verification (II12). Prompts II0 to II12 are in section 13, acceptance Q1 to Q47 in section 14.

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
| L6 | Employment status exists on the employee header and again on the effective-dated `tbl_Employee_Core` row (application-managed history; the audit found no SQL temporal tables), next to `is_active`, `is_deleted`, `archived_on` and `end_of_service_date`, all nullable | No single answer to "may this person sign in?"; disabling on archive is only application code | D6, `employee.vw_Employee_Effective_Status` |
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
| D9 | After a transfer | Roles scoped to the old unit or its subtree are ended on the transfer date (fail closed). Roles with no scope unit are untouched. HR and the system administrator receive a "re-grant for the new unit" list. Decided 6 Nov: automatic, not "flag only" |
| D10 | Unit heads | Must be the login of an effective-active employee. At most one active HEAD per unit. When the head leaves or moves, the head position is ended and a vacancy notice is raised |
| D11 | Organization guards | The tree cannot contain a loop. A unit cannot be switched off while it has active people or active sub-units. A unit that is referenced is never hard-deleted by the application |
| D12 | Employee code | Immutable once a login exists. A genuine correction is a controlled administrator operation with a reason: it changes the code only and writes an audit row. The sign-in name is the work email (D2), so no login and no session is touched. The one-time change of the administrator's code (runbook B0) is a script that writes the same kind of audit row |
| D13 | Sign-in email and work email | **The work email is required** for every employee (the employee screen and any import refuse a person without one) and is unique among current work emails. At creation `Users.Username` and `Users.Email` are both set to it, in lower case. There is no placeholder address, and the personal email never feeds it. Changing the work email of a person who has a login is **one verified action**, never an edit of the contact screen alone (that would let anyone with HR rights redirect a password reset): the system administrator or HR (roles `SYSTEM_ADMIN` and `HR`, which hold the new permission `IDENTITY_SIGNIN_EMAIL_CHANGE`; decided 6 Nov) starts it, but never for their own address and never for a holder of an administrator role, which only a system administrator may change, so that HR cannot take over an administrator's account; a link goes to the new address and the old address is told; when the link is used the contact row, `Username` and `Email` change in one transaction and all sessions end. A kept employee who has no work email yet is listed for HR and gets no login until the address is added |
| D14 | Passwords | One store: `auth.tbl_Local_Credentials`. II0 confirms which one the login reads; hashes are moved and `Users.password_hash` is emptied, then the column is dropped (II11) |
| D15 | No hard deletes | The application never deletes a person. `DELETE` on a user becomes disable; an employee is archived, not deleted. Hard delete exists only in the reviewed clean-up script |
| D16 | Invitations | The login always exists. **An invitation is sent only when HR clicks Send** (decided 6 Nov). Saving an employee creates the login but no invitation and no token. The Send action creates the one-time link, mails it to the work email and records who sent it; a mail failure shows as INVITATION_FAILED with a retry. The existing employees receive theirs through a bulk, previewed, throttled Send. Once Entra ID single sign-on is live (D21) the first sign-in with the work account replaces the invitation |
| D17 | Leaving | Pending approval tasks of a user who becomes unavailable are re-assigned to the active delegate if there is one, otherwise flagged to HR with a visible "needs a new approver" status. Delegations involving the person end. The unit head position ends |
| D18 | Returning | Reinstating an employee does **not** switch the login back on; HR enables it explicitly (the guard allows it only if the employee is effective active again). A rehire is the same record if it is the same person, otherwise a new employee with a new code and a new login |
| D19 | Demo data | Decided in a worksheet by you, executed by a script, tested on a copy, run on the dev database only (you confirmed on 6 Nov that this is the development database). Nothing is deleted that you did not mark |
| D20 | Database logins | The running application's database login must not be able to alter tables or disable triggers (no `db_owner`). Migrations and the clean-up use a separate administrator login from environment variables. Otherwise the guard triggers protect nothing. **Audit 6 Nov:** today the running login is `db_owner` with ALTER on all 133 tables, and the configuration holds no separate migration login. Until II9 creates a restricted runtime login, the clean-up and the migrations run with the same credentials passed as `DB_ADMIN_*`, on the development database only (open item 27) |
| D21 | Ready for Entra ID single sign-on | Not built now; designed so that it can be added later without a data change. (1) The key to Entra ID is the provider's immutable **object id** (`Users.ad_object_id`, already in the table, unique when filled) together with the tenant id, never the email, because emails change. (2) The sign-in email equals the work email, so a first-time link can be offered when the verified email claim (the user principal name) equals the sign-in email of an active, employee-linked account that has no object id yet; the link is written once and audited. (3) **No account is created by a sign-in.** Accounts come only from employees (D1): a Microsoft user with no employee gets no access. (4) Group or role claims from Entra never grant OMS roles; roles stay explicit (D8). (5) Employment status still decides: an inactive employee cannot sign in even when Entra says yes (D6, V9). (6) Decided 6 Nov: local passwords stay as a fallback when single sign-on is switched on. A local password sidesteps the multi-factor and conditional-access rules of Entra ID, so a setting `LOCAL_LOGIN_MODE` (ALWAYS, ADMIN_ONLY or OFF; default ALWAYS) makes the choice reversible without a release. (7) A rename in Entra changes the principal name, not the object id; the verified action in D13 keeps the sign-in email in step. Confirmed 6 Nov: the work email is the Entra principal name (item 17) |
| D22 | Administrator and last-administrator protection | The administrator is an employee like any other (code `SYSADMIN-001`), so HR could in principle archive him. The last active login holding an administrator role cannot be disabled or lose the role, and its employee cannot be archived, set INACTIVE or given a past end-of-service date: the service answers 409 `LAST_ADMINISTRATOR_PROTECTED`. A direct database change can still bypass the service, so the health view has the check `NO_ACTIVE_ADMINISTRATOR` (added by II4). Decided 6 Nov: there is no second administrator today, so one is created: a second linked employee who holds the administrator role (open item 22 asks who). The role is granted by the first administrator on the role screen, never by SQL |
| D23 | Unit heads get a role | When a person is named head of a unit, they automatically receive the role that matches the unit type, scoped to that unit, through the normal role service and marked `granted_by = UNIT_HEAD`. When the head position ends (leaves, moves, is replaced) that grant ends in the same transaction. A role given by hand is never touched by this rule. The map from unit type to role is a small table an administrator can change. Proposal from the live roles: `DEPARTMENT` gives `HOD`, `SECTION` gives `SECTION_HEAD`; open item 23 asks about the other unit types. Decided 6 Nov |
| D24 | History of removed people | The clean-up also trims the rows of the history logs (Group B: approval events, file events, security events, logout history, API call logs and similar) that belong to removed ids, and never rows of kept people. Decided 6 Nov |
| D25 | Confirmed defaults | Employee code corrections: system administrator only (D12). Requisition numbers keep counting from where they are. The bulk employee import from the client Excel template is built later, after this work is verified. Confirmed 6 Nov |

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
- **Unit heads** get approvals through the engine's routing; they receive the role mapped to their unit type automatically, scoped to that unit, and lose it when the head position ends (D23).
- **Vendor staff** use the vendor portal with VENDOR roles and see nothing internal; the proxy's separation of internal and vendor accounts is tested (Q38).
- **The administrator** is Suyog Pazhayapurayil Sanjeevan's own login (employee code `SYSADMIN-001`), not an exception. Because it is a personal login: a strong credential held outside the repository, MFA when the platform has it, an alert whenever the administrator role is used, and a second administrator who is also a linked employee (D22, open item 22), so nobody is locked out and no one person is a single point of failure. When Entra ID single sign-on is introduced, local passwords stay as a fallback (decided 6 Nov); `LOCAL_LOGIN_MODE` can later narrow that to administrators only (D21).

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

Decided on 6 Nov 2026: the live root is **CHAIRMAN**; logins that match no employee are **removed**; rows that depend on a removed record are **deleted** (after you read the collateral list); this is the **development** database. **Widened on 7 Nov 2026 (start fresh):** all requisitions are deleted, and all employees and logins except the administrator(s); the units of CHAIRMAN, DAFZA, DCC, DIEZ and DSOA are kept, ZZ_E2E_ORG and ZZ_LV_ORG are deleted.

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

**Group B: history logs that mention people by id (9 tables), rows of removed ids are trimmed (decision of 6 Nov, D24).** `approval.tbl_Events`, `approval.tbl_Outbox`, `employee.tbl_Employee_File_Event`, `employee.tbl_Employee_File_Staging`, `auth.tbl_Security_Events`, `auth.tbl_Logout_History`, `audit.ApiCallLog_Auth`, `audit.ApiCallLog_Business`, `audit.ApiCallLog_Org`. They have no foreign keys, so leaving them breaks nothing; code that reads them must cope with an id that no longer exists. Your decision is to trim the rows of removed people, and only those (`--trim-history`); rows of kept people are never touched.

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
| R1 | It deletes only the roots that the worksheet marks `DELETE` (units, employees, logins, vendors, and all requisitions when `zz_cleanup.cls_scope` says `REQUISITION = DELETE`) and what depends on them. Nothing else |
| R2 | A unit marked DELETE takes its whole subtree with it; the worksheet check refuses a KEEP unit below a DELETE unit |
| R3 | Order comes from the live foreign keys in `sys.foreign_keys` at run time, children before parents, not from a list in the script |
| R4 | A dependent row behind a required (NOT NULL) link is deleted; behind an optional link the column is set to NULL (for example a reporting manager who is removed) |
| R5 | **Collateral report.** Any row belonging to something you keep that would still be removed because it depends on a removed record through a required link (for example a requisition of a kept unit created by a demo login) is listed per table. Your decision of 6 Nov is that these rows are deleted, but the run still stops until you read the list and pass `--allow-collateral` |
| R6 | Plain-GUID references (the three tables named under Group A, the approving unit on requisition approvals, and the soft references in section 1, L10) are handled by a table of column rules in the script, each unit-tested |
| R7 | Append-only guard triggers on history tables are disabled only inside the transaction, only for tables in Group A, and re-enabled and verified before commit. The script fails if any trigger is left disabled. **Audit 6 Nov:** there are 49 guards. Every employee child table has an update guard (after) and a delete block (instead of); the employee audit log, version and version-change tables block update and delete; the file event table blocks both. Deleting demo employees therefore needs those delete blocks off for exactly the tables the plan deletes from. The script prints that list before it applies and checks that all 49 are enabled again before commit  **Owner exception, 9 Nov 2026:** with explicit `--trim-history --allow-file-event-guard`, only `employee.TR_tbl_Employee_File_Event_PreventUpdateDelete` on Group B `employee.tbl_Employee_File_Event` may also be disabled inside the transaction for reviewed removed-subject rows, then re-enabled and verified before commit. Every other Group B guard remains blocked. |
| R8 | One transaction, `--apply` required (default is dry run), abort thresholds (`--max-delete-orgs`, `--max-delete-employees`, `--max-delete-users`) so a wrong worksheet cannot empty the database, and an abort if the keep list has no active administrator with a credential |
| R9 | Before deleting it saves the primary keys of every removed row in `zz_cleanup.manifest` (table, key, time), so what was removed can be found later |
| R10 | Idempotent: a second run removes nothing |
| R11 | It never touches Group C. Group B only with an explicit flag, and only rows of removed ids |
| R12 | After the run it executes `DBCC CHECKCONSTRAINTS ... WITH ALL_CONSTRAINTS`, the soft-reference queries (no kept row points at a removed id) and the health query A9 from the runbook, and prints all three |
| R13 | It cannot run unless the connection string names the dev database in an allow-list and a database copy taken today exists (Q5) |
| R14 | **Stored files.** Before it deletes rows of any table that holds a storage path (`employee.tbl_Employee_File`, `employee.tbl_Employee_Document`, `requisition.tbl_Requisition_Documents`, and any other table II0 found), it writes the storage keys to `docs/evidence/identity/private/orphaned-files.csv` (never committed). It does not delete files on the file server; the report gives the count |
| R15 | **Budget.** Budget lines are kept. For the kept lines it prints the balance, committed and used amounts before and after, changes none of them, and says whether any figure still includes a deleted requisition |

---

## 12. Cutover order

1. **Freeze writers:** stop the backend, Antigravity test runs and scheduled jobs.
2. **Copy the database** (runbook section 0). This is your undo. Name it with the date.
3. **II0:** read-only discovery. You read the audit.
4. **Two empty columns (runbook D1) and the administrator becomes a real person (runbook B0).** Dry run first, then save. If B0 says his unit is outside CHAIRMAN, move him on the employee screen (Assignment tab), then run B0 again. This comes before the worksheet because the old code contains "demo", so the worksheet would suggest deleting him.
5. **Worksheet** (runbook Part B, prompt II1). **You decide** and the safety check returns no blocking rows.
6. **Rehearse:** make a second copy (after step 4, so it matches reality), run the clean-up (II2) there, compare the results with what you expected.
7. **Run the clean-up on the dev database** after you approve the rehearsal.
8. **Link migration** (II3): backfill, sign-in names aligned to work emails (runbook D2d), fixes, constraints, triggers, views. Rehearse first on the second copy. After D2d is saved, update `E2E_ADMIN_USER` in your environment to the administrator's work email.
9. **Code** (II4 to II10), each on top of the migrated database.
10. **Load employees afresh** (decision of 7 Nov: the clean-up leaves no employee except the administrator(s)). Employees are created on the employee screen, or loaded in bulk from the client template if you ask for an import prompt; each gets its login at creation (II5). Then create the second administrator (open item 22): the first administrator grants the role on the role screen.
11. **Contract phase** (II11): drop the old columns, validate every constraint.
12. **Verification** (II12) and the integrity view empty.

---

## 13. Prompts (for Antigravity)

### 13.1 Order and dependencies

| Prompt | Needs | Notes |
| :--- | :--- | :--- |
| II0 | nothing | **Done 6 Nov; results in section 15.2.** Read-only audit (database and code). Covers the same ground as SS0 items 1, 3, 4, 6; run SS0 after it and reuse the answers |
| II1 | II0, and runbook D1 and B0 saved by you | Same-day database copy, then the worksheet. **You decide here**. Task 0 done 7 Nov; it stopped at Task 1 (no admin login in the agent's environment) |
| II1b | II1 task 0, and your own copy of the database, D1 and B0 | **Resume II1 from Task 1** when you make the copy yourself. Includes your steps. **You decide here**, same gate as II1 |
| II1c | II1b (done 7 Nov) | Makes deciding practical: a decision per root unit, and "accept the suggestions except these". Small change to the apply script. **You decide here** |
| II2 | II1 / II1b / II1c and your decisions | Clean-up script. Rehearsal copy first, dev database after my go |
| II3 | II2 | Link migration (runbook Part D) with data fixes and sign-in names aligned to work emails (D2d) |
| II4 | II3, and SS1 (the `EMPLOYEE` role and classes). If SS1 is not done, run it first | Identity module: provisioning, lifecycle, organization sync, integrity services |
| II5 | II4 | Employee creation calls provisioning; bulk provisioning of existing employees (after the 7 Nov decision that is only the administrator(s), but the dry run still proves the rule). Replaces SS5's provisioning tasks 1 to 3 |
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
7. **Destructive work.** Dry run is the default. `--apply` is required to change anything. Run only against a database named in `ALLOWED_DB_NAMES` (a new guard built in II2; the undo copy `DIEZ-BUILD-DB-before-identity-*` is never on that list). Before any destructive step, check that a database copy taken today exists and print its name and state. Rehearse on a copy before the dev database.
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

### II1: Database copy, extra look and the worksheet 🛑

```
CONTEXT
Read spec sections 11, 12 and 15.2, the runbook Parts A, B and C, and the II0 audit you wrote. My answers 1 to 21 in spec section 15.1 are decisions.

TASK 0 — Extra look, read-only (runbook A10a to A10c). Row-level output goes only to docs/evidence/identity/private/; the committed report gets counts and codes.
  a) every login that holds SYSTEM_ADMIN, SUPER_ADMIN or ADMIN: active or not, last sign-in, unit, and whether it is the account named by E2E_ADMIN_USER (compare inside the code, never print the value);
  b) what employee.tbl_Employee_Assignment.item_key means: the distinct keys with counts, and for the 51 employees with two current rows, which two keys they have; say whether one key is the main position and where the code decides that;
  c) for every root unit: units, current assignments, logins, logins active in the last 30 days, requisitions, approval instances, budget lines.
TASK 1 — Database copy. Create a copy of the dev database named DIEZ-BUILD-DB-before-identity-<YYYYMMDD> (runbook section 0: CREATE DATABASE ... AS COPY OF, executed in master with the admin login). If a copy dated today already exists, print its name and state and continue with it. Poll until state_desc is ONLINE, then compare row counts per table between the source and the copy (they must match, except for rows written in the seconds between). Print the copy name, state and the comparison summary. If the copy cannot be created (for example no DB_ADMIN_* in this environment), STOP and tell me; do not continue. I can then make the copy myself and resume with II1b.
TASK 2 — Worksheet. First check that B0 has been saved by me (runbook D2c returns one row: the administrator linked to the employee with the new code, a unit inside CHAIRMAN); if not, STOP. Create the zz_cleanup tables (runbook B1). Fill the suggestions (B2) with live root CHAIRMAN and administrator role codes SYSTEM_ADMIN, SUPER_ADMIN, ADMIN, plus any demo patterns the audit found in the data. The account named by E2E_ADMIN_USER must stay KEEP until I move the tests to the new administrator; if the worksheet would suggest deleting it, say so in the review pack. Do not set any decision.
TASK 3 — Review pack. Write docs/evidence/identity/private/worksheet-review.md with, for units, employees, logins and vendors: the suggested KEEP and DELETE lists with reasons, grouped so I can read them in minutes (units as a tree). Add the "needs a look" list: KEEP rows whose reason is not "inside the live organisation" or "no demo marker", administrators, logins with no employee, employees with no unit, the WARN rows from check B4, the 3 vendor logins that have no vendor, and the 5 duplicate active role grants. Add one section per root other than CHAIRMAN with its A10c counts. Say plainly that every requisition and the only budget line are outside the CHAIRMAN tree, and that DAFZA, which has no demo marker in its name, holds 81 requisitions and 38 logins (A10c, 7 Nov; the first pass read 39), so that I decide with the numbers in front of me. Put counts only in the committed report.
TASK 4 — A small script scripts/identity/apply-worksheet-decisions.ts that reads a file I give you (docs/evidence/identity/private/decisions.csv with columns entity, code, decision) and writes the decisions, rejecting anything that is not KEEP or DELETE, and then runs check B4 and prints the blocking rows. Dry run by default.
STOP. Do not decide anything yourself.
```
🛑 I decide, then run the apply script. Continue only when check B4 returns no blocking row.

### II1b: Resume II1 after the stop gate 🛑

Use this when II1 stopped at Task 1 because the agent's environment has no database admin login (this happened on 7 Nov 2026), or whenever you make the database copy yourself. It does not repeat Task 0: that is finished and its results are in `docs/IDENTITY-AUDIT.md` (A10). The agent never needs the admin password for this prompt: the copy is yours, and the rest runs on the runtime login.

**Your steps first** (your own SQL tool and terminal; none of this goes through the agent):

1. **Make the copy.** In `master` run the two statements below. Wait until `state_desc` is `ONLINE`, and keep the output of the second one: you paste it into the prompt. A copy made earlier is fine if nothing has been written to the database since.
   ```sql
   CREATE DATABASE [DIEZ-BUILD-DB-before-identity-20261107] AS COPY OF [DIEZ-BUILD-DB];
   SELECT name, state_desc FROM sys.databases WHERE name LIKE 'DIEZ-BUILD-DB-before-identity-%';
   ```
2. **Run runbook D1, then B0, then B0b if B0 linked the wrong person** (B0.1; B0.2 as a dry run; B0.2 with `@Commit = 1`; B0.1 again). In B0.2, `@AdminUsername` is the value of `E2E_ADMIN_USER`. Error 50214 means his unit is outside CHAIRMAN: move him on the employee screen (Assignment tab), then run B0 again. On 7 Nov the record behind `SYSADMIN-001` was Omar Farooq's and Suyog had none; you renamed it to Suyog on the employee screen, so run **B0c** instead of B0b (read-only), then **B0d** if the header and Core names differ (they did on 7 Nov), then B0c again. Replace the placeholder work email it shows with his real one before pasting this prompt.
3. **Check the environment** where the agent runs (a git-ignored env file or the shell): `DB_*`, `E2E_ADMIN_USER` and `E2E_ADMIN_PASSWORD` must be set. `DB_ADMIN_*` and `ALLOWED_DB_NAMES` are not needed here (the allow-list is a new guard built in II2, and your undo copy must never be on it). Never type a password into the chat or into a file that is committed.
4. **Paste the prompt below**, with your query output at the marked place. Do not leave the placeholder in: if you no longer have the rows, run the `SELECT` again and paste what it returns. Without them the copy shows as "unverified" in the report.

```
CONTEXT
II1 stopped at Task 1 because this environment has no database admin login. Task 0 is done (runbook A10 is in docs/IDENTITY-AUDIT.md); do not repeat it. I made the database copy myself and ran runbook D1 and B0. Read spec sections 11, 12 and 15.2 and the runbook Parts A, B and C again. My answers 1 to 21 in spec section 15.1 are decisions. The house rules in 13.2 apply, in particular 5, 6 and 8: say whether a variable is set, never its value.

MY QUERY OUTPUT FOR THE COPY (name, state_desc):
<paste the rows here>

PREFLIGHT — read-only. Stop at the first failure with one plain sentence saying what I must do. Print a table: check | result.
  a) Environment: which of DB_*, E2E_ADMIN_USER, E2E_ADMIN_PASSWORD are set (yes or no only). DB_ADMIN_* and ALLOWED_DB_NAMES are not needed here.
  b) D1: auth.tbl_Users has linked_employee_id and identity_exception_reason, both empty except for the one row B0 linked.
  c) B0: runbook D2c returns exactly one row: the administrator login linked to the employee with the new code (SYSADMIN-001 unless I say otherwise), his unit inside CHAIRMAN, an administrator role, no exception text. Print that employee's title, first, middle and last name from the header and from the current Core row, for me to read. Pass if the header and Core agree with each other, the first name is Suyog and the link is there; do not stop on the middle name or on how the name is split. If the header and Core differ, or the link is missing, STOP and tell me. If his work email is a placeholder (ends in .invalid or has the domain example.*), report WARN, not STOP, and print only the domain, never the whole address.

TASK 1 — Verify the copy from my pasted output only. Print its name and state. Do not connect to the copy: it is my undo, and nothing in this prompt needs it. Write "row counts not compared (copy made by Azure; state taken from my query)" and continue. Do not create, change or delete any database.

TASK 2 — Worksheet. Do II1 Task 2 as written, with one change: find the protected administrator by its link to the employee from B0. If E2E_ADMIN_USER is set, also compare it in code with that account and report only "same account", "different account" or "not set", never the value. Every account found this way, and the employee it is linked to, stays KEEP, even while that employee's work email is still a placeholder.

TASK 3 — Review pack. Do II1 Task 3 as written. The A10c numbers for DAFZA are 81 requisitions and 38 logins (the first pass read 39: say which logins explain the difference, if you can tell). Add a section "Employees with more than one current assignment" (row-level in the private file, counts in the committed report): how many of the 51 have both units inside CHAIRMAN, one inside and one outside, both outside. Show it under the proposed rule in spec 15.3 item 26 but do not write it as a decision: an employee is in the live organisation if any current assignment is under CHAIRMAN, and the login's unit is the current assignment with the latest effective_from.

TASK 4 — Do II1 Task 4 as written.

STOP. Do not decide anything yourself. End with the verify table: check | expected | actual | pass. Rows: the three preflight checks, the copy name and state, the zz_cleanup tables exist, no decision set, the apply script dry run runs, and no secret and no row-level evidence in anything committed (paste git status).
```
🛑 Same gate as II1: I decide, then run the apply script. Continue only when check B4 returns no blocking row.

### II1c: Decide by root and by group, accept the suggestions 🛑

II1b (7 Nov) filled the worksheet: units 91 KEEP and 68 DELETE, employees 42 and 97, logins 1 and 67, vendors none, with no decision set (one blocker per undecided row, 367). Deciding row by row in a file would be hundreds of lines for no reason, so this prompt changes the script in three ways: a decision on a **root unit** covers its whole tree, a **wildcard** decides a whole group of rows, and **accepting the suggestions** fills whatever is left.

**Your decisions (7 Nov), as they go into `decisions.csv`:**

```
entity,code,decision
ROOT,DAFZA,KEEP
ROOT,ZZ_E2E_ORG,DELETE
ROOT,ZZ_LV_ORG,DELETE
ROOT,DCC,KEEP
ROOT,DIEZ,KEEP
ROOT,DSOA,KEEP
EMPLOYEE,*,DELETE
LOGIN,*,DELETE
REQUISITION,*,DELETE
```

The units of CHAIRMAN, DAFZA, DCC, DIEZ and DSOA stay; ZZ_E2E_ORG and ZZ_LV_ORG go. Every employee and login is deleted except the protected administrator, and every requisition is deleted. If another administrator login should stay, add a row `LOGIN,<username>,KEEP`; the prompt lists the administrator-role logins so you can see which. Before pasting, open the administrator's record on the employee screen (Assignment tab) and end the assignment that is outside CHAIRMAN; check B4 flags it otherwise.

```
CONTEXT
II1b finished: the worksheet is filled and no decision is set. Read spec section 15.3 items 25, 26 and 29 and the II1b report. This prompt only changes scripts/identity/apply-worksheet-decisions.ts, the zz_cleanup worksheet (one new small table) and the tests. It does not delete anything.

TASK 1 — Entity ROOT. A row `ROOT,<root org code>,KEEP|DELETE` decides every unit in the tree of that root, and, unless a wildcard or an explicit row says otherwise, every employee whose current assignments are all inside it and every login whose unit is inside it. An employee with current assignments in more than one tree is not decided by ROOT: list him in the private pack under "needs an explicit row". ROOT may name CHAIRMAN or any other root; any other code is rejected.
TASK 2 — Wildcards. A row `<ENTITY>,*,KEEP|DELETE` for ENTITY in UNIT, EMPLOYEE, LOGIN, VENDOR decides every row of that entity that has no explicit row. Precedence: explicit row, then wildcard, then ROOT cascade, then (only with --accept-suggested) the suggestion. Protected rows are never changed by a wildcard or a cascade: the login named by E2E_ADMIN_USER (compare in code, never print the value; stop if the variable is not set), the employee linked to that login, and every row with an explicit KEEP. If a wildcard DELETE would remove a login that holds SYSTEM_ADMIN, SUPER_ADMIN or ADMIN and is not protected, print a WARN with the count and list those logins (username, last sign-in, whether it has an employee) in the private pack under "administrator logins that will be deleted".
TASK 3 — Scope. `REQUISITION,*,DELETE` means every requisition is to be deleted by II2, with everything that depends on it. Store it in a new table zz_cleanup.cls_scope (entity varchar(30) primary key, decision varchar(6) with a CHECK KEEP/DELETE, decided_at). No row means KEEP. Only the entity REQUISITION with the code * is accepted. The dry run prints the number of requisitions, a table of the dependent tables with row counts from the live foreign keys (counts only), and the references to requisitions that have no foreign key (approval instances, steps and tasks, notifications, budget transactions and allocations) with their counts.
TASK 4 — Option --accept-suggested: after the file rows, wildcards and the ROOT cascade, every row that still has no decision takes its suggestion; without the option nothing takes a suggestion. Guard: with --accept-suggested, exit 2 and write nothing unless decisions.csv has a ROOT row for every root other than CHAIRMAN. Rows naming something that is not in the worksheet, or a decision other than KEEP or DELETE, are rejected with their line numbers.
TASK 5 — Dry run is the default and --apply writes. Print per entity: decided by file, by wildcard, by ROOT, by suggestion, still unset; the requisition scope; then run check B4 (extend it only as needed) and print the blockers (counts in the committed report, row-level in docs/evidence/identity/private/ only).
TASK 6 — Tests with fixtures or a scratch schema, no real data: explicit beats wildcard; wildcard beats ROOT; ROOT beats the suggestion; protected rows survive a wildcard; the administrator WARN appears; a spanning employee is left undecided; the guard refuses a missing ROOT row; bad rows are rejected with line numbers; the scope table accepts only REQUISITION and *; a dry run writes nothing.
TASK 7 — Do not run --apply. Create docs/evidence/identity/private/decisions.csv with exactly the rows under "The decisions.csv content" at the end of this message if it does not exist (the private file is never committed), and run the dry run with --accept-suggested. If a root code in it is not in the worksheet, stop and show me the real root codes instead of guessing. Show the counts, the requisition scope table and the B4 blockers.
STOP. One commit.

The decisions.csv content:

entity,code,decision
ROOT,DAFZA,KEEP
ROOT,ZZ_E2E_ORG,DELETE
ROOT,ZZ_LV_ORG,DELETE
ROOT,DCC,KEEP
ROOT,DIEZ,KEEP
ROOT,DSOA,KEEP
EMPLOYEE,*,DELETE
LOGIN,*,DELETE
REQUISITION,*,DELETE
```
🛑 You read the dry run, including the list of administrator logins that would be deleted. `--apply` (which only writes decisions, not data) only when check B4 returns no blocking row; the real deletion is II2, after a rehearsal.

### II2: Clean-up script

```
CONTEXT
Read spec section 11 (groups A, B, C and rules R1 to R13), runbook Part C, the II0 audit and the worksheet. The decisions are mine and are final.

TASK 1 — scripts/identity/cleanup-demo-data.ts (TypeScript, the admin DB login from DB_ADMIN_*; plain SQL through the DataSource). Build everything from the live metadata:
  - guards first: ALLOWED_DB_NAMES, a copy dated today exists, check B4 returns no blocking row, the keep list has an active administrator with a credential, thresholds not exceeded;
  - the deletion plan from sys.foreign_keys (children before parents), plus a table of column rules for the plain-GUID references of Group A (approval.tbl_Instances.requester_user_id and org_unit_id, tbl_Tasks.assignee_user_id and assignee_org_unit_id and decided_by_user_id, tbl_Instance_Steps via instance, notification.tbl_Notifications.user_id, requisition.tbl_Requisition_Approvals approver unit, and any more found in II0 point 10), each with a unit test;
  - nullable links are set to NULL, required links delete the child (R4); the collateral report (R5) is printed before anything is applied and the run stops unless --allow-collateral is passed;
  - the requisition scope from zz_cleanup.cls_scope: when REQUISITION is DELETE, requisition.tbl_Requisitions is a root of the plan; everything below it follows the foreign keys, and the plain-GUID references to requisitions (approval instances, steps and tasks by subject, notifications, budget transactions and allocations) are found by column rules with unit tests;
  - protected rows (the login named by E2E_ADMIN_USER, the employee linked to it, every explicit KEEP) are never in the plan; abort if any row of theirs would be removed, and print the administrator-role logins that ARE in the plan, with last sign-in, in the private pack;
  - R14: write the storage keys of removed file rows to docs/evidence/identity/private/orphaned-files.csv, delete no file; R15: show the kept budget lines' balance, committed and used amounts before and after and change none of them;
  - the manifest table zz_cleanup.manifest (R9);
  - append-only triggers disabled only inside the transaction for Group A tables and re-enabled and verified before commit (R7); fail if any is left disabled;
  - default is a dry run printing table | action | rows; --apply changes data, in ONE transaction;
  - after: DBCC CHECKCONSTRAINTS WITH ALL_CONSTRAINTS, the soft-reference queries, runbook A9, and the list of what remains (counts and codes).
TASK 2 — Never touch Group C; Group B only with --trim-history (my decision of 6 Nov is to trim, so I will run it with that flag) and only rows of removed ids. Credentials: the audit found no separate migration login, so use DB_ADMIN_* (in development it may hold the same login as DB_*).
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
TASK 2 — Backfill script scripts/identity/link-existing-users.ts (dry run default): fills linked_employee_id only for clean one-to-one matches (D2); writes the ambiguous pairs, the references pointing at nothing and the INTERNAL logins still unlinked to docs/evidence/identity/private/link-report.csv; suggests links by the old reference or by sign-in email = work email (D2, D2b) and, because the audit found no login whose reference or sign-in email matches an employee today (0 and 0), also by exact first and last name (case-insensitive, unique), but never applies a suggestion without my confirmation file (decisions in link-decisions.csv: user, employee code, action LINK or EXCEPTION or REMOVE). Then the sign-in names: run runbook D2d as a dry run, report counts only (changed, already correct, blocked with the reason), apply after my go, and write the blocked list to docs/evidence/identity/private/work-email-report.csv for HR. When it has saved, remind me to update E2E_ADMIN_USER.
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
  g) HeadRoleService (D23): when a unit head is assigned, grant the role mapped to the unit type, scoped to the unit, through the existing role service, marked granted_by = UNIT_HEAD; end it in the same transaction when the head position ends. The map is a small table (auth.tbl_Unit_Type_Head_Role) seeded with DEPARTMENT to HOD and SECTION to SECTION_HEAD only; other unit types get no role until I decide (open item 23). Never touch a grant made by hand.
  h) Sign-in email change (D13): permission IDENTITY_SIGNIN_EMAIL_CHANGE held by SYSTEM_ADMIN and HR; refused (403 SIGNIN_EMAIL_CHANGE_NOT_ALLOWED) for the actor's own address and, unless the actor is a system administrator, for any holder of an administrator role.
  i) Role revoke and role end: the direct revoke path found in II0 (user-roles.service.ts) has no last-administrator count; add it, and add SYSTEM_ADMIN, SUPER_ADMIN and SUPERADMIN to one shared list used by every check.
  j) LOCAL_LOGIN_MODE setting (D21): ALWAYS (default), ADMIN_ONLY, OFF, read at sign-in; no behaviour change while it is ALWAYS.
TASK 2 — Errors with plain messages: EMPLOYEE_NOT_ACTIVE 409, USE_EMPLOYEE_CREATE 422, USERNAME_TAKEN 409, EMPLOYEE_CODE_LOCKED 409, HEAD_MUST_BE_ACTIVE_EMPLOYEE 422, UNIT_ALREADY_HAS_HEAD 409, REASON_REQUIRED 422, WORK_EMAIL_REQUIRED 422, WORK_EMAIL_TAKEN 409, WORK_EMAIL_CHANGE_VIA_IDENTITY 409, LAST_ADMINISTRATOR_PROTECTED 409, SIGNIN_EMAIL_CHANGE_NOT_ALLOWED 403.
TASK 3 — Tests on the real database: each service operation, each error (including every last-administrator refusal and the same actions succeeding when a second administrator exists), transaction behaviour (a failure after the login insert rolls back the employee), the status service versus the view matrix, audit rows with actor GUIDs and no secrets.
```
✅ `feat(identity): provisioning, lifecycle, projection, integrity services`

### II5: Provisioning at employee creation, and bulk for existing employees

```
CONTEXT
Read spec sections 2 (D1, D13, D16), 6, 10 and the II4 results.

TASK 1 — Employee creation (the existing create service, and the onboarding-completion path, and the bulk employee import if it exists) calls IdentityProvisioningService inside the same transaction. The work email is a required field and is checked for uniqueness before anything is written. A failure of the login rolls back the employee. No invitation is created or sent at creation (D16): the login exists with status NOT_ACTIVATED and the screen offers a Send invitation action. Send, single and bulk, creates the one-time link, mails it to the work email and records who sent it; a mail failure never rolls back anything and sets INVITATION_FAILED with a retry. No response, log or audit row contains a token or link.
TASK 2 — Duplicate-person warning at creation: same national ID or passport number as an existing employee returns a warning the HR user must confirm (not a block).
TASK 3 — Status per employee, derived and not stored twice: NOT_ACTIVATED, INVITED (expiry), ACTIVE (last sign-in), LOCKED, DISABLED (reason), INVITATION_FAILED, and for a kept employee that has no work email yet NO_LOGIN_NEEDS_WORK_EMAIL. Expose through the existing portal-access endpoints from the self-service spec (SS5 tasks 1 and 2 are replaced by this).
TASK 4 — Bulk provisioning for the kept employees: scripts/identity/provision-existing.ts and the API behind the Portal access bulk page. Dry run first: how many get a login, how many already have one, who is skipped and why (no work email: NEEDS_WORK_EMAIL, listed for HR; the same address on two employees: WORK_EMAIL_SHARED). Apply creates logins and the EMPLOYEE role; invitations are a separate, previewed, throttled step (up to 500 per batch, resumable, idempotent per employee, CSV result without secrets).
TASK 5 — Tests on the real database with real logins: create an employee, check that no invitation exists until Send is used, then sign in through the real invitation flow; forced failure paths; two employees with the same work email (the second is refused); an employee with no work email (refused at creation, skipped in bulk); the bulk dry run, apply and second apply; no secrets in the CSV or the logs (scan pasted).
```
✅ `feat(identity): provisioning on employee creation, bulk for existing`

### II6: Lifecycle and the daily jobs

```
CONTEXT
Read spec section 6 and the II4 services.

TASK 1 — Wire every row of section 6 to the services: transfer (copies, scoped roles ended, head position ended, review lists), manager change (new manager must be effective active), code correction (the code only), work email change (the verified action changes the work email and the sign-in name together), end-of-service, INACTIVE, archive, reinstate (login stays off), rehire, contract end, manual disable and enable, unit head assigned (D23: the role for the unit type is granted and ends with the head position), vendor deactivated. Each archive, INACTIVE, end-of-service, disable and role-removal path is refused for the last active administrator (D22).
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
TASK 5 — Single sign-on readiness (V21): report only. Write docs/SSO-READINESS.md: what the login code would need to change for Entra ID (callback, object id and tenant link, the `LOCAL_LOGIN_MODE` setting since local passwords stay as a fallback, and the multi-factor gap that a local password leaves), where `ad_object_id` is used today, and whether a second identity provider fits without a schema change. No single sign-on code is built here.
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
| Q45 | Single sign-on readiness: `ad_object_id` is unique when filled (direct SQL); the code that writes it today (the standard user create path, 8 live values) is listed with file and line and writes it only from a verified identity-provider value or from the first-link action; `docs/SSO-READINESS.md` exists and states the object id and tenant as the key, no account creation by sign-in, no roles from claims, one audited first link by verified work email, employment status still deciding, and the local-password and break-glass decision; the login can take a second identity provider without a schema change (II0 point 15) |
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
| 9 | After a transfer | End the roles scoped to the old unit automatically | D9 as written (fail closed); HR gets the re-grant list |
| 10 | Unit heads | Yes, grant a role automatically | New D23: role by unit type, ended with the head position; open item 23 |
| 11 | History logs of removed people | Trim the rows of removed ids | New D24; II2 runs with `--trim-history` |
| 12 | Invitations | Only when HR clicks Send | D16 changed; II5 task 1; the Send action in II10 |
| 13 | Employee code corrections | Default: system administrator only | D12, D25 |
| 14 | Requisition number sequence | Default: untouched | D25 |
| 15 | Employee bulk import | Default: later | D25 |
| 16 | The administrator's new code and unit | Default: code `SYSADMIN-001`; unit = where he sits now, which must be under `CHAIRMAN` | Runbook B0. The script changes only the employee header and the login row. It never edits the assignment (a database guard on `tbl_Employee_Assignment` refuses it, audit A2); if his unit is outside `CHAIRMAN` it stops with error 50214 and you move him on the employee screen first |
| 17 | Is the work email the Entra principal name? | Yes | D21 |
| 18 | Second administrator | There is none; create one | D22; open item 22 |
| 19 | Employees without a work email | Yes: no login until HR adds the address; demo ones are marked DELETE | D13, I16, check B4 |
| 20 | Who may change a work email | The system administrator and HR | D13, with limits |
| 21 | Local passwords after single sign-on | Keep them as a fallback | D21 (6) |

### 15.2 What the II0 audit found (6 Nov 2026)

The audit ran runbook A1 to A9 against the development database without changing anything. Counts below are from its report; names and emails stay in the private evidence folder.

**Organization.** CHAIRMAN is an active root with 91 units in its tree, and no unit in the database is unreachable (159 units in all). The database has six other roots: DAFZA, ZZ_E2E_ORG and ZZ_LV_ORG (active) and DCC, DIEZ and DSOA (inactive). The 151 current assignment rows split like this: 2 inside the CHAIRMAN tree, 129 under ZZ_E2E_ORG, 19 under ZZ_LV_ORG and 1 with no unit. All 110 requisitions and the only budget line are outside the CHAIRMAN tree: 81 requisitions, 38 logins (A10c, 7 Nov; the first pass read 39) and the budget line under DAFZA, 29 requisitions under ZZ_E2E_ORG. DAFZA has no demo marker in its name. I have not assumed anything about it: II1 gives each root its own section and you decide in the worksheet.

| Finding | Consequence | Handled in |
| :--- | :--- | :--- |
| No login matches an employee by sign-in email (0), and no old `employee_id` reference matches an employee code (0). 31 references point at nothing, 6 reference values are shared by more than one login | There is no existing link to preserve. Links come from a decision file, with suggestions by exact name | II3 task 2 |
| 60 effective-active employees have no current work email; 1 work email is shared; 65 person logins have a sign-in name that is not an email | The work email is the gate (D13). Re-measure after the clean-up, because many of these are demo | Check B4, D2d |
| 109 employees where the header and the Core copy disagree on status or dates (69 on names or joining date) | The header or the Core row must win. II3 decides with II0 point 4 (the code reads Core for the directory) and lists each fix | II3, I6 |
| 51 employees have two current assignment rows (the filtered unique index allows one per `item_key`) | II1 task 0b (7 Nov): assignment keys identify history items, and no code path marks one key as the main position. I need a rule for the 51 before the one-assignment rule (I6) | II1b task 3 reports the split; open item 26 |
| 128 employees have no login; 29 logins have no password at all; 13 passwords are stored in two places | Provisioning (II5), password consolidation (D14, II11) | II5, II11 |
| 21 unit heads are logins with no employee reference; 5 duplicate active role grants; 3 VENDOR logins with no vendor (and the vendor table is empty) | Fix or delete in the worksheet before the constraints (D3 of the runbook) | II1 review pack |
| The running database login is `db_owner` with ALTER on all 133 tables; no separate migration login exists in the configuration; there are 49 guard triggers | D20 and R7 as amended above | II2, II9, open item 27 |
| Roles: `EMPLOYEE` does not exist. The administrator role is `SYSTEM_ADMIN` (5 logins hold it). The last-administrator guard checks only that code, and a direct role revoke has no last-administrator count | `EMPLOYEE` is built by SS1; one shared list of administrator codes; the revoke path gets the check | II4 task 1 i, open item 22 |

**Statements in this spec that the code shows to be wrong or already changed**

| Statement | What the code shows | Change made |
| :--- | :--- | :--- |
| L6: the Core row is temporal | There are no SQL temporal tables; history is application-managed | L6 reworded |
| Q45: no code writes `ad_object_id` | The standard create path writes it, and 8 live values exist | Q45 reworded below |
| L14: `/api/demo/set-persona` is a live route | It already returns 410 and writes nothing | II8 task 2 is smaller |
| Every employee has a work email | 60 do not | D13 is a target, enforced from now on |
| The login checks employment | Refresh and the per-request check do not look at employment or lock; the JWT strategy validates the claim shape only | II6 task 4 (V9) |
| D2 and D16: the sign-in name is the work email, and invitations are a separate step | `createPortalUser` defaults the username to the local part of the work email (a caller may override it), and user creation returns the invitation token and its expiry with the new user | D2 enforced by CHECK; D16 changed to send only on HR's click |

**Not proven by the audit, to close before the matching prompt**

- The onboarding conversion and the employee import entry points (where they create users or employees). II3 and II5 must find them.
- Fresh backend and end-to-end test totals. Frontend today: 615 passed, 9 failed, 8 errors; backend historical snapshot: 25 failed. These are recorded as the baseline so that II12 reports them as existing failures and not as ours.
- Whether an invitation is delivered by email in development.
- Whether the employee assignment is guarded against org-unit changes in every operation.

### 15.3 Still open

None of these blocks II1.

22. **The second administrator (D22).** Give me the employee code or the full name of the person who becomes the second administrator. The audit shows 5 logins holding `SYSTEM_ADMIN`, all active (II1 task 0a, 7 Nov). The row-level list with last sign-in is in the private evidence folder, so you can tell which are real people and which are test accounts that the clean-up will remove.
23. **Roles for unit heads (D23).** Proposal: `DEPARTMENT` head gets `HOD`, `SECTION` head gets `SECTION_HEAD`. The live tree also has the unit types `CHAIR`, `EXEC_CHAIR` and `BU_SECTOR`. Which role, if any, should their heads get? Default: none, so they stay explicit.
24. **HR_SPECIALIST.** Should the role `HR_SPECIALIST` (1 login) also change sign-in emails? Default: no, only `HR` and `SYSTEM_ADMIN`.
25. **The roots other than CHAIRMAN.** Decided 7 Nov: `DAFZA`, `DCC`, `DIEZ` and `DSOA` are kept (units only: all people and all requisitions go, see the 7 Nov decision); `ZZ_E2E_ORG` and `ZZ_LV_ORG` are deleted (II1c).
26. **Employees with two current assignment rows (51).** Resolved 7 Nov by II1b: none is entirely inside CHAIRMAN, one spans inside and outside (the protected administrator), and 50 are entirely outside CHAIRMAN, so for the live organisation the one-assignment rule (I6) has nothing to settle. Dates tie for 48 of the 51, so "latest `effective_from`" cannot pick a unit for them; if you keep any root that holds them, HR picks the main unit for each. The administrator's outside assignment is ended on the employee screen (II1c, point 2).
27. **Database credentials.** The clean-up and migrations need `DB_ADMIN_*`. In development they may hold the same login as `DB_*`. When should the application get a restricted runtime login (D20)? Default: in II9, after the migrations.
28. **Who is the administrator?** Resolved 7 Nov: you renamed the existing record (`SYSADMIN-001`, formerly Omar Farooq) to Suyog Pazhayapurayil Sanjeevan on the employee screen, so B0b.2 to B0b.4 are not needed. B0c (7 Nov) showed Core says Suyog but the header still says Omar Farooq, so runbook B0d copies the four name fields from Core into the header. Still to do: run B0d, then B0c again, and replace his placeholder work email (`demo.em9.002@example.invalid`) with his real one before II1b, because from D2d it becomes the sign-in name of `admin`.
29. **The 38 DAFZA logins.** Resolved 7 Nov: all employees and logins except the administrator(s) are deleted, so they go with the rest, together with the 81 requisitions. Still open: **which administrator logins stay.** The audit shows five active `SYSTEM_ADMIN` logins; only `admin` (the E2E account, linked to SYSADMIN-001) is protected by default, and II1c lists the other administrator-role logins with their last sign-in before anything is applied. Name any other one you want kept (an explicit `LOGIN,<username>,KEEP` row); it then needs an employee record too, or it fails the one-person-one-login rule later.

---

## 16. What I could not verify

- **The data.** I have not seen a single row. Which units, employees and logins are demo is your decision, supported by suggestions that match names and codes only.
- **The code.** Every statement about what the application does is from the sitemap and the earlier specs; II0 confirms or corrects each one.
- **The SQL.** It is parsed and every table and column is checked against your catalog, and I have read each trigger and view for logic. It has not been run on SQL Server. The first execution is on a copy.
- **What the catalog does not list.** Indexes, triggers and temporal settings. Runbook A2 asks the database for them; if a unique index on username or email already exists, the matching line in D4c is skipped.
- **The administrator's employee record.** I assumed Suyog Pazhayapurayil Sanjeevan's record existed. **It did not** (found 7 Nov after B0: the record coded `DEMO-EM9-002` was Omar Farooq). You renamed that record to Suyog on the employee screen. Runbook B0c checks the result (header and Core names, work email, unit); B0b is kept only as the way back.
- **Your Entra ID tenant.** I have not seen how staff sign in to Microsoft (principal name or mail address), whether the tenant is single or multiple, or which claims it issues. D21 is a design rule for later, not a build.
- **The approval engine's behaviour** when an approver disappears, and how the proxy separates internal and vendor accounts. Both are in II0 and shape II6 and Q38.
