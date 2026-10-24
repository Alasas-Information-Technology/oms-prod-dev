# Complete UI/UX & Design Specification: Employee Creation Page (`/app/employees/new`)

> **Target Route:** `http://localhost:3000/app/employees/new`  
> **Source Component:** [`EmployeeForm.tsx`](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/components/oms/employees/EmployeeForm.tsx)  
> **Section & Field Schemas:** [`employee-sections.ts`](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/components/oms/employees/employee-sections.ts)  
> **Data Stores & Session Storage:** [`employee-store.ts`](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/components/oms/employees/employee-store.ts) & [`employee-hrms.ts`](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/components/oms/employees/employee-hrms.ts)  
> **Document Purpose:** Complete architectural, functional, design token, field-level, and UX specification for modifying, refactoring, or redesigning the new employee onboarding interface.

---

## Table of Contents
1. [Executive Summary & Page Architecture](#1-executive-summary--page-architecture)
2. [Global Layout & Shell Anatomy](#2-global-layout--shell-anatomy)
3. [Design Tokens, Typography & Color Palette](#3-design-tokens-typography--color-palette)
4. [Tab Archetypes & State Management](#4-tab-archetypes--state-management)
5. [Exhaustive Tab-by-Tab Specification (All 18 Tabs)](#5-exhaustive-tab-by-tab-specification-all-18-tabs)
   - [Tab 1: Overview (`overview`)](#tab-1-overview-overview)
   - [Tab 2: Personal Details (`personal`)](#tab-2-personal-details-personal)
   - [Tab 3: Contact Details (`contact`)](#tab-3-contact-details-contact)
   - [Tab 4: Assign (`assign`)](#tab-4-assign-assign)
   - [Tab 5: Family Members (`family`)](#tab-5-family-members-family)
   - [Tab 6: Documents (`documents`)](#tab-6-documents-documents)
   - [Tab 7: Compensation & Benefits (`benefits`)](#tab-7-compensation--benefits-benefits)
   - [Tab 8: Qualifications & Education (`qualification`)](#tab-8-qualifications--education-qualification)
   - [Tab 9: Work Experience (`experience`)](#tab-9-work-experience-experience)
   - [Tab 10: Skills & Competencies (`skills`)](#tab-10-skills--competencies-skills)
   - [Tab 11: Approval Delegation (`approval`)](#tab-11-approval-delegation-approval)
   - [Tab 12: Additional Info (`additional`)](#tab-12-additional-info-additional)
   - [Tab 13: Awards & Recognition (`awards`)](#tab-13-awards--recognition-awards)
   - [Tab 14: Disciplinary Records (`disciplinary`)](#tab-14-disciplinary-records-disciplinary)
   - [Tab 15: Family Residency Sponsorship (`sponsorship`)](#tab-15-family-residency-sponsorship-sponsorship)
   - [Tab 16: Languages Known (`languages`)](#tab-16-languages-known-languages)
   - [Tab 17: Tenancy Contract (`tenancy`)](#tab-17-tenancy-contract-tenancy)
   - [Tab 18: Religious Leave (`religiousLeave`)](#tab-18-religious-leave-religiousleave)
6. [Form Validation, Completion Logic & Save Workflow](#6-form-validation-completion-logic--save-workflow)
7. [UX Strengths, Critical Flaws & Friction Points](#7-ux-strengths-critical-flaws--friction-points)
8. [Actionable Modernization & Redesign Blueprint](#8-actionable-modernization--redesign-blueprint)

---

## 1. Executive Summary & Page Architecture

The Employee Creation page at `/app/employees/new` is a comprehensive human resources management onboarding suite designed to collect full employee profiles in corporate and government enterprise setups (specifically geared towards UAE / GCC compliance including Emirates ID, family sponsorship, labor cards, air ticket sectors, and tenancy contracts).

### Operational Modes
The page is driven by a single polymorphic component ([`EmployeeForm.tsx`](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/components/oms/employees/EmployeeForm.tsx)) operating in three modes:
1. **`create`** (`/app/employees/new`): Generates a new UUID client-side, initializes blank fields and default boolean flags, and allows progressive saving.
2. **`edit`** (`/app/employees/[id]/edit`): Prefills core master record attributes and loads session HRMS extras and uploaded documents for that ID.
3. **`view`** (`/app/employees/[id]`): Renders read-only controls (`disabled` state) without action buttons for editing rows.

```mermaid
graph TD
    A["Route: /app/employees/new"] --> B["EmployeeForm (mode='create')"]
    B --> C["Core Identity Store (employee-store.ts)"]
    B --> D["HRMS Extensions Store (employee-hrms.ts)"]
    B --> E["Session Document Vault (employee-hrms.ts)"]
    B --> F["18 Configured Tabs (employee-sections.ts)"]
```

---

## 2. Global Layout & Shell Anatomy

The layout occupies a centered fluid container capped at `max-w-[1540px]` with clear structural layers:

```
+-----------------------------------------------------------------------------------------+
| Top Bar / PageBarBreadcrumbs: "Employees > New Employee"                                |
+-----------------------------------------------------------------------------------------+
| Navigation Back Link (<- Back)                                                          |
+-----------------------------------------------------------------------------------------+
| [Card Wrapper: rounded-2xl border border-slate-200 bg-white shadow-...]                 |
|  +-----------------------------------------------------------------------------------+  |
|  | Decorative Gradient Header Banner (h-20 bg-gradient-to-r)                         |  |
|  +-----------------------------------------------------------------------------------+  |
|  | Profile Header:                                                                   |  |
|  | [Avatar Icon]  Title: "Create Employee"              Badge: "X of 18 sections     |  |
|  |                Subtitle: "Complete the sections..."         complete"             |  |
|  +-----------------------------------------------------------------------------------+  |
|  | Tab Navigation Strip (Grid of 18 buttons: 2-col -> 3-col -> 6-col -> 9-col):     |  |
|  | [ Overview (v) ] [ Personal ] [ Contact ] [ Assign (v) ] ... [ Religious Leave ]  |  |
|  +-----------------------------------------------------------------------------------+  |
|  | Tab Body Workspace:                                                               |  |
|  |  - Active Section Title & Subtitle                                                |  |
|  |  - Validation Error Banner (if triggered)                                         |  |
|  |  - Dynamic Form Grid / Sub-table Register / Document Vault                        |  |
|  +-----------------------------------------------------------------------------------+  |
|  | Sticky Footer Bar:                                                                |  |
|  |  "Prototype only..."       [ Previous ]   [ Next Section -> ]   [ Create Employee ]  |
+--+-----------------------------------------------------------------------------------+--+
```

### Component Breakdown
1. **Breadcrumb Bar (`PageBarBreadcrumbs`)**: Top-level portal bar with links back to the directory root `/app/employees`.
2. **Sub-header Back Action**: Explicit secondary link with Lucide `ArrowLeft` icon.
3. **Card Banner & Identity Header**:
   - Background gradient: `from-[#cedfff] via-[#e8efff] to-[#f5f8ff]`.
   - Avatar placeholder: 64x64px rounded-2xl square with 4px white border floating over banner (`UserRound` icon in navy `#334a88`).
   - Dynamic Completion Pill: `bg-blue-50 text-blue-700` displaying completed sections count (e.g., `2 of 18 sections complete`).
4. **Adaptive Tabstrip**: An 18-tab grid navigation bar utilizing Tailwind grid breakpoints (`grid-cols-2 md:grid-cols-3 xl:grid-cols-6 2xl:grid-cols-9`). Each button contains:
   - Tab title.
   - Green checkmark pill badge (`CheckCircle2`) when the section is verified as complete.
   - Active highlight ring: `border-blue-400 bg-blue-50 text-blue-800 ring-2 ring-blue-200`.
   - Completed highlight: `border-emerald-300 bg-emerald-50 text-emerald-800`.
5. **Main Tab Workspace**: The isolated viewport where the active tab's controls or sub-table render.
6. **Action Footer Bar**:
   - Disclaimer notice with `FileText` icon.
   - Stepper navigation: `Previous` (disabled on Tab 0) and `Next Section` buttons.
   - Primary Save action: Dark navy button (`#252d55`) with `Save` icon.

---

## 3. Design Tokens, Typography & Color Palette

The page adheres to the **Rasikh OMS** enterprise theme:

| Role | Hex / Class | Description / Usage |
| :--- | :--- | :--- |
| **Primary Navy** | `#252d55` | Section headers, primary submit buttons, main headings |
| **Brand Accent Blue** | `#344e96` / `#38518b` | Links, active tab text, section group indicators |
| **Light Blue Tint** | `#f6f9ff` / `#edf3ff` | Sub-form card backgrounds, section header gradients |
| **Table Header Blue** | `#eaf0fc` | Register/sub-table column headers |
| **Border Slate** | `border-slate-200` | Input borders, container cards, table borders |
| **Focus Rings** | `focus:border-blue-400 focus:ring-blue-100` | Input focus outline |
| **Success State** | `bg-emerald-50 text-emerald-800 border-emerald-300` | Completed section indicators, checkmarks |
| **Danger State** | `bg-rose-50 text-rose-700 border-rose-200` | Form validation error alerts, delete buttons |
| **Warning / Demo** | `bg-amber-50 text-amber-800 border-amber-200` | Security/demo notices (e.g. documents & approvals) |

### Control Specifications
- **Single-Line Inputs & Dropdowns**: Height `h-10` (40px), rounded corners `rounded-xl`, padding `px-3 text-sm`, font color `#252d55`.
- **Textarea Inputs**: Minimum height `min-h-24` (96px), padding `px-3 py-2 text-sm`.
- **Labels**: `text-xs font-semibold text-slate-600 mb-1.5`, with required asterisks rendered in `text-rose-500`.
- **Grid Layout**: Standard 2-column layout (`md:grid-cols-2`) with optional `md:col-span-2` for full-width fields and textareas.

---

## 4. Tab Archetypes & State Management

The 18 tabs are structured into **four distinct interaction patterns**:

```mermaid
pie title Tab Archetype Distribution
    "Single Record Forms (5)" : 5
    "Grouped Composite Form (1)" : 1
    "Contact Details (1)" : 1
    "Repeating Sub-Tables (10)" : 10
    "Document Repository (1)" : 1
```

1. **Single Record Direct Forms** (`overview`, `personal`, `additional`, `tenancy`, `religiousLeave`):
   - Direct two-way binding with either core `employee` state or `extras.fields`.
   - Shows a bottom toggle `"Mark This Optional Section Complete"` for tabs that do not have mandatory fields.
2. **Composite Grouped Form** (`assign`):
   - Renders 4 structured cards with numbering (`01`, `02`, `03`, `04`).
   - Dynamic conditional input rendering (e.g. Outsourcing Vendor, Probation Months, Overtime Rules).
3. **Paired Master-Detail Contact** (`contact`):
   - Two side-by-side cards: *Present Address* and *Permanent Address*.
   - Includes a `"Same as present"` sync checkbox that dynamically copies all present address inputs to permanent fields.
   - Emergency contacts list sub-form at the bottom.
4. **Repeating Sub-Table Registers** (`family`, `benefits`, `qualification`, `experience`, `skills`, `approval`, `awards`, `disciplinary`, `sponsorship`, `languages`):
   - Top light-blue panel (`#f6f9ff`) with draft form and "+ Add [Item]" action.
   - Optional file upload (photos for family; certificates/letters for education and experience).
   - Bottom responsive data table with column headers, "View/Hide" expanded detail toggle, and "Remove" action.
5. **Session Document Vault** (`documents`):
   - Full document management form with 16 categorized document types.
   - Dropdown linking document to employee or family dependents.
   - Client-side validation: PDF, JPG, PNG under 10 MB.
   - Status filtering dropdown (`All statuses`, `Active`, `Idle`).

---

## 5. Exhaustive Tab-by-Tab Specification (All 18 Tabs)

---

### Tab 1: Overview (`overview`)
* **Archetype:** Single Record Direct Form  
* **State Target:** Core `EmployeeRecord` + `extras.fields`  
* **Completion Requirement:** Mandatory fields must be populated (`employeeId`, `offerLetter`, `firstName`, `lastName`, `dateOfJoin`, `employmentType`, `status`, `companyName`).

#### Field Details
| Field Key | Label | Control Type | Required? | Options / Default | UX & Business Purpose |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `employeeId` | EMP Number | Text Input | **Yes** | Blank | Unique identifier (e.g. `EMP-2026-004`). |
| `offerLetter` | Offer Letter Reference | Text Input | **Yes** | Blank | HR requisition or offer document identifier. |
| `machineCode` | Attendance / Machine Code | Text Input | No | Blank | Biometric / turnstile timeclock badge number. |
| `salutation` | Title | Dropdown | No | `Mr`, `Mrs`, `Ms`, `Dr` | Honorific prefix. |
| `firstName` | First Name | Text Input | **Yes** | Blank | Employee's given name. |
| `middleName` | Middle Name | Text Input | No | Blank | Optional middle name or patronymic. |
| `lastName` | Last Name | Text Input | **Yes** | Blank | Family or surname. Combined with first name for `fullName`. |
| `dateOfJoin` | Joining Date | Date Picker | **Yes** | Blank | Official day one at the organization. |
| `endOfService` | End of Service | Date Picker | No | Blank | Contract expiry or termination date. |
| `employmentType` | Employee Type | Dropdown | **Yes** | `PERMANENT`, `FIXED_TERM`, `TEMPORARY`, `PART_TIME`, `INTERN` | Statutory labor contract classification. |
| `status` | Employee Status | Dropdown | **Yes** | `ACTIVE`, `ON_LEAVE`, `INACTIVE` | Current employment status (defaults to `ACTIVE`). |
| `organizationType` | Organization Type | Dropdown | No | `Government`, `Private`, `Free Zone`, `Other` | Corporate entity classification under UAE law. |
| `companyName` | Organization / Legal Employer | Text Input | **Yes** | Blank | Legal payroll entity issuing the contract. |
| `organizationCountry`| Organization Country | Text Input | No | Blank | Entity base territory. |
| `isInternational`| Is International | Dropdown | No | `Yes`, `No` | Expatriate / overseas transfer flag. |

---

### Tab 2: Personal Details (`personal`)
* **Archetype:** Single Record Direct Form  
* **State Target:** `extras.fields` (with `dateOfBirth` tied to core `EmployeeRecord`)  
* **Completion Requirement:** Mandatory fields (`nationality`, `gender`, `dateOfBirth`). Must satisfy date logic: `dateOfBirth <= today()` and `dateOfBirth < dateOfJoin`.

#### Field Details
| Field Key | Label | Control Type | Required? | Options / Default | UX & Business Purpose |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `nationality` | Nationality | Text Input | **Yes** | Blank | Citizen nationality for labor quota & visa. |
| `gender` | Gender | Dropdown | **Yes** | `Male`, `Female`, `Other`, `Prefer not to say` | Demographic gender identification. |
| `religion` | Religion (optional) | Text Input | No | Blank | Used for religious leave entitlement & holiday calendars. |
| `motherTongue` | Mother Tongue | Text Input | No | Blank | Primary native spoken language. |
| `dateOfBirth` | Birth Date | Date Picker | **Yes** | Blank | Employee birth date. Triggers live age calculation banner. |
| `placeOfBirth` | Place of Birth | Text Input | No | Blank | City or town of birth. |
| `countryOfBirth` | Country of Birth | Text Input | No | Blank | Country of birth. |
| `maritalStatus` | Marital Status | Dropdown | No | `Single`, `Married`, `Divorced`, `Widowed`, `Other` | Marital status for health insurance and family allowance. |
| `anniversaryDate`| Anniversary Date | Date Picker | No | Blank | Wedding anniversary date for leave/gifting. |
| `height` | Height (cm) | Text Input | No | Blank | Occupational health & uniform sizing. |
| `weight` | Weight (kg) | Text Input | No | Blank | Occupational health & uniform sizing. |
| `bloodGroup` | Blood Group | Dropdown | No | `A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-` | Emergency medical care record. |

* **Live Feature Banner:** Displays `"Calculated age: XX years"` computed dynamically from `dateOfBirth`.

---

### Tab 3: Contact Details (`contact`)
* **Archetype:** Paired Master-Detail Contact with Sub-table  
* **State Target:** `extras.fields` (`present_*`, `permanent_*`) & `extras.lists.emergency`  
* **Completion Requirement:** All required `present_*` address fields AND at least 1 emergency contact in the list.

#### Present & Permanent Address Sub-sections
Both Address blocks support identical fields:

| Field Key | Label | Control Type | Required in Present? | Description |
| :--- | :--- | :--- | :---: | :--- |
| `flat` | Flat / Villa Number | Text Input | **Yes** | Residential unit number. |
| `building` | Building / Street | Text Input | **Yes** | Property or street name. |
| `postal` | PO Box / PIN / Zip Code | Text Input | **Yes** | Postal routing code. |
| `country` | Country | Text Input | **Yes** | Residential country. |
| `city` | City | Text Input | **Yes** | City / Emirate. |
| `email` | Email | Email Input | No | Personal contact email. |
| `residencePhone` | Residence Phone | Text Input | No | Landline telephone number. |
| `mobile` | Mobile | Tel Input | **Yes** | Primary reachable mobile number. |
| `address` | Full Address | Textarea | No | Multiline physical address text. |
| `website` | Website | Text Input | No | Personal portfolio or personal site. |
| `social` | Social / Professional Link | Text Input | No | LinkedIn or professional profile link. |

* **Mirror Feature:** Checking `"Same as present"` sets `sameAsPresent: "Yes"`, hides the editable permanent fields, renders a blue confirmation card, and synchronizes keystrokes in real-time.

#### Emergency Contacts List Sub-section
Top draft form + bottom card list:
| Field Key | Label | Control Type | Required? | Options / Default |
| :--- | :--- | :--- | :---: | :--- |
| `name` | Contact Name | Text Input | **Yes** | Blank |
| `relation` | Relationship | Dropdown | **Yes** | `Father`, `Mother`, `Spouse`, `Son`, `Daughter`, `Brother`, `Sister`, `Guardian`, `Other` |
| `phone` | Telephone | Tel Input | No | Landline number |
| `mobile` | Mobile | Tel Input | **Yes** | Reachable mobile phone |

---

### Tab 4: Assign (`assign`)
* **Archetype:** Grouped Composite Form (4 Visual Cards)  
* **State Target:** Core `EmployeeRecord` + `extras.fields`  
* **Completion Requirement:** All static required fields across 4 groups plus any dynamically unlocked conditional fields.

#### Group 01: Organization & Designation
*Hierarchy, job title, grade, and reporting lines:*
| Field Key | Label | Control Type | Required? | Options / Notes |
| :--- | :--- | :--- | :---: | :--- |
| `companyName` | Legal Employer / Organization | Text Input | **Yes** | Corporate entity. |
| `businessUnit` | Business Unit | Text Input | **Yes** | BU or operational division. |
| `department` | Main Department | Text Input | **Yes** | Department division. |
| `section` | Sub Department / Section | Text Input | **Yes** | Specific team or sub-unit. |
| `assignmentCategory` | Employee Category | Text Input | **Yes** | Labor category / staff class. |
| `position` | Designation / Job Title | Text Input | **Yes** | Official role title. |
| `gradeNumber` | Grade Code | Text Input | Conditional | Required if permanent and not outsourced. |
| `gradeName` | Grade Name | Text Input | Conditional | Required if permanent and not outsourced. |
| `reportingManager` | Reporting Manager | Text Input | **Yes** | Direct supervisor. |
| `assignmentApprovalRole` | Legacy Approval Role | Dropdown | **Yes** | `HR`, `MD`, `HOD`, `FIN`, `GM`, `NONE` (reference only). |
| `plantAdmin` | Plant Admin | Text Input | No | Facility administrator. |
| `plantManager` | Plant Manager | Text Input | No | Site / plant head. |
| `branchHead` | Branch Head | Text Input | No | Regional branch director. |

#### Group 02: Work Location & Office
*Physical location, office facilities, and official communication channels:*
| Field Key | Label | Control Type | Required? | Options / Notes |
| :--- | :--- | :--- | :---: | :--- |
| `location` | Work Location | Text Input | **Yes** | Base facility or HQ. |
| `siteCode` | Site / Plant Code | Text Input | No | Warehouse or facility code. |
| `costCenter` | Cost Center | Text Input | No | Financial charge code. |
| `officeExtension`| Office Extension | Text Input | No | Desk telephone extension. |
| `roomNumber` | Room Number | Text Input | No | Office / cabin number. |
| `email` | Official Work Email | Email Input | **Yes** | Corporate email address. |
| `workArrangement`| Work Arrangement | Dropdown | **Yes** | `ONSITE`, `HYBRID`, `REMOTE`. |
| `vehicleNumber` | Vehicle Number | Text Input | No | Company or authorized vehicle registration. |

#### Group 03: Shift, Attendance & Entitlements
*Shift assignment, overtime rules, and third-party vendor parameters:*
| Field Key | Label | Control Type | Required? | Conditional Behavior |
| :--- | :--- | :--- | :---: | :--- |
| `shift` | Assigned Shift | Text Input | **Yes** | Standard roster code (e.g. `Morning 8-5`). |
| `otEligible` | Overtime Eligible | Dropdown | **Yes** | `Yes`, `No`. If `Yes`, reveals `overtimeRate`. |
| `fullTimeAvailability`| Full-Time Availability | Dropdown | **Yes** | `Yes`, `No`. |
| `attendanceRequired` | Attendance Tracking Required | Dropdown | **Yes** | `Yes`, `No`. |
| `outsourced` | Outsourced Employee | Dropdown | **Yes** | `Yes`, `No`. If `Yes`, reveals **required** `outsourceVendor`. |
| `accommodationProvided`| Company Accommodation | Dropdown | No | `Yes`, `No`. If `Yes`, reveals `accommodationDetails`. |
| `systemAccessEnabled` | Portal Access Requested | Dropdown | No | `Yes`, `No`. |

#### Dynamic Conditional Fields in Group 03:
- `outsourceVendor` (Text Input, **Required when outsourced="Yes"**): Name of staffing agency / supplier.
- `overtimeRate` (Text Input, Optional): Overtime calculation formula or multiplier reference.
- `accommodationDetails` (Text Input, Optional): Building / camp allocation info.

#### Group 04: Offer, Contract & Probation
*Key milestone dates and probationary terms:*
| Field Key | Label | Control Type | Required? | Conditional Behavior |
| :--- | :--- | :--- | :---: | :--- |
| `dateOfJoin` | Joining Date | Date Picker | **Yes** | Synchronized with Overview joining date. |
| `offerDate` | Offer Date | Date Picker | No | Must be `<= dateOfJoin`. |
| `confirmationDate` | Confirmation Date | Date Picker | No | Must be `>= dateOfJoin`. |
| `contractEndDate` | Contract End Date | Date Picker | Conditional | Required if employmentType is `FIXED_TERM` or `TEMPORARY`. |
| `probationApplicable` | On Probation | Dropdown | No | `Yes`, `No`. If `Yes`, reveals probation duration fields. |

#### Dynamic Conditional Fields in Group 04:
- `probationMonths` (Number Input, **Required when probationApplicable="Yes"**): Duration in months (must be `> 0`).
- `probationEndDate` (Date Picker, Optional): Target evaluation date (must be `>= dateOfJoin`).

---

### Tab 5: Family Members (`family`)
* **Archetype:** Repeating Register with Sub-table & Photo Attachment  
* **State Target:** `extras.lists.family`  
* **Completion Requirement:** At least 1 registered family member (`lists.family.length > 0`).

#### Form Fields
| Field Key | Label | Control Type | Required? | Options / Default |
| :--- | :--- | :--- | :---: | :--- |
| `title` | Title | Dropdown | No | `Mr`, `Mrs`, `Ms`, `Dr` |
| `name` | Name | Text Input | **Yes** | Blank |
| `relation` | Relation | Dropdown | **Yes** | `Father`, `Mother`, `Spouse`, `Son`, `Daughter`, `Brother`, `Sister`, `Guardian`, `Other` |
| `gender` | Gender | Dropdown | **Yes** | `Male`, `Female`, `Other`, `Prefer not to say` |
| `dob` | Date of Birth | Date Picker | No | Blank |
| `nationality` | Nationality | Text Input | **Yes** | Blank |
| `placeOfBirth` | Place of Birth | Text Input | No | Blank |
| `resPhone` | Residence Phone | Text Input | No | Landline number |
| `mobile` | Mobile | Tel Input | No | Blank |
| `email` | Email | Email Input | No | Blank |
| `working` | Currently Working | Dropdown | No | `Yes`, `No` |
| `airTicket` | Air Ticket Eligible | Dropdown | No | `Yes`, `No` |
| `insurance` | Insurance Eligible | Dropdown | No | `Yes`, `No` |
| `otherEligibility` | Other Eligibility / Details | Text Input | No | Blank |
| *Attachment* | Family Photo | File Input | No | `.png, .jpg, .jpeg` (max 10 MB) |

---

### Tab 6: Documents (`documents`)
* **Archetype:** Dedicated Session Document Vault & Register  
* **State Target:** `employee-hrms.ts` session document storage (`docs`)  
* **Completion Requirement:** At least 1 document uploaded (`docs.length > 0`).

#### Input Controls
| Field Key | Label | Control Type | Required? | Values / Constraints |
| :--- | :--- | :--- | :---: | :--- |
| `documentType` | Document Type | Dropdown | **Yes** | 16 categories: `Passport`, `Labour Card`, `Contract`, `Health Insurance Card`, `Visa`, `Employee ID`, `Job Description`, `Bonus`, `Benefits`, `Tenancy Contract`, `Labour Contract`, `Employee Data Declaration Form`, `NIN / National ID`, `Emirates ID`, `Driving License`, `Other` |
| `linkedPerson` | Linked Family Member | Dropdown | No | `Employee (self)` or dynamically populated names from Tab 5 (`family`) |
| `documentCode` | Document Code | Text Input | **Yes** | Reference code (e.g. `DOC-EID-01`) |
| `documentNumber`| Document Number | Text Input | **Yes** | Government/identification number (e.g. `784-1988-1234567-1`) |
| `status` | Status | Dropdown | **Yes** | `ACTIVE`, `IDLE` (defaults to `ACTIVE`) |
| `placeIssued` | Place Issued | Text Input | No | Issuing authority or city (e.g. `Dubai, UAE`) |
| `issueDate` | Issue Date | Date Picker | No | Date of issuance |
| `expiryDate` | Expiry Date | Date Picker | No | Date of expiration (`>= issueDate`) |
| *File Upload* | Upload File | File Input | **Yes** | PDF, JPG, or PNG (strictly `<= 10 MB`) |

#### Register Features
- Filter bar with quick status filtering (`All statuses`, `Active`, `Idle`).
- Action column with in-memory direct file download and deletion.

---

### Tab 7: Compensation & Benefits (`benefits`)
* **Archetype:** Repeating Register with Sub-table  
* **State Target:** `extras.lists.benefits`  
* **Completion Requirement:** At least 1 benefit row registered.

#### Form Fields
| Field Key | Label | Control Type | Required? | Options / Conditional Behavior |
| :--- | :--- | :--- | :---: | :--- |
| `beneficiary` | Beneficiary | Text Input | **Yes** | Name of employee or dependent recipient. |
| `benefit` | Benefit Type | Dropdown | **Yes** | `Accommodation Allowance`, `Air Ticket`, `Medical`, `Insurance`, `Transport`, `Bonus`, `Other`. |
| `frequency` | Benefit Frequency | Dropdown | **Yes** | `Monthly`, `Quarterly`, `Half Yearly`, `Annually`, `One-Time`. |
| `start` | Start Date | Date Picker | **Yes** | Effective start date. |
| `end` | End Date | Date Picker | **Yes** | Effective end date (`>= start`). |
| `sector` | Eligibility Sector (Air Ticket) | Text Input | Conditional | **Required when benefit="Air Ticket"** (e.g. `DXB - LHR`). Hidden otherwise. |
| `amount` | Eligibility Amount (Air Ticket) | Number Input | Conditional | **Required when benefit="Air Ticket"** (e.g. `3500`). Hidden otherwise. |

---

### Tab 8: Qualifications & Education (`qualification`)
* **Archetype:** Repeating Register with Certificate Upload  
* **State Target:** `extras.lists.qualification`  
* **Completion Requirement:** At least 1 qualification row registered.

#### Form Fields
| Field Key | Label | Control Type | Required? | Options / Constraints |
| :--- | :--- | :--- | :---: | :--- |
| `qualification` | Qualification | Dropdown | **Yes** | `10th`, `12th`, `Diploma`, `Bachelor Degree`, `Master Degree`, `PhD`, `Certification`, `Other`. |
| `university` | University / Institution | Text Input | **Yes** | School, college, or certifying body. |
| `specialization`| Specialization / Thesis | Text Input | No | Major subject / focus area. |
| `description` | Description | Text Input | No | Additional academic notes. |
| `country` | Country | Text Input | **Yes** | Country where completed. |
| `city` | City | Text Input | **Yes** | City where completed. |
| `month` | Completion Month | Dropdown | No | `January` through `December`. |
| `year` | Completion Year | Text Input | **Yes** | 4-digit year (e.g. `2018`). |
| `marks` | Marks / Percentage | Text Input | No | GPA, Grade, or percentage. |
| `attested` | Documents Attested | Dropdown | No | `Yes`, `No` (Ministry of Foreign Affairs attestation status). |
| `attestedDetail`| Attested Detail | Text Input | No | Attestation reference or apostille stamp number. |
| *Attachment* | Supporting Document | File Input | No | PDF, PNG, JPG (max 10 MB). |

---

### Tab 9: Work Experience (`experience`)
* **Archetype:** Repeating Register with Service Letter Upload  
* **State Target:** `extras.lists.experience`  
* **Completion Requirement:** At least 1 prior employment row registered.

#### Form Fields
| Field Key | Label | Control Type | Required? | Constraints |
| :--- | :--- | :--- | :---: | :--- |
| `employer` | Employer Name | Text Input | **Yes** | Organization name. |
| `designation` | Designation | Text Input | **Yes** | Job title held. |
| `country` | Country | Text Input | **Yes** | Country of employment. |
| `location` | Location | Text Input | **Yes** | City or office branch. |
| `start` | Start Date | Date Picker | **Yes** | Employment start date. |
| `end` | End Date | Date Picker | **Yes** | Employment end date (`>= start`). |
| `contactPerson` | Contact Person | Text Input | No | Reference supervisor or HR contact. |
| `contactDetails`| Contact Details | Text Input | No | Email or telephone of contact person. |
| `jobProfile` | Job Profile | Text Input | No | Brief overview of role. |
| `responsibility`| Responsibility | Textarea | No | Core duties and key achievements. |
| *Attachment* | Supporting Document | File Input | No | Experience letter or payslip (PDF, JPG, PNG). |

---

### Tab 10: Skills & Competencies (`skills`)
* **Archetype:** Repeating Register with Star Ratings  
* **State Target:** `extras.lists.skills`  
* **Completion Requirement:** At least 1 skill record registered.

#### Form Fields
| Field Key | Label | Control Type | Required? | Options / Constraints |
| :--- | :--- | :--- | :---: | :--- |
| `category` | Skill Category | Dropdown | **Yes** | 12 classifications: `Attention to Detail`, `Communication Skills`, `Computer Skills`, `Customer Service`, `Flexibility Skills`, `Hard-working`, `Interpersonal Skills`, `Management Skills`, `Organizational Skills`, `Others`, `Reliable`, `Research and Planning Skills`. |
| `description` | Description | Text Input | No | Specific tool or competency (e.g. `Next.js & TypeScript`). |
| `rating` | Rating | Dropdown | No | `1`, `2`, `3`, `4`, `5` (Self or HR evaluated proficiency). |
| `remarks` | Remarks | Text Input | **Yes** | Contextual assessment or certification level. |

---

### Tab 11: Approval Delegation (`approval`)
* **Archetype:** Repeating Register (Workflow Permissions Simulation)  
* **State Target:** `extras.lists.approval`  
* **Completion Requirement:** At least 1 delegation rule registered.

#### Form Fields
| Field Key | Label | Control Type | Required? | Options / Constraints |
| :--- | :--- | :--- | :---: | :--- |
| `applicationType`| Application Type | Dropdown | **Yes** | `Common Approval`, `Leave Approval`, `Attendance Approval`, `Expense Approval`, `Other`. |
| `approver` | Approver Role | Dropdown | **Yes** | `HR`, `MD`, `HOD`, `FIN`, `GM`, `NONE`. |
| `priority` | Priority | Dropdown | **Yes** | Ranked from `1` (lowest) to `10` (highest). |

* **Notice Banner:** Alerts user that approval rules here are simulation references and do not execute live ERP workflow actions.

---

### Tab 12: Additional Info (`additional`)
* **Archetype:** Single Record Direct Form (Security & Hardware Assets)  
* **State Target:** `extras.fields`  
* **Completion Requirement:** Purely optional. Marked complete via the bottom `"Mark This Optional Section Complete"` toggle button.

#### Form Fields
| Field Key | Label | Control Type | Required? | UX & Business Purpose |
| :--- | :--- | :--- | :---: | :--- |
| `previousNationality` | Previous Nationality | Text Input | No | For naturalized citizens or dual nationality audit. |
| `regionOfBirth` | Region of Birth | Text Input | No | Administrative province/state of birth. |
| `firstPointOfEntry` | First Point of Entry | Text Input | No | Port or airport of first arrival in country. |
| `dateOfDeath` | Date of Death | Date Picker | No | Gratuity / survivor benefits processing. |
| `dateOfChange` | Date of Change | Date Picker | No | Status modification audit timestamp. |
| `reasonForChange` | Reason for Change | Text Input | No | Audit explanation for profile modification. |
| `adPath` | AD Directory Path | Text Input | No | LDAP/Active Directory DN (e.g. `OU=Users,DC=corp`). |
| `lastDateVerified` | Last Date Verified | Date Picker | No | Annual compliance audit verification date. |
| `organisation` | Organization | Text Input | No | Internal entity branch name. |
| `locationExtra` | Location | Text Input | No | Secondary facility assignment. |
| `area` | Area | Text Input | No | Zone or district. |
| `plateNumber1` | Plate Number 1 | Text Input | No | Parking access gate permit 1. |
| `plateNumber2` | Plate Number 2 | Text Input | No | Parking access gate permit 2. |
| `tagNumber1` | Tag Number 1 | Text Input | No | RFID security badge / asset tag 1. |
| `tagNumber2` | Tag Number 2 | Text Input | No | RFID security badge / asset tag 2. |
| `otherNotes` | Additional HR Notes | Textarea | No | Free-form notes (`wide: true`). |

---

### Tab 13: Awards & Recognition (`awards`)
* **Archetype:** Repeating Register  
* **State Target:** `extras.lists.awards`  
* **Completion Requirement:** At least 1 entry registered.

#### Form Fields
| Field Key | Label | Control Type | Required? | Options |
| :--- | :--- | :--- | :---: | :--- |
| `type` | Type | Dropdown | **Yes** | `Staff Award`, `Appreciation`, `Recognition`, `Certificate`, `Other`. |
| `year` | Year | Text Input | No | Year received (e.g. `2025`). |
| `remarks` | Remarks | Textarea | No | Citation, awarding officer, or justification. |

---

### Tab 14: Disciplinary Records (`disciplinary`)
* **Archetype:** Repeating Register  
* **State Target:** `extras.lists.disciplinary`  
* **Completion Requirement:** At least 1 record registered.

#### Form Fields
| Field Key | Label | Control Type | Required? | Options |
| :--- | :--- | :--- | :---: | :--- |
| `type` | Type | Dropdown | **Yes** | `Verbal Warning`, `Written Warning`, `Final Warning`, `Counselling`, `Other`. |
| `remarks` | Remarks | Textarea | No | Incident description, remediation plan, policy citation. |

---

### Tab 15: Family Residency Sponsorship (`sponsorship`)
* **Archetype:** Repeating Register (UAE Residency & Visa Tracking)  
* **State Target:** `extras.lists.sponsorship`  
* **Completion Requirement:** At least 1 sponsored person registered.

#### Form Fields
| Field Key | Label | Control Type | Required? | Options / Constraints |
| :--- | :--- | :--- | :---: | :--- |
| `name` | Name | Text Input | **Yes** | Full name as per passport. |
| `relation` | Relation | Dropdown | **Yes** | `Father`, `Mother`, `Spouse`, `Son`, `Daughter`, etc. |
| `mobile` | Mobile | Tel Input | **Yes** | UAE mobile phone number. |
| `email` | Email | Email Input | No | Contact email address. |
| `visaStart` | Visa Start Date | Date Picker | **Yes** | Residency visa issuance date. |
| `visaEnd` | Visa End Date | Date Picker | **Yes** | Residency visa expiry date (`>= visaStart`). |
| `passportNo` | Passport No | Text Input | **Yes** | Travel document number. |
| `origin` | Place of Origin | Text Input | **Yes** | Issuing passport authority/city. |
| `passportExpiry` | Passport Expiry Date | Date Picker | **Yes** | Passport expiration date. |
| `active` | Active | Dropdown | No | `Yes`, `No` (Residency visa status). |

---

### Tab 16: Languages Known (`languages`)
* **Archetype:** Repeating Register with Matrix Flags  
* **State Target:** `extras.lists.languages`  
* **Completion Requirement:** At least 1 language registered.

#### Form Fields
| Field Key | Label | Control Type | Required? | Options / Default |
| :--- | :--- | :--- | :---: | :--- |
| `language` | Language | Dropdown | **Yes** | `English`, `Arabic`, `Hindi`, `Urdu`, `Malayalam`, `Tamil`, `Bengali`, `Tagalog`, `French`, `Other`. |
| `read` | Read | Dropdown | No | `Yes`, `No`. |
| `write` | Write | Dropdown | No | `Yes`, `No`. |
| `speak` | Speak | Dropdown | No | `Yes`, `No`. |
| `active` | Active | Dropdown | No | `Yes`, `No`. |

---

### Tab 17: Tenancy Contract (`tenancy`)
* **Archetype:** Single Record Direct Form (Housing Lease Tracking)  
* **State Target:** `extras.fields`  
* **Completion Requirement:** All mandatory lease fields (`tenancyType`, `tenancyName`, `tenancyStart`, `tenancyEnd`, `tenancyAddress`).

#### Form Fields
| Field Key | Label | Control Type | Required? | Options / Default |
| :--- | :--- | :--- | :---: | :--- |
| `tenancyType` | Tenancy Contract Type | Dropdown | **Yes** | `Building`, `Villa`, `Apartment`, `Room`, `Other`. |
| `tenancyName` | Name in Contract | Text Input | **Yes** | Primary tenant name registered on Ejari / lease. |
| `tenancyStart` | Contract Start Date | Date Picker | **Yes** | Lease commencement date. |
| `tenancyEnd` | Contract End Date | Date Picker | **Yes** | Lease termination date. |
| `tenancyAddress` | Address in Contract | Textarea | **Yes** | Full premise address as listed on Ejari contract. |
| `tenancyActive` | Active | Dropdown | No | `Yes`, `No`. |

---

### Tab 18: Religious Leave (`religiousLeave`)
* **Archetype:** Single Record Direct Form (Pilgrimage Entitlements)  
* **State Target:** `extras.fields`  
* **Completion Requirement:** Mandatory text input in `religiousLeaveDetails`.

#### Form Fields
| Field Key | Label | Control Type | Required? | UX & Business Purpose |
| :--- | :--- | :--- | :---: | :--- |
| `religiousLeaveDetails` | Religious Leave Details | Textarea | **Yes** | Multiline log of special pilgrimage leave taken (e.g. Hajj leave entitlement, dates, and historical approvals under UAE labor statutory rules). |

---

## 6. Form Validation, Completion Logic & Save Workflow

### Submission Validation Sequence
When the user clicks the primary **`Create Employee`** button, the form executes a rigorous multi-stage check:
1. **Overview & Assign Required Fields Check**: Loops through all mandatory keys in `overview` and `assign` (including conditional required fields). If any are missing, halts submission, switches the active tab directly to the failing tab, and displays the missing field name in the alert banner.
2. **Date Logic Cross-Field Validations**:
   - `dateOfBirth <= today()`: Cannot be in the future.
   - `dateOfBirth < dateOfJoin`: Birth date must precede joining date.
   - `contractEndDate >= dateOfJoin`: Contract end date cannot be earlier than start date.
   - `offerDate <= dateOfJoin`: Offer date cannot follow joining date.
   - `confirmationDate >= dateOfJoin`: Confirmation date cannot precede joining date.
   - `probationMonths > 0` (if `probationApplicable === "Yes"`).
   - `probationEndDate >= dateOfJoin` (if probation end date is set).
3. **Commit & Redirection**:
   - Persists core `employee` record to local storage / memory store.
   - Persists `extras` (fields, sub-table lists, review toggles) to `employee-hrms.ts`.
   - Flushes session attachments to temporary storage.
   - Redirects router to `/app/employees`.

---

## 7. UX Strengths, Critical Flaws & Friction Points

```mermaid
quadrantChart
    title UX Evaluation: Employee Creation Page
    x-axis Low Polish --> High Polish
    y-axis Low Enterprise Utility --> High Enterprise Utility
    quadrant-1 High Utility & High Polish
    quadrant-2 High Utility, Needs Polish (Current State)
    quadrant-3 Low Utility, Low Polish
    quadrant-4 Polish without Value
    "UAE/GCC Field Completeness": [0.65, 0.90]
    "Sub-Table Registers": [0.55, 0.85]
    "18-Tab Cognitive Load": [0.30, 0.75]
    "Mobile Responsiveness": [0.25, 0.40]
    "Error Auto-Navigation": [0.70, 0.80]
    "Repetitive Input Styling": [0.40, 0.50]
```

### Key Strengths
1. **Exceptional GCC/UAE HR Domain Coverage**: Accurately includes specialized fields like Emirates ID, Ejari tenancy contracts, religious pilgrimage leave, air ticket sectors/amounts, and family sponsorship.
2. **Live Auto-Calculations & Smart Sync**: Instant age calculation from `dateOfBirth` and real-time copying of Present Address to Permanent Address.
3. **Sub-table Expansion ("View/Hide")**: Prevents table clipping by allowing horizontal expansion cards for secondary fields.
4. **Client-side File Upload Simulation**: Clean verification for file formats (PDF/PNG/JPG) and 10 MB file caps.

### Critical UX Flaws & Friction Points
1. **Cognitive Overload (18 Flat Tabs)**:
   - Presenting 18 parallel tabs on a single screen overwhelms users. Even with the responsive grid, the tab strip consumes over 240px of vertical height on laptops.
   - Users cannot discern what is strictly mandatory for Day 1 hire registration versus what is secondary background info.
2. **Disconnected Sub-Table Draft Ergonomics**:
   - In repeating tabs (e.g. `benefits`, `qualification`), users often fill in the top input fields and then immediately click the bottom "Next Section" or "Create Employee" button without clicking the intermediate "+ Add [Item]" button, losing their drafted entry.
3. **Lack of Visual Hierarchy in Forms**:
   - The inputs use a uniform 2-column layout without distinct visual cards or semantic field groupings (except for Tab 4 `assign`).
4. **Binary "Mark as Reviewed" Button**:
   - For optional tabs (`additional`), users must click a manual text button to turn the tab green. This creates confusion when all inputs are filled but the tab remains marked incomplete.
5. **Session-Only Volatility**:
   - Refreshing the browser or navigating away discards in-memory uploaded files and unsaved draft state.

---

## 8. Actionable Modernization & Redesign Blueprint

To elevate this page to a world-class enterprise SaaS experience, consider the following targeted refactoring recommendations:

### A. Information Architecture: The 5-Step Progressive Wizard
Instead of 18 flat tabs, organize the page into **5 logical parent stages** with child tabs or accordion sub-panels:

```
[ Step 1: Core Identity ] -> [ Step 2: Job & Assignment ] -> [ Step 3: Compensation & Documents ] -> [ Step 4: Background & Education ] -> [ Step 5: Compliance & Personal ]
  ├── Overview                 ├── Assign (4 Groups)          ├── Benefits                           ├── Qualifications                    ├── Family Members
  └── Contact Details          └── Approval Delegation        └── Document Vault                     ├── Work Experience                   ├── Family Sponsorship
                                                                                                     └── Skills & Languages                ├── Tenancy Contract
                                                                                                                                           └── Religious & Additional
```

### B. Inline Table UX Upgrades
1. **Modal or Slide-over Drawer for Repeating Entries**:
   - Instead of a persistent top form taking up 50% of the screen above the table, render an empty state table with an **"+ Add Qualification"** button that opens a focused slide-over drawer or modal dialog.
2. **Inline Edit & Duplicate Actions**:
   - Allow users to edit an already added row without deleting and re-typing it.

### C. Floating Progress Summary Card
Replace the plain `"X of 18 sections complete"` text pill with a sticky sidebar widget:
- Real-time completion progress bar (e.g. `65% Ready to Onboard`).
- List of remaining mandatory blockers with one-click jump links to the offending input.
- "Save Draft" button allowing users to resume partial onboarding anytime.

### D. Enhanced Input Affordances
- Replace plain text inputs for countries with searchable country comboboxes.
- Replace comma-separated blood group and gender inputs with segmented pills.
- Add drag-and-drop file upload zones with live image previews for family photos and scanned identity documents.

---

*This specification is maintained under the OMS Frontend Architectural Standards.*  
*Last updated: October 2026.*
