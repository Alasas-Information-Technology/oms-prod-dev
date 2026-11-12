# FX0 live database check and impact audit


## Readiness

`DB_NAME()` returned `DIEZ-BUILD-DB`. All 48 checks passed. The frontend checkout contains the revision 1 spec and the three current SQL files. The workspace-root copy of the spec is older.
| Criterion | Item | Result | Detail |
| --- | --- | --- | --- |
| a | masters.tbl_Contract_Routes | PASS |  |
| a | masters.tbl_Request_Work_Type | PASS |  |
| a | masters.tbl_Request_Speed | PASS |  |
| a | masters.tbl_Request_Hours | PASS |  |
| a | masters.tbl_Request_Situation | PASS |  |
| a | masters.tbl_Request_Duration | PASS |  |
| a | masters.tbl_Request_Cost_Basis | PASS |  |
| a | requisition.tbl_Route_Advice | PASS |  |
| a | requisition.tbl_Route_Advice_Scores | PASS |  |
| a | requisition.tbl_Route_Choices | PASS |  |
| b | masters.tbl_Request_Factors | PASS |  |
| b | masters.tbl_Request_Factor_Options | PASS |  |
| b | masters.tbl_Request_Level_Bands | PASS |  |
| b | requisition.tbl_Requisition_Factor_Values | PASS |  |
| c | tbl_Requisitions.preferred_route_code | PASS |  |
| c | tbl_Requisitions.chosen_route_code | PASS |  |
| c | tbl_Requisitions.recommended_route_code | PASS |  |
| c | tbl_Requisitions.advice_decision | PASS |  |
| c | tbl_Requisitions.wizard_step | PASS |  |
| c | tbl_Requisitions.brief_text | PASS |  |
| c | tbl_Requisitions.handler_user_id | PASS |  |
| c | tbl_Requisitions.approved_at | PASS |  |
| c | tbl_Requisition_Lines.work_type_code | PASS |  |
| c | tbl_Requisition_Lines.speed_code | PASS |  |
| c | tbl_Requisition_Lines.hours_code | PASS |  |
| c | tbl_Requisition_Lines.situation_code | PASS |  |
| c | tbl_Requisition_Lines.duration_code | PASS |  |
| c | tbl_Requisition_Lines.cost_basis_code | PASS |  |
| c | tbl_Requisition_Lines.job_family_id | PASS |  |
| c | FK_Requisition_Lines_Work_Type | PASS |  |
| c | FK_Requisition_Lines_Speed | PASS |  |
| c | FK_Requisition_Lines_Hours | PASS |  |
| c | FK_Requisition_Lines_Situation | PASS |  |
| c | FK_Requisition_Lines_Duration | PASS |  |
| c | FK_Requisition_Lines_Cost_Basis | PASS |  |
| c | FK_Requisition_Lines_Job_Family | PASS |  |
| c | IX_Requisition_Lines_Job_Family | PASS |  |
| d | masters.tbl_Contract_Routes | PASS | 7 of 7 |
| d | masters.tbl_Request_Work_Type | PASS | 4 of 4 |
| d | masters.tbl_Request_Speed | PASS | 4 of 4 |
| d | masters.tbl_Request_Hours | PASS | 4 of 4 |
| d | masters.tbl_Request_Situation | PASS | 6 of 6 |
| d | masters.tbl_Request_Duration | PASS | 4 of 4 |
| d | masters.tbl_Request_Cost_Basis | PASS | 3 of 3 |
| e | TR_Route_Choices_Append_Only | PASS |  |
| e | requisition.vw_Request_Brief | PASS |  |
| e | requisition.vw_Route_Advice_Latest | PASS |  |
| e | requisition.vw_Route_Overrides | PASS |  |

## Seeds

Contract routes have a tagline and description. The six request masters carry hint and keywords. Keyword separators below preserve the stored values.

### Contract routes

| route_code | route_name | tagline | description | display_order | is_active |
| --- | --- | --- | --- | --- | --- |
| F | Full Time | A permanent seat on the headcount | A permanent employee on DIEZ headcount. Right for work that will still be there in two years. | 1 | True |
| L | Limited Term | A fixed-term contract for a defined period | A contract with an end date, through an approved provider. Right for work with a known length of several months to two years. | 2 | True |
| E | Expert | Specialist advice, when you need it | A specialist engaged for advice or a narrow piece of expertise, by the day or by the assignment. | 3 | True |
| X | Seasonal | Extra hands for a peak, then gone | Temporary staff through an approved provider for a peak, an event or a campaign. Can start within a week, paid from the operating budget, with no permanent headcount. | 4 | True |
| I | Interim | Cover for a gap or a leader in transition | Someone steps in to cover a vacant seat, a leave or a leader in transition until the seat is filled. | 5 | True |
| S | Specific | A defined piece of work, delivered | A provider delivers a defined piece of work. DIEZ pays for the result, not for the person. | 6 | True |
| AI | AI Agent | Software that does the work better than a hire | For repetitive digital work that software does better than a person. Paid as a software subscription or usage. | 7 | True |

### Work_Type seeds

| code | name | hint | keywords | display_order | is_active |
| --- | --- | --- | --- | --- | --- |
| DECISIONS_PEOPLE | Decisions and people | Leads a team or makes the calls | head of&#124;lead&#124;manage&#124;director&#124;decide&#124;team leader&#124;supervise | 1 | True |
| SPECIALIST_ADVICE | Specialist advice | Expert opinion on a narrow subject | advice&#124;advisor&#124;adviser&#124;legal&#124;expert&#124;consult&#124;opinion&#124;counsel | 2 | True |
| HANDS_ON | Hands-on delivery | Does the work itself | follow up&#124;follow-up&#124;deliver&#124;execute&#124;operate&#124;support&#124;handle&#124;crew&#124;hands-on | 3 | True |
| REPETITIVE_DIGITAL | Repetitive digital tasks | Rule-based work done on screen, in volume | invoice&#124;matching&#124;data entry&#124;reconcile&#124;reconciliation&#124;24/7&#124;repetitive&#124;automate&#124;bot | 4 | True |

### Speed seeds

| code | name | hint | keywords | display_order | is_active |
| --- | --- | --- | --- | --- | --- |
| WITHIN_DAYS | Within days | NULL | next week&#124;this week&#124;asap&#124;urgent&#124;urgently&#124;immediately&#124;within days&#124;tomorrow | 1 | True |
| WEEKS_2_4 | 2 to 4 weeks | NULL | in two weeks&#124;in 2 weeks&#124;within two weeks&#124;in three weeks&#124;in 3 weeks&#124;in four weeks&#124;in 4 weeks&#124;this month | 2 | True |
| MONTHS_1_3 | 1 to 3 months | NULL | next month&#124;in a couple of months&#124;in two months&#124;in 2 months | 3 | True |
| NO_FIXED_DATE | No fixed date | NULL | no rush&#124;flexible start&#124;whenever&#124;no deadline | 4 | True |

### Hours seeds

| code | name | hint | keywords | display_order | is_active |
| --- | --- | --- | --- | --- | --- |
| FULL_TIME | Full-time | Standard 40 hours a week | full-time&#124;full time&#124;40 hours&#124;nine to five&#124;9 to 5 | 1 | True |
| PART_TIME | Part-time | NULL | part-time&#124;part time&#124;half day&#124;20 hours | 2 | True |
| SHIFTS | Shifts or 24/7 | NULL | shift&#124;shifts&#124;24/7&#124;night&#124;rota&#124;roster&#124;round the clock | 3 | True |
| FLEXIBLE | Flexible or by the task | NULL | flexible hours&#124;by the task&#124;ad hoc&#124;on demand&#124;as needed | 4 | True |

### Situation seeds

| code | name | hint | keywords | display_order | is_active |
| --- | --- | --- | --- | --- | --- |
| ONGOING | Ongoing | NULL | ongoing&#124;permanent&#124;long term&#124;long-term&#124;business as usual | 1 | True |
| PROJECT | Project | NULL | project&#124;launch&#124;implementation&#124;migration&#124;rollout | 2 | True |
| SURGE | Surge or peak | NULL | surge&#124;peak&#124;wave&#124;trade show&#124;season&#124;seasonal&#124;backlog&#124;rush&#124;busy&#124;campaign | 3 | True |
| COVER | Cover | NULL | maternity&#124;cover&#124;leave&#124;sick&#124;absence&#124;vacation&#124;resignation&#124;notice period | 4 | True |
| ADVISORY | Advisory | NULL | advice&#124;advisory&#124;opinion&#124;review&#124;consult | 5 | True |
| WHOLE_FUNCTION | Whole function | NULL | whole function&#124;entire function&#124;new department&#124;set up a team&#124;outsource the | 6 | True |

### Duration seeds

| code | name | hint | keywords | display_order | is_active | planning_months |
| --- | --- | --- | --- | --- | --- | --- |
| UNDER_1M | Under 1 month | NULL | few days&#124;for a week&#124;for one week&#124;for two weeks&#124;for 2 weeks&#124;under a month&#124;short | 1 | True | 1 |
| M1_3 | 1 to 3 months | NULL | three months&#124;3 months&#124;90 days&#124;one to three months&#124;a quarter | 2 | True | 3 |
| M3_12 | 3 to 12 months | NULL | six months&#124;6 months&#124;nine months&#124;9 months&#124;twelve months&#124;12 months&#124;one year | 3 | True | 12 |
| OVER_12M | Over 12 months | NULL | two years&#124;2 years&#124;18 months&#124;permanent&#124;long term&#124;long-term | 4 | True | 24 |

### Cost_Basis seeds

| code | name | hint | keywords | display_order | is_active | funding_hint |
| --- | --- | --- | --- | --- | --- | --- |
| HEADCOUNT | Headcount (CAPEX) | A permanent seat on the headcount budget | headcount&#124;permanent seat&#124;permanent role&#124;capex | 1 | True | CAPEX |
| OPEX | OPEX or outsourced spend | Paid from the operating budget, no permanent headcount | opex&#124;outsourced&#124;operating budget&#124;contractor | 2 | True | OPEX |
| LET_DECIDE | Let FLEXIS decide | NULL | NULL | 3 | True | NULL |

## Masters as they are


### masters.tbl_Designation flags

| is_active | is_deleted | total | offered |
| --- | --- | --- | --- |
| True | False | 9 | 9 |
| true | False | 2 | 2 |

### masters.tbl_Grade_Category flags

| is_active | is_deleted | total | offered |
| --- | --- | --- | --- |
| False | False | 1 | 0 |
| True | False | 3 | 3 |
| true | False | 1 | 1 |

### masters.tbl_Deployment_Model flags

| is_active | is_deleted | total | offered |
| --- | --- | --- | --- |
| True | False | 4 | 4 |
| true | False | 2 | 2 |

### grade.tbl_Grade_Benifit flags

| is_active | is_deleted | total | offered |
| --- | --- | --- | --- |
| False | False | 2 | 0 |
| True | False | 74 | 74 |
| true | False | 5 | 5 |

### masters.tbl_Grades flags

| is_active | is_delete | total | offered |
| --- | --- | --- | --- |
| False | False | 2 | 0 |
| True | False | 23 | 23 |
| true | False | 3 | 3 |

### Job_Family flags

| is_active | total | offered |
| --- | --- | --- |
| True | 9 | 9 |

### Request_Work_Type flags

| is_active | total | offered |
| --- | --- | --- |
| True | 4 | 4 |

### Request_Speed flags

| is_active | total | offered |
| --- | --- | --- |
| True | 4 | 4 |

### Request_Hours flags

| is_active | total | offered |
| --- | --- | --- |
| True | 4 | 4 |

### Request_Situation flags

| is_active | total | offered |
| --- | --- | --- |
| True | 6 | 6 |

### Request_Duration flags

| is_active | total | offered |
| --- | --- | --- |
| True | 4 | 4 |

### Request_Cost_Basis flags

| is_active | total | offered |
| --- | --- | --- |
| True | 3 | 3 |
R35 yields 11 designations, 4 grade categories, 6 deployment models, 9 job families and 25 request options. Stored text spellings are `True`, `true` and `False`. The prescribed lowercase comparison includes both active spellings. R35 names ten tables when the optional Job Family is included.

### Grade categories

| cat_code | cat_details | is_active | is_deleted |
| --- | --- | --- | --- |
| CAT_TECH | Engineering and Technology | False | False |
| Eng. & Specialist | Engineering and specialist roles requiring technical expertise and professional skills. | True | False |
| Office Staff | Administrative, clerical and office support roles responsible for daily business operations. | True | False |
| Senior Staff | Senior professionals, consultants and experts handling complex assignments and advisory roles. | True | False |
| ZZ_E2E_CAT1 | ZZ_E2E Technology | true | False |

### Deployment models

| deployment_code | deployment_name | work_settings | is_active | is_deleted |
| --- | --- | --- | --- | --- |
| FT_ONSITE | Full-time Onsite | Onsite | True | False |
| OS&A | Off Site - Abroad | Employees working remotely from locations outside the UAE. | True | False |
| OS&R | On Site -  Remote | Employees working onsite at client premises or remotely within the UAE. | True | False |
| UN | UAE Nationals | UAE national employees working under the applicable outsourcing arrangements. | True | False |
| ZZ_E2E_DM1 | ZZ_E2E Direct Hire | Onsite | true | False |
| ZZ_E2E_DM2 | ZZ_E2E Contract Sourced | Hybrid | true | False |

### Job families

| job_family_id | family_name | is_active |
| --- | --- | --- |
| FAM-ADMIN | Admin & Office Support | True |
| FAM-CDA | Cloud, Data & AI | True |
| FAM-CYBER | Cybersecurity | True |
| FAM-ENG | Engineering & Projects | True |
| FAM-FIN | Finance & Accounting | True |
| FAM-HR | HR | True |
| FAM-IT | IT & Software | True |
| FAM-OPS | Operations & Facilities | True |
| FAM-OTH | Other (Legal, Sales, Marketing) | True |

### First designations

| designation_code | designation_name | designation_summary | is_active |
| --- | --- | --- | --- |
| ADMIN | Administrator / Equivalent | Handles administrative operations, documentation, coordination and office processes. | True |
| ENGINEER | Engineer / Senior Specialist / Equivalent | Performs engineering, specialized technical work and professional assignments. | True |
| EXECUTIVE | Executive / Accountant / Equivalent | Handles professional administrative, financial and operational responsibilities. | True |
| JR_ENGINEER | Junior Engineer / Specialist / Equivalent | Performs junior-level engineering, technical and specialist duties. | True |
| OFF_SUPPORT | Office Support | Provides administrative assistance, clerical support and general office services. | True |
| OFFICER | Officer / Coordinator / Equivalent | Manages operational coordination, reporting and departmental activities. | True |
| SR_CONSULTANT | Senior Consultant / Senior Expert / Equivalent | Provides expert advice, strategic guidance and advanced professional expertise. | True |
| SR_ENGINEER | Senior Engineer / Consultant / Equivalent | Handles advanced engineering, consulting and complex technical assignments. | True |
| DES_SWE | Senior Software Engineer | Senior Software Engineer in IT | True |
| ZZ_E2E_DS2 | ZZ_E2E QA Lead | NULL | true |
| ZZ_E2E_DS1 | ZZ_E2E Senior Software Engineer | NULL | true |

### Business or Develop designations

Query returned zero rows.

## Cost data


### Cost combinations

| combinations | with_complete_grade | designations |
| --- | --- | --- |
| 27 | 27 | 10 |

### Salary extrema

| smallest_min | largest_min | smallest_max | largest_max |
| --- | --- | --- | --- |
| 0 | 40001 | 5000 | 50000 |

### Inverted salary bands

Query returned zero rows.

### Sample salary bands

| designation_name | cat_details | deployment_name | band_min | band_max | grade_code |
| --- | --- | --- | --- | --- | --- |
| Administrator / Equivalent | Administrative, clerical and office support roles responsible for daily business operations. | Off Site - Abroad | 5001 | 10000 | OS&A7 |
| Administrator / Equivalent | Administrative, clerical and office support roles responsible for daily business operations. | On Site -  Remote | 5001 | 10000 | OS&R7 |
| Administrator / Equivalent | Administrative, clerical and office support roles responsible for daily business operations. | UAE Nationals | 5001 | 10000 | UN7 |
| Engineer / Senior Specialist / Equivalent | Administrative, clerical and office support roles responsible for daily business operations. | Off Site - Abroad | 15001 | 40000 | OS&A2 |
| Engineer / Senior Specialist / Equivalent | Engineering and specialist roles requiring technical expertise and professional skills. | Off Site - Abroad | 25001 | 30000 | OS&A3 |
| Engineer / Senior Specialist / Equivalent | Engineering and specialist roles requiring technical expertise and professional skills. | On Site -  Remote | 25001 | 30000 | OS&R3 |
| Engineer / Senior Specialist / Equivalent | Engineering and specialist roles requiring technical expertise and professional skills. | UAE Nationals | 25001 | 30000 | UN3 |
| Executive / Accountant / Equivalent | Administrative, clerical and office support roles responsible for daily business operations. | Off Site - Abroad | 0 | 50000 | OS&A1 |
R11 describes the ranges as monthly. The live values have no period marker in the queried fields. Confirm the pay period before relying on the estimate.

## Requisition schema and FR0 database items

- `tbl_Requisitions` compared with the local rehearsal catalog. Live-only columns: none. Catalog-only columns: none.
  Shared-column differences checked for base type, nullability and default: none.
  Requisition checks names added on live: none. Catalog-only: none.
  Requisition foreign keys names added on live: none. Catalog-only: none.
- `tbl_Requisition_Lines` compared with the local rehearsal catalog. Live-only columns: cost_basis_code, duration_code, hours_code, situation_code, speed_code, work_type_code. Catalog-only columns: none.
  Shared-column differences checked for base type, nullability and default: none.
  Requisition checks names added on live: none. Catalog-only: none.
  Requisition foreign keys names added on live: FK_Requisition_Lines_Cost_Basis, FK_Requisition_Lines_Duration, FK_Requisition_Lines_Hours, FK_Requisition_Lines_Job_Family, FK_Requisition_Lines_Situation, FK_Requisition_Lines_Speed, FK_Requisition_Lines_Work_Type. Catalog-only: none.

Header insert must supply `requisition_no`, `fiscal_year_id`, `org_unit_id`, `requestor_user_id`.
Line fields `designation_id`, `category_id`, `deployment_id`, `job_family_id`, `resources`, `months`, `work_type_code`, `speed_code`, `hours_code`, `situation_code`, `duration_code`, `cost_basis_code` are all nullable.
`job_family_id` is VARCHAR(20). `FK_ReqLines_Req` has ON DELETE CASCADE.

### Requisition columns

| table_name | name | data_type | max_length | precision | scale | is_nullable | is_identity | is_computed | default_definition |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| tbl_Requisition_Lines | line_id | uniqueidentifier | 16 | 0 | 0 | False | False | False | (newsequentialid()) |
| tbl_Requisition_Lines | requisition_id | uniqueidentifier | 16 | 0 | 0 | False | False | False | NULL |
| tbl_Requisition_Lines | line_no | smallint | 2 | 5 | 0 | False | False | False | NULL |
| tbl_Requisition_Lines | deployment_id | uniqueidentifier | 16 | 0 | 0 | True | False | False | NULL |
| tbl_Requisition_Lines | resources | smallint | 2 | 5 | 0 | True | False | False | NULL |
| tbl_Requisition_Lines | category_id | uniqueidentifier | 16 | 0 | 0 | True | False | False | NULL |
| tbl_Requisition_Lines | designation_id | uniqueidentifier | 16 | 0 | 0 | True | False | False | NULL |
| tbl_Requisition_Lines | months | smallint | 2 | 5 | 0 | True | False | False | NULL |
| tbl_Requisition_Lines | max_salary | decimal | 9 | 12 | 2 | True | False | False | NULL |
| tbl_Requisition_Lines | max_salary_grade_id | uniqueidentifier | 16 | 0 | 0 | True | False | False | NULL |
| tbl_Requisition_Lines | line_cost | decimal | 9 | 18 | 2 | True | False | False | NULL |
| tbl_Requisition_Lines | status | varchar | 20 | 0 | 0 | False | False | False | ('DRAFT') |
| tbl_Requisition_Lines | budget_status | varchar | 12 | 0 | 0 | False | False | False | ('UNALLOCATED') |
| tbl_Requisition_Lines | created_date | datetime2 | 8 | 27 | 7 | False | False | False | (sysutcdatetime()) |
| tbl_Requisition_Lines | modified_date | datetime2 | 8 | 27 | 7 | True | False | False | NULL |
| tbl_Requisition_Lines | work_type_code | varchar | 20 | 0 | 0 | True | False | False | NULL |
| tbl_Requisition_Lines | speed_code | varchar | 20 | 0 | 0 | True | False | False | NULL |
| tbl_Requisition_Lines | hours_code | varchar | 20 | 0 | 0 | True | False | False | NULL |
| tbl_Requisition_Lines | situation_code | varchar | 20 | 0 | 0 | True | False | False | NULL |
| tbl_Requisition_Lines | duration_code | varchar | 20 | 0 | 0 | True | False | False | NULL |
| tbl_Requisition_Lines | cost_basis_code | varchar | 20 | 0 | 0 | True | False | False | NULL |
| tbl_Requisition_Lines | job_family_id | varchar | 20 | 0 | 0 | True | False | False | NULL |
| tbl_Requisitions | requisition_id | uniqueidentifier | 16 | 0 | 0 | False | False | False | (newsequentialid()) |
| tbl_Requisitions | requisition_no | varchar | 20 | 0 | 0 | False | False | False | NULL |
| tbl_Requisitions | fiscal_year_id | uniqueidentifier | 16 | 0 | 0 | False | False | False | NULL |
| tbl_Requisitions | org_unit_id | uniqueidentifier | 16 | 0 | 0 | False | False | False | NULL |
| tbl_Requisitions | requestor_user_id | uniqueidentifier | 16 | 0 | 0 | False | False | False | NULL |
| tbl_Requisitions | job_title | nvarchar | 400 | 0 | 0 | True | False | False | NULL |
| tbl_Requisitions | job_profile_code | varchar | 30 | 0 | 0 | True | False | False | NULL |
| tbl_Requisitions | job_grade_id | uniqueidentifier | 16 | 0 | 0 | True | False | False | NULL |
| tbl_Requisitions | deployment_model_id | uniqueidentifier | 16 | 0 | 0 | True | False | False | NULL |
| tbl_Requisitions | work_location | varchar | 20 | 0 | 0 | True | False | False | NULL |
| tbl_Requisitions | number_of_positions | smallint | 2 | 5 | 0 | False | False | False | ((1)) |
| tbl_Requisitions | salary_min | decimal | 9 | 18 | 2 | True | False | False | NULL |
| tbl_Requisitions | salary_max | decimal | 9 | 18 | 2 | True | False | False | NULL |
| tbl_Requisitions | engagement_start | date | 3 | 10 | 0 | True | False | False | NULL |
| tbl_Requisitions | engagement_end | date | 3 | 10 | 0 | True | False | False | NULL |
| tbl_Requisitions | estimated_budget | decimal | 9 | 18 | 2 | True | False | False | NULL |
| tbl_Requisitions | funding_route | varchar | 15 | 0 | 0 | True | False | False | NULL |
| tbl_Requisitions | candidate_route | varchar | 10 | 0 | 0 | True | False | False | NULL |
| tbl_Requisitions | business_justification | nvarchar | 1000 | 0 | 0 | True | False | False | NULL |
| tbl_Requisitions | status | varchar | 20 | 0 | 0 | False | False | False | ('DRAFT') |
| tbl_Requisitions | replaces_contract_id | uniqueidentifier | 16 | 0 | 0 | True | False | False | NULL |
| tbl_Requisitions | submitted_at | datetime2 | 8 | 27 | 7 | True | False | False | NULL |
| tbl_Requisitions | version | int | 4 | 10 | 0 | False | False | False | ((1)) |
| tbl_Requisitions | created_date | datetime2 | 8 | 27 | 7 | False | False | False | (sysutcdatetime()) |
| tbl_Requisitions | modified_date | datetime2 | 8 | 27 | 7 | True | False | False | NULL |
| tbl_Requisitions | draft_expires_at | datetime2 | 8 | 27 | 7 | True | False | False | NULL |
| tbl_Requisitions | submit_idempotency_key | uniqueidentifier | 16 | 0 | 0 | True | False | False | NULL |
| tbl_Requisitions | submit_result | nvarchar | -1 | 0 | 0 | True | False | False | NULL |
| tbl_Requisitions | requisition_date | date | 3 | 10 | 0 | True | False | False | NULL |
| tbl_Requisitions | preferred_route_code | varchar | 4 | 0 | 0 | True | False | False | NULL |
| tbl_Requisitions | chosen_route_code | varchar | 4 | 0 | 0 | True | False | False | NULL |
| tbl_Requisitions | recommended_route_code | varchar | 4 | 0 | 0 | True | False | False | NULL |
| tbl_Requisitions | advice_decision | varchar | 10 | 0 | 0 | True | False | False | NULL |
| tbl_Requisitions | wizard_step | tinyint | 1 | 3 | 0 | True | False | False | NULL |
| tbl_Requisitions | brief_text | nvarchar | 3000 | 0 | 0 | True | False | False | NULL |
| tbl_Requisitions | handler_user_id | uniqueidentifier | 16 | 0 | 0 | True | False | False | NULL |
| tbl_Requisitions | approved_at | datetime2 | 7 | 23 | 3 | True | False | False | NULL |

### Requisition checks

| table_name | name | definition | is_disabled | is_not_trusted |
| --- | --- | --- | --- | --- |
| tbl_Requisition_Lines | CK_ReqLines_Bst | ([budget_status]='CONSUMED' OR [budget_status]='LOCKED' OR [budget_status]='ALLOCATED' OR [budget_status]='IN_PROCESS' OR [budget_status]='INITIATION' OR [budget_status]='UNALLOCATED') | False | False |
| tbl_Requisition_Lines | CK_ReqLines_Mon | ([months] IS NULL OR [months]>=(1) AND [months]<=(120)) | False | False |
| tbl_Requisition_Lines | CK_ReqLines_Res | ([resources] IS NULL OR [resources]>=(1) AND [resources]<=(1000)) | False | False |
| tbl_Requisition_Lines | CK_ReqLines_St | ([status]='AUTO_CLOSED' OR [status]='WITHDRAWN' OR [status]='DECLINED' OR [status]='HANDED_OVER' OR [status]='POSITIONS_NEEDED' OR [status]='WITH_FINANCE' OR [status]='WITH_HR' OR [status]='SENT_BACK' OR [status]='WITH_APPROVER' OR [status]='DRAFT') | False | False |
| tbl_Requisitions | CK_Requisitions_Advice_Decision | ([advice_decision] IS NULL OR ([advice_decision]='NO_ADVICE' OR [advice_decision]='OVERRIDDEN' OR [advice_decision]='FOLLOWED')) | False | False |
| tbl_Requisitions | CK_Requisitions_Wizard_Step | ([wizard_step] IS NULL OR [wizard_step]>=(1) AND [wizard_step]<=(8)) | False | False |

### Requisition foreign keys

| table_name | name | column_name | target_schema | target_table | target_column | delete_referential_action_desc | update_referential_action_desc | is_disabled | is_not_trusted |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| tbl_Requisition_Lines | FK_ReqLines_Cat | category_id | masters | tbl_Grade_Category | category_id | NO_ACTION | NO_ACTION | False | False |
| tbl_Requisition_Lines | FK_ReqLines_Dep | deployment_id | masters | tbl_Deployment_Model | deployment_id | NO_ACTION | NO_ACTION | False | False |
| tbl_Requisition_Lines | FK_ReqLines_Des | designation_id | masters | tbl_Designation | designation_id | NO_ACTION | NO_ACTION | False | False |
| tbl_Requisition_Lines | FK_ReqLines_MaxG | max_salary_grade_id | masters | tbl_Grades | grade_id | NO_ACTION | NO_ACTION | False | False |
| tbl_Requisition_Lines | FK_ReqLines_Req | requisition_id | requisition | tbl_Requisitions | requisition_id | CASCADE | NO_ACTION | False | False |
| tbl_Requisition_Lines | FK_Requisition_Lines_Cost_Basis | cost_basis_code | masters | tbl_Request_Cost_Basis | cost_basis_code | NO_ACTION | NO_ACTION | False | False |
| tbl_Requisition_Lines | FK_Requisition_Lines_Duration | duration_code | masters | tbl_Request_Duration | duration_code | NO_ACTION | NO_ACTION | False | False |
| tbl_Requisition_Lines | FK_Requisition_Lines_Hours | hours_code | masters | tbl_Request_Hours | hours_code | NO_ACTION | NO_ACTION | False | False |
| tbl_Requisition_Lines | FK_Requisition_Lines_Job_Family | job_family_id | masters | tbl_Job_Family | job_family_id | NO_ACTION | NO_ACTION | False | False |
| tbl_Requisition_Lines | FK_Requisition_Lines_Situation | situation_code | masters | tbl_Request_Situation | situation_code | NO_ACTION | NO_ACTION | False | False |
| tbl_Requisition_Lines | FK_Requisition_Lines_Speed | speed_code | masters | tbl_Request_Speed | speed_code | NO_ACTION | NO_ACTION | False | False |
| tbl_Requisition_Lines | FK_Requisition_Lines_Work_Type | work_type_code | masters | tbl_Request_Work_Type | work_type_code | NO_ACTION | NO_ACTION | False | False |
| tbl_Requisitions | FK_Requisitions_Chosen_Route | chosen_route_code | masters | tbl_Contract_Routes | route_code | NO_ACTION | NO_ACTION | False | False |
| tbl_Requisitions | FK_Requisitions_Handler | handler_user_id | auth | tbl_Users | user_id | NO_ACTION | NO_ACTION | False | False |
| tbl_Requisitions | FK_Requisitions_Preferred_Route | preferred_route_code | masters | tbl_Contract_Routes | route_code | NO_ACTION | NO_ACTION | False | False |
| tbl_Requisitions | FK_Requisitions_Recommended_Route | recommended_route_code | masters | tbl_Contract_Routes | route_code | NO_ACTION | NO_ACTION | False | False |
| tbl_Requisitions | FK_tR_deployment_model | deployment_model_id | vendor | tbl_Deployment_Models | deployment_model_id | NO_ACTION | NO_ACTION | False | False |
| tbl_Requisitions | FK_tR_fiscal_year | fiscal_year_id | masters | tbl_Fiscal_Year | fiscal_year_id | NO_ACTION | NO_ACTION | False | False |
| tbl_Requisitions | FK_tR_job_grade | job_grade_id | vendor | tbl_Job_Grades | job_grade_id | NO_ACTION | NO_ACTION | False | False |
| tbl_Requisitions | FK_tR_org_unit | org_unit_id | masters | tbl_Org_Unit | org_unit_id | NO_ACTION | NO_ACTION | False | False |
| tbl_Requisitions | FK_tR_replaces_contract | replaces_contract_id | sourcing | tbl_Contracts | contract_id | NO_ACTION | NO_ACTION | False | False |
| tbl_Requisitions | FK_tR_requestor | requestor_user_id | auth | tbl_Users | user_id | NO_ACTION | NO_ACTION | False | False |

### Budget category expense types

| expense_type | total | active |
| --- | --- | --- |
| CAPEX | 3 | 2 |
| OPEX | 1 | 0 |

### Organisation function codes

| function_code | total |
| --- | --- |
| NULL | 134 |
| CON | 3 |
| FIN | 3 |
| HR | 3 |
| IT | 3 |

### Function or Flexible Workforce units

| org_code | org_name | function_code | is_active | active_primary_heads |
| --- | --- | --- | --- | --- |
| DAFZA_FIN | DAFZA Finance & Accounting | FIN | True | 0 |
| DAFZA_HR | DAFZA Human Resources | HR | True | 0 |
| DAFZA_IT_SEC | DAFZA Digital Security & IT | IT | True | 0 |
| DAFZA_PROC | DAFZA Procurement & Logistics | CON | True | 0 |
| DCC_FIN | DCC Finance & Accounting | FIN | False | 0 |
| DCC_HR | DCC Human Resources | HR | False | 0 |
| DCC_IT_SEC | DCC Digital Security & IT | IT | False | 0 |
| DCC_PROC | DCC Procurement & Logistics | CON | False | 0 |
| DSOA_FIN | DSOA Finance & Accounting | FIN | False | 0 |
| DSOA_HR | DSOA Human Resources | HR | False | 0 |
| DSOA_IT_SEC | DSOA Digital Security & IT | IT | False | 0 |
| DSOA_PROC | DSOA Procurement & Logistics | CON | False | 0 |

### Current fiscal year

| code | status | start_date | end_date |
| --- | --- | --- | --- |
| FY2026 | OPEN | 2026-01-01T00:00:00.000Z | 2026-12-31T00:00:00.000Z |

### Budget owners by unit and expense

| fiscal_year | org_code | expense_type | lines | assigned_lines | distinct_owners |
| --- | --- | --- | --- | --- | --- |
| FY2026 | DAFZA | CAPEX | 1 | 0 | 0 |

### Legacy vendor grades

| total |
| --- |
| 0 |

### Requisition positions columns

| name | data_type | is_nullable |
| --- | --- | --- |
| position_id | uniqueidentifier | False |
| requisition_id | uniqueidentifier | False |
| position_no | smallint | False |
| status | varchar | False |
| filled_on | date | True |
| line_id | uniqueidentifier | True |

### Position constraints

| name | type_desc |
| --- | --- |
| DF__tbl_Requi__statu__4119A21D | DEFAULT_CONSTRAINT |
| DF_tRP_id | DEFAULT_CONSTRAINT |
| FK_Pos_Line | FOREIGN_KEY_CONSTRAINT |
| FK_tRP_requisition | FOREIGN_KEY_CONSTRAINT |
| PK_tbl_Requisition_Positions | PRIMARY_KEY_CONSTRAINT |
| UQ_tbl_Requisition_Positions_no | UNIQUE_CONSTRAINT |

### Permissions

| permission_code | role_grants |
| --- | --- |
| APPROVAL_VIEW_ALL | 4 |
| REQUISITION_CREATE | 8 |
| REQUISITION_VIEW_ALL | 3 |

### Approval schema tables

| name |
| --- |
| tbl_Events |
| tbl_Instance_Steps |
| tbl_Instances |
| tbl_Outbox |
| tbl_Process_Bindings |
| tbl_Process_Definitions |
| tbl_Process_Versions |
| tbl_Step_Definitions |
| tbl_Subject_Types |
| tbl_Tasks |

### Approval bindings

| subject_type_code | process_code | priority | condition_json | is_active | effective_from | effective_to |
| --- | --- | --- | --- | --- | --- | --- |
| REQUISITION_LINE | TEST_SETTINGS_FLOW | -999 | {"field":"useTestFlow","op":"eq","value":true} | True | 2020-01-01T00:00:00.000Z | NULL |
| LEAVE_REQUEST | LEAVE_STANDARD | 100 | NULL | True | 2026-11-03T00:00:00.000Z | NULL |
| REQUISITION_LINE | REQ_LINE_STANDARD | 100 | NULL | True | 2026-10-19T00:00:00.000Z | NULL |

### Approval versions

| process_code | version_no | status | steps |
| --- | --- | --- | --- |
| LEAVE_STANDARD | 1 | PUBLISHED | 3 |
| REQ_LINE_STANDARD | 1 | PUBLISHED | 7 |
| TEST_SETTINGS_FLOW | 1 | RETIRED | 4 |
| TEST_SETTINGS_FLOW | 2 | PUBLISHED | 4 |

### Append-only trigger definition

| error_number |
| --- |
| 55611 |

FR0 items 3–11 are covered by the live result tables above. Procurement units carry `CON`. No matching Flexible Workforce unit appeared. HR, procurement and IT units returned zero effective active primary head assignments. The only active current-FY budget line is DAFZA CAPEX and has no owner. Owner identifiers and personal names were omitted. No route-specific requisition binding appeared.

## Behaviour tests

| Scenario | Result | Reason |
| --- | --- | --- |
| Contract route CAPEX / OUTSOURCE | NOT RUN | Requires DML. FX0 is read-only on the live database. |
| Duration 0, 121, 1 and 120 | NOT RUN | Requires DML. FX0 is read-only on the live database. |
| Cost Basis funding hint X | NOT RUN | Requires DML. FX0 is read-only on the live database. |
| Duplicate request master name | NOT RUN | Requires DML. FX0 is read-only on the live database. |
| Unknown and seeded values for each of the six line codes | NOT RUN | Requires DML. FX0 is read-only on the live database. |
| Unknown job family and NULL | NOT RUN | Requires DML. FX0 is read-only on the live database. |
| Unknown designation, category and deployment IDs | NOT RUN | Requires DML. FX0 is read-only on the live database. |
| OK advice without route and FAILED advice without error | NOT RUN | Requires DML. FX0 is read-only on the live database. |
| Score without rank and rank without score | NOT RUN | Requires DML. FX0 is read-only on the live database. |
| FOLLOW_ADVICE without recommendation | NOT RUN | Requires DML. FX0 is read-only on the live database. |
| Route choice UPDATE and DELETE | NOT RUN | Requires DML. FX0 is read-only on the live database. |
| Wizard steps 0, 9, 1 and 8 | NOT RUN | Requires DML. FX0 is read-only on the live database. |
| Invalid header advice decision | NOT RUN | Requires DML. FX0 is read-only on the live database. |
| Header deletion cascades to line and advice | NOT RUN | Requires DML. FX0 is read-only on the live database. |

No fixture INSERTs ran. Trigger text contains 55611. That inspection does not exercise UPDATE or DELETE.

## Impact table

One row per file and matched symbol family. Multiple line numbers identify each occurrence found by the scan. Historical migrations and unrelated flows remain historical or out of scope.
| File and lines | Symbol family | What must change | Prompt |
| --- | --- | --- | --- |
| oms-backend/src/modules/requisition/list/list.repository.ts:620,781,813,1345 | Role text and examples | Use designation selection and remove example entry points. | FX1 |
| oms-backend/src/modules/requisition/request-flow/advice/advice.service.ts:123,136,137,253,255,453,454 | Factor API and options | Replace generic factor payloads and brain codes with revision 1 master keys. | FX1 |
| oms-backend/src/modules/requisition/request-flow/advice/advice.service.ts:131,248,448 | Role text and examples | Use designation selection and remove example entry points. | FX1 |
| oms-backend/src/modules/requisition/request-flow/advice/prompt-builder.ts:77,79,103,105,125,132,138,139,141 | Factor API and options | Replace generic factor payloads and brain codes with revision 1 master keys. | FX1 |
| oms-backend/src/modules/requisition/request-flow/advice/prompt-builder.ts:84,98,128,151 | Role text and examples | Use designation selection and remove example entry points. | FX1 |
| oms-backend/src/modules/requisition/request-flow/advice/tests/advice.integration.spec.ts:88 | Legacy SQL tables | Replace old factor-table access with six masters and line columns. | FX3 |
| oms-backend/src/modules/requisition/request-flow/advice/tests/advice.integration.spec.ts:125,126,127,128,129,130,131,132,133,586 | Factor API and options | Replace generic factor payloads and brain codes with revision 1 master keys. | FX3 |
| oms-backend/src/modules/requisition/request-flow/advice/tests/advice.integration.spec.ts:125,126,127,128,129,130,131,132,133,586 | Answer provenance | Remove persisted USER/EXTRACTED factor source. Check revised suggestion behaviour. | FX3 |
| oms-backend/src/modules/requisition/request-flow/advice/tests/advice.integration.spec.ts:108,120 | Role text and examples | Use designation selection and remove example entry points. | FX3 |
| oms-backend/src/modules/requisition/request-flow/brief/brief-reader.ts:54,63,75,77,79,81,99,101,103,105,117,152,155,156,158,162,163,167,169,171,175,176,234,235 | Factor API and options | Replace generic factor payloads and brain codes with revision 1 master keys. | FX1 |
| oms-backend/src/modules/requisition/request-flow/brief/cost-estimate.ts:58,66,67,83,84,85,86,103,104 | Salary band | Resolve the designation/category/deployment grade combination under R11. | FX1 |
| oms-backend/src/modules/requisition/request-flow/request-flow.controller.ts:182 | Legacy SQL tables | Replace old factor-table access with six masters and line columns. | FX1 |
| oms-backend/src/modules/requisition/request-flow/request-flow.controller.ts:221 | Factor API and options | Replace generic factor payloads and brain codes with revision 1 master keys. | FX1 |
| oms-backend/src/modules/requisition/request-flow/request-flow.controller.ts:111,226 | Answer provenance | Remove persisted USER/EXTRACTED factor source. Check revised suggestion behaviour. | FX1 |
| oms-backend/src/modules/requisition/request-flow/request-flow.controller.ts:115 | Role text and examples | Use designation selection and remove example entry points. | FX1 |
| oms-backend/src/modules/requisition/request-flow/request-flow.dto.ts:54,55,58,83,84,168,171,265,268,277,282,321 | Factor API and options | Replace generic factor payloads and brain codes with revision 1 master keys. | FX1 |
| oms-backend/src/modules/requisition/request-flow/request-flow.dto.ts:166,178,179,281,286 | Answer provenance | Remove persisted USER/EXTRACTED factor source. Check revised suggestion behaviour. | FX1 |
| oms-backend/src/modules/requisition/request-flow/request-flow.dto.ts:155,303,341,353 | Role text and examples | Use designation selection and remove example entry points. | FX1 |
| oms-backend/src/modules/requisition/request-flow/request-flow.repository.ts:76,77,133,154,168,292,323,398,399,400,429,537,544,593,1167 | Legacy SQL tables | Replace old factor-table access with six masters and line columns. | FX1 |
| oms-backend/src/modules/requisition/request-flow/request-flow.repository.ts:62,68,87,88,89,99,100,101,102,119,124,125,139,140,159,173,275,381,390,393,407,410,419,422,423,425,428,432,435,456,457,493,496,498,533,540,542,556,557,1160,1163,1164,1168 | Factor API and options | Replace generic factor payloads and brain codes with revision 1 master keys. | FX1 |
| oms-backend/src/modules/requisition/request-flow/request-flow.repository.ts:413,458,558 | Answer provenance | Remove persisted USER/EXTRACTED factor source. Check revised suggestion behaviour. | FX1 |
| oms-backend/src/modules/requisition/request-flow/request-flow.repository.ts:154,158,168 | Salary band | Resolve the designation/category/deployment grade combination under R11. | FX1 |
| oms-backend/src/modules/requisition/request-flow/request-flow.repository.ts:228,258,450,521,522,957 | Role text and examples | Use designation selection and remove example entry points. | FX1 |
| oms-backend/src/modules/requisition/request-flow/request-flow.repository.ts:238,443,469,512 | Work location | Audit derivation from answer values and use deployment master under revision 1. | FX1 |
| oms-backend/src/modules/requisition/request-flow/request-flow.service.ts:120,122,244,394,404,405,406,426,428,432,434,436,438,580,582,583,588,773,775,779,780,791,802,804,805,808,809,1230,1231,1274,1277,1281,1284,1295,1298,1391,1392,1408,1461,1467,1468,1469,1650,1651,1694,1697,1701,1704,1715,1718,1797,1798,1814,1898,1904,1905,1906,2162,2164,2165,2170 | Factor API and options | Replace generic factor payloads and brain codes with revision 1 master keys. | FX1 |
| oms-backend/src/modules/requisition/request-flow/request-flow.service.ts:117,119,122,428,1284,1704 | Salary band | Resolve the designation/category/deployment grade combination under R11. | FX1 |
| oms-backend/src/modules/requisition/request-flow/request-flow.service.ts:111,113,411,504,601,702,738,742,748,1225,1415,1474,1645,1821,1911,2183 | Role text and examples | Use designation selection and remove example entry points. | FX1 |
| oms-backend/src/modules/requisition/request-flow/request-flow.types.ts:2,3,14,74,75,117,120 | Factor API and options | Replace generic factor payloads and brain codes with revision 1 master keys. | FX1 |
| oms-backend/src/modules/requisition/request-flow/request-flow.types.ts:73,80,123 | Answer provenance | Remove persisted USER/EXTRACTED factor source. Check revised suggestion behaviour. | FX1 |
| oms-backend/src/modules/requisition/request-flow/request-flow.types.ts:95,132 | Role text and examples | Use designation selection and remove example entry points. | FX1 |
| oms-backend/src/modules/requisition/request-flow/tests/request-flow-db.integration.spec.ts:138,151,185,200,317,418,513,523,563 | Legacy SQL tables | Replace old factor-table access with six masters and line columns. | FX3 |
| oms-backend/src/modules/requisition/request-flow/tests/request-flow-db.integration.spec.ts:84,87,90,93,309,355,356,357,383,384,385,388,389,402,412,480,506,537,544,551 | Factor API and options | Replace generic factor payloads and brain codes with revision 1 master keys. | FX3 |
| oms-backend/src/modules/requisition/request-flow/tests/request-flow-db.integration.spec.ts:341,355,356,357,386,390,402,412,506,537,551 | Answer provenance | Remove persisted USER/EXTRACTED factor source. Check revised suggestion behaviour. | FX3 |
| oms-backend/src/modules/requisition/request-flow/tests/request-flow-db.integration.spec.ts:123,124,125,126,138,151,164,185,200,215 | Salary band | Resolve the designation/category/deployment grade combination under R11. | FX3 |
| oms-backend/src/modules/requisition/request-flow/tests/request-flow-db.integration.spec.ts:350,368,434,446,476,479,487,493 | Role text and examples | Use designation selection and remove example entry points. | FX3 |
| oms-backend/src/modules/requisition/request-flow/tests/request-flow-db.integration.spec.ts:375,377,380 | Work location | Audit derivation from answer values and use deployment master under revision 1. | FX3 |
| oms-backend/src/modules/requisition/request-flow/tests/request-flow-submit.integration.spec.ts:280,319,322,695,815,843 | Legacy SQL tables | Replace old factor-table access with six masters and line columns. | FX3 |
| oms-backend/src/modules/requisition/request-flow/tests/request-flow-submit.integration.spec.ts:317,322,347,348,349,350,351,352,353,354,358,654,655,656,657,658,659,660,661,815,843,892 | Factor API and options | Replace generic factor payloads and brain codes with revision 1 master keys. | FX3 |
| oms-backend/src/modules/requisition/request-flow/tests/request-flow-submit.integration.spec.ts:347,348,349,350,351,352,353,354,358,654,655,656,657,658,659,660,661,892 | Answer provenance | Remove persisted USER/EXTRACTED factor source. Check revised suggestion behaviour. | FX3 |
| oms-backend/src/modules/requisition/request-flow/tests/request-flow-submit.integration.spec.ts:317,319,692,693,695 | Salary band | Resolve the designation/category/deployment grade combination under R11. | FX3 |
| oms-backend/src/modules/requisition/request-flow/tests/request-flow-submit.integration.spec.ts:328,339,366,649 | Role text and examples | Use designation selection and remove example entry points. | FX3 |
| oms-backend/src/modules/requisition/request-flow/tests/request-flow.spec.ts:17,19,20,30,31,41,42,53,54,64,66,67,77,78,89,90,100,101,110,112,113,124,125,135,136,146,147,158,159,169,170,181,182,192,193,203,204,215,216,226,227,237,238,248,249,261,262,273,274,285,286,296,297,308,309,319,320,330,331,341,342,353,354,364,365,375,376,387,388,399,400,410,411,423,424,434,435,445,446,457,458,470,471,481,482,492,493,512,517,518,545,554,563,571,823,824,828,829,841,842,846 | Factor API and options | Replace generic factor payloads and brain codes with revision 1 master keys. | FX3 |
| oms-backend/src/modules/requisition/request-flow/tests/request-flow.spec.ts:820,821,822,825,830,833,834 | Answer provenance | Remove persisted USER/EXTRACTED factor source. Check revised suggestion behaviour. | FX3 |
| oms-prod-dev/components/request-flow/AdviceScreen.tsx:179 | Factor API and options | Replace generic factor payloads and brain codes with revision 1 master keys. | FX2 |
| oms-prod-dev/components/request-flow/StartPage.tsx:172 | Role text and examples | Use designation selection and remove example entry points. | FX2 |
| oms-prod-dev/components/request-flow/StepCards.tsx:4,8,16,25,26,27,35,36,40,46,47,51,52,72,76,82,86,89,96,100,120,128 | Factor API and options | Replace generic factor payloads and brain codes with revision 1 master keys. | FX2 |
| oms-prod-dev/components/request-flow/StepCards.tsx:9,77,117,118,120 | Answer provenance | Remove persisted USER/EXTRACTED factor source. Check revised suggestion behaviour. | FX2 |
| oms-prod-dev/components/request-flow/StepNeed.tsx:95,96,98,99,100,232,236,237,251 | Factor API and options | Replace generic factor payloads and brain codes with revision 1 master keys. | FX2 |
| oms-prod-dev/components/request-flow/StepNeed.tsx:4,50,74 | Answer provenance | Remove persisted USER/EXTRACTED factor source. Check revised suggestion behaviour. | FX2 |
| oms-prod-dev/components/request-flow/StepNeed.tsx:8,37,54,80,92,122,156,164,197,202,203,207 | Role text and examples | Use designation selection and remove example entry points. | FX2 |
| oms-prod-dev/components/request-flow/StepReview.tsx:8,44,45,47,48,49,166,167,168 | Factor API and options | Replace generic factor payloads and brain codes with revision 1 master keys. | FX2 |
| oms-prod-dev/components/request-flow/StepReview.tsx:9 | Answer provenance | Remove persisted USER/EXTRACTED factor source. Check revised suggestion behaviour. | FX2 |
| oms-prod-dev/components/request-flow/StepReview.tsx:13,29,54,135 | Role text and examples | Use designation selection and remove example entry points. | FX2 |
| oms-prod-dev/components/request-flow/Wizard.tsx:52,54,121,123,124,194,195,196,261,264,265,274,278,279,304,308,313,324,325,326,327,328,329,333,434,436,438,449,450,451 | Factor API and options | Replace generic factor payloads and brain codes with revision 1 master keys. | FX2 |
| oms-prod-dev/components/request-flow/Wizard.tsx:15,54,83,121,175,266,272,274,280 | Answer provenance | Remove persisted USER/EXTRACTED factor source. Check revised suggestion behaviour. | FX2 |
| oms-prod-dev/components/request-flow/Wizard.tsx:45,79,80,116,205,258,290,292,294,356,373,377,443,455,573,582,605 | Role text and examples | Use designation selection and remove example entry points. | FX2 |
| oms-prod-dev/docs/REQUISITION-API-CONTRACT.md:184 | Work location | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/REQUISITION-E2E-DRAFT-TO-HR.md:365 | Answer provenance | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/REQUISITION-FLOW-V2-PROMPTS.md:89,114 | Legacy SQL tables | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/REQUISITION-FLOW-V2-PROMPTS.md:114,136,177,201 | Factor API and options | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/REQUISITION-FLOW-V2-PROMPTS.md:114 | Answer provenance | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/REQUISITION-FLOW-V2-PROMPTS.md:89,114,136 | Salary band | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/REQUISITION-FLOW-V2-PROMPTS.md:114,206,226 | Role text and examples | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/REQUISITION-FLOW-V2-PROMPTS.md:114,136 | Work location | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/REQUISITION-FLOW-V2-PROMPTS.md:114 | Append-only error | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/REQUISITION-FLOW-V2-SPEC.md:22,433 | Legacy SQL tables | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/REQUISITION-FLOW-V2-SPEC.md:23,25,433 | Salary band | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/REQUISITION-FLOW-V2-SPEC.md:12,141,651,827 | Role text and examples | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/REQUISITION-FLOW-V2-SPEC.md:461,854 | Work location | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/REQUISITION-REBUILD-UI.md:974,1828 | Work location | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/reports/FR0-report.md:44,45,46,47,135,203 | Legacy SQL tables | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/reports/FR0-report.md:227 | Factor API and options | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/reports/FR0-report.md:46,135,203 | Salary band | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/reports/FR1-report.md:73,74,75,76,94,95,96,97,98,99,100,218 | Legacy SQL tables | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/reports/FR1-report.md:23,28,132,169,170,177,189 | Factor API and options | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/reports/FR1-report.md:23,75,96,97,98,129,155,171 | Salary band | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/reports/FR1-report.md:32,183,184 | Append-only error | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/reports/FR3-report.md:32,51 | Legacy SQL tables | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/reports/FR3-report.md:51 | Factor API and options | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/reports/FR3-report.md:44,48,51,136,137,202,203,204 | Salary band | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/reports/FR4-report.md:25,26,33 | Legacy SQL tables | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/reports/FR4-report.md:18,25,26,27,33,39,45,70,124,126,128,130 | Factor API and options | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/reports/FR4-report.md:126 | Answer provenance | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/reports/FR4-report.md:23,38,44 | Role text and examples | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/reports/FR4-report.md:27 | Work location | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/reports/FR7-report.md:15,72,74 | Legacy SQL tables | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/reports/FR7-report.md:38,39,67 | Factor API and options | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/reports/FR7-report.md:76 | Answer provenance | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/reports/FR7-report.md:38,69 | Role text and examples | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/requisition-backend-handoff.md:130 | Work location | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/requisition-flow-01-tables.sql:81,82,83,84,158,163,178,184,197,202,204,210,223,285,290,302,306,440,441 | Legacy SQL tables | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/requisition-flow-01-tables.sql:181,212,221,457 | Factor API and options | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/requisition-flow-01-tables.sql:287,295,303 | Answer provenance | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/requisition-flow-01-tables.sql:9,83,204,210,212,220,221,222,224,225,226,440 | Salary band | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/requisition-flow-02-masters-change.sql:33,34,35,36,55,56,57,58,103,104,105,106,200,202,203,204,205 | Legacy SQL tables | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/requisition-flow-02-masters-change.sql:11,26,34,56,104,203 | Salary band | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/requisition-flow-02-seed-views.sql:11,12,13,33,34,48,49,50,53,96,98,111,114,121,176,179,182,185,227,261,262,263,266,267 | Legacy SQL tables | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/requisition-flow-02-seed-views.sql:101,102,103,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,183,217,218,219 | Factor API and options | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/requisition-flow-02-seed-views.sql:13,33,50,179,182,185,263 | Salary band | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/requisition-flow-02-seed-views.sql:210 | Role text and examples | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/requisition-flow-02-seed-views.sql:41,196 | Append-only error | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/requisition-flow-03-seed-views.sql:84,85 | Legacy SQL tables | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/requisition-flow-03-seed-views.sql:235 | Role text and examples | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/requisition-v4-discovery.md:45 | Answer provenance | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/requisition-v4-discovery.md:83 | Work location | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/sql/request-flow-readiness.sql:24,26,28,30 | Legacy SQL tables | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/docs/sql/request-flow-readiness.sql:28 | Salary band | Historical or spec reference. Reconcile active documentation where required and preserve user-managed SQL. | Reference |
| oms-prod-dev/e2e/request-flow-wizard.spec.ts:184,394,406,422,446 | Legacy SQL tables | Replace old factor-table access with six masters and line columns. | FX3 |
| oms-prod-dev/e2e/request-flow-wizard.spec.ts:153,305,309,322,325,344,345,358,361,383,387,389,396,408,433,434,467,468,636,637 | Factor API and options | Replace generic factor payloads and brain codes with revision 1 master keys. | FX3 |
| oms-prod-dev/e2e/request-flow-wizard.spec.ts:226,228,232,235,534 | Role text and examples | Use designation selection and remove example entry points. | FX3 |
| oms-prod-dev/lib/request-flow/api.ts:58,62,82 | Role text and examples | Use designation selection and remove example entry points. | FX2 |
| oms-prod-dev/lib/request-flow/types.ts:22,23,32,38,64,65,88,89,130,131 | Factor API and options | Replace generic factor payloads and brain codes with revision 1 master keys. | FX2 |
| oms-prod-dev/lib/request-flow/types.ts:66,91,129,140,141 | Answer provenance | Remove persisted USER/EXTRACTED factor source. Check revised suggestion behaviour. | FX2 |
| oms-prod-dev/lib/request-flow/types.ts:72,101,147 | Role text and examples | Use designation selection and remove example entry points. | FX2 |

Coverage files include backend `request-flow.spec.ts`, `request-flow-db.integration.spec.ts`, `request-flow-submit.integration.spec.ts`, advice `advice.spec.ts` and `normaliser.spec.ts`, plus frontend `e2e/request-flow-wizard.spec.ts`. The impact table marks matching test call sites.

## Carry-over table

| Report | Outstanding item | Disposition |
| --- | --- | --- |
| FR0 | Missing Job Family and line column | Resolved by live schema and revision 1. |
| FR0 | PROC vs CON | Needs confirmation of CON in routing. |
| FR0 | Missing effective function heads | Needs operational assignments. |
| FR0 | No Flexible Workforce unit/head | Needs owner and unit decision. |
| FR0 | No active OPEX category or budget owner | Needs operational budget setup. |
| FR0 | Empty vendor grades | Resolved by R11 source change. FX1 uses grade benefits and master grades. |
| FR0 | Frontend directory mismatch | FX2 uses existing App Router paths. |
| FR0 | Post-submit endpoints missing | Controller now declares revision, resubmit and withdraw. FX3 verifies revised behaviour. |
| FR0 | Missing advisor configuration and absent older E2E coverage | FX3 needs test provider and permitted fixtures. Real provider configuration remains an operational decision. |
| FR1 | Job Family prerequisite added to rehearsal | Live Job Family and required line FK pass readiness. The generic factor schema is superseded. |
| FR2 / FR6 | Report unavailable in either report directory | No historical test result inferred. |
| FR3 / FR4 | No differences or open questions reported | FX1 updates generic catalog, bands, brief, draft and validation. FX3 replaces old persistence assertions. |
| FR5 | Score/rank and advice outcome constraints; UUID normalization | Retain the invariants in FX1. FX3 verifies the revised input path. |
| FR7 | No differences reported | FX2 replaces example chips, free role and factor cards. FX3 rechecks wizard and responsive evidence. |
| FR8 | Advice POST 200 mismatch | FX1 checks the HTTP status contract. |
| FR8 | Unresolved error step and unit | FX1 needs a source for both fields and consistent API shape. |
| FR8 | Success URL prefix | Resolved by the existing /app/requests/{id} route and S6. |
| FR8 | In-process stub and Playwright host | FX3 needs a test host with stub access. |
| FR8 | A2, A3, A4, A15, A16, A17, U2, U3, U4 and screenshots NOT RUN | FX3. Existing tests cannot provide this evidence against the live target without prohibited writes or a test host. |

Historical results below are report claims. They were not rerun on the live target. A provider stub can coexist with real database evidence. Pure unit tests are counted separately from database mocks when evidence permits.
| Report | Reported pass coverage | Real DB | Without DB or MOCKED | Evidence caveat |
| --- | --- | --- | --- | --- |
| FR3 | Unit suite and INT1–INT8 | 8 | 16 | Unit suite includes mocked repositories and pure helper checks. |
| FR4 | Combined unit and DB integration run | 19 | 22 | Split from 19 integration and 22 unit cases in the two suites. |
| FR5 | A1–A20, optional provider smoke, eight normaliser cases | 20 | 8 | A1–A20 use a real DB and stub provider. Optional smoke appeared passed but is conditional. Its provider execution is unverified and counted separately. |
| FR7 | U1, W1–W12 and screenshot scenario | 14 | 0 | All exercised the live local stack. Only some cases query SQL directly. |
| FR8 | Lint and diff checks | 0 | 0 | Checks are not feature tests. |
| Total | 108 reported test passes across available reports | 61 | 46 | One conditional optional smoke remains unclassified. No FR2 or FR6 report was available. |

## Type check

| Checkout | Baseline commit | Baseline diagnostics | Current before | Current after |
| --- | --- | --- | --- | --- |
| oms-backend | c1471c3 | 138 | 179 | 179 |
| oms-prod-dev | 7818f3e | 460 | 461 | 461 |

Command: `./node_modules/.bin/tsc --noEmit --incremental false`. Baselines are each checkout’s parent of its FR7 commit. The detached worktrees used installed dependencies from the corresponding checkout and were removed after compilation. Type check exits were 2. The lists below cover files touched by the identifiable FR commits and saved requisition-flow changes.
| File | Count | Current diagnostics |
| --- | --- | --- |
| oms-backend/src/modules/authorization/users/users.controller.spec.ts | 1 | 129,7 error TS2559: Type '{ email: string; }' has no properties in common with type 'UpdateUserDto'. |
| oms-backend/src/modules/employees/create/employee-create.t1-t14.spec.ts | 3 | 165,11 error TS2322: Type 'unknown' is not assignable to type 'string &#124; undefined'.<br>174,11 error TS2322: Type 'unknown' is not assignable to type 'string &#124; undefined'.<br>452,5 error TS2740: Type '{ previousNationality: string; regionOfBirth: string; firstPointOfEntry: string; otherNotes: string; reviewed: true; }' is missing the following properties from type '{ previousNationality: string &#124; null; regionOfBirth: string &#124; null; firstPointOfEntry: string &#124; null; dateOfDeath: string &#124; null; dateOfChange: string &#124; null; reasonForChange: string &#124; null; ... 10 more ...; reviewed: boolean; }': dateOfDeath, dateOfChange, reasonForChange, adPath, and 8 more. |
| oms-backend/src/modules/employees/documents/registry/document-type.service.spec.ts | 17 | 19,50 error TS2345: Argument of type '{ type_id: string; type_code: string; is_active: boolean; }[]' is not assignable to parameter of type 'never'.<br>31,50 error TS2345: Argument of type '{ type_id: string; type_code: string; is_active: boolean; }[]' is not assignable to parameter of type 'never'.<br>47,50 error TS2345: Argument of type '{ type_id: string; type_code: string; display_name: string; }[]' is not assignable to parameter of type 'never'.<br>54,50 error TS2345: Argument of type 'never[]' is not assignable to parameter of type 'never'.<br>61,50 error TS2345: Argument of type '{ type_id: string; type_code: string; }[]' is not assignable to parameter of type 'never'.<br>70,50 error TS2345: Argument of type '{ type_id: string; }[]' is not assignable to parameter of type 'never'.<br>89,32 error TS2345: Argument of type 'never[]' is not assignable to parameter of type 'never'.<br>90,32 error TS2345: Argument of type 'never[]' is not assignable to parameter of type 'never'.<br>91,32 error TS2345: Argument of type '{ type_id: string; type_code: string; folder_slug: string; is_system: boolean; }[]' is not assignable to parameter of type 'never'.<br>120,32 error TS2345: Argument of type '{ type_id: string; type_code: string; folder_slug: string; }[]' is not assignable to parameter of type 'never'.<br>127,32 error TS2345: Argument of type '{ doc_count: number; }[]' is not assignable to parameter of type 'never'.<br>138,32 error TS2345: Argument of type '{ type_id: string; type_code: string; folder_slug: string; warn_days: number; }[]' is not assignable to parameter of type 'never'.<br>146,32 error TS2345: Argument of type '{ type_id: string; type_code: string; folder_slug: string; warn_days: number; }[]' is not assignable to parameter of type 'never'.<br>165,50 error TS2345: Argument of type '{ type_id: string; type_code: string; is_system: boolean; }[]' is not assignable to parameter of type 'never'.<br>178,32 error TS2345: Argument of type '{ type_id: string; type_code: string; is_system: boolean; }[]' is not assignable to parameter of type 'never'.<br>185,32 error TS2345: Argument of type '{ doc_count: number; }[]' is not assignable to parameter of type 'never'.<br>186,32 error TS2345: Argument of type 'never[]' is not assignable to parameter of type 'never'. |
| oms-prod-dev/components/request-flow/StepNeed.tsx | 2 | 100,31 error TS2339: Property 'optionName' does not exist on type 'FactorOption'.<br>243,79 error TS18048: 'sug.matchedKeywords' is possibly 'undefined'. |

## Test hosting

- Frontend config is `oms-prod-dev/playwright.config.ts` using `@playwright/test`, Chromium with the Chrome channel, one worker, and `http://localhost:3000`. The webServer block runs `npm run dev`, reuses an existing server, and allows 120 seconds to start.
- Playwright does not start NestJS. The wizard suite logs in to the independently started API on port 4000. The backend development script is `npm run start:dev` (`nest start --watch`). The Next proxy uses `BACKEND_BASE_URL`.
- Backend unit tests use `npm test` (Jest). API E2E uses `npm run test:e2e` and `test/jest-e2e.json`. Frontend unit and UI scripts are invoked as `npx vitest run` and `npx playwright test`. There is no package script for those frontend test runners.
- Request pages live under `oms-prod-dev/app/app/requests/`, serving `/app/requests`, `/app/requests/start`, `/app/requests/routes`, `/app/requests/new`, `/app/requests/{id}`, `/app/requests/{id}/edit` and `/app/requests/{id}/advice`.
- Environment names: `E2E_ADMIN_USER`, `E2E_ADMIN_PASSWORD`, `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE`, `DB_ENCRYPT`, `DB_TRUST_CERT`, `ADVICE_API_KEY`.

## Commands and test results

| Command | Result |
| --- | --- |
| `DB_DATABASE=DIEZ-BUILD-DB node /tmp/fx0-readiness-run.cjs` | Exit 0. 49 rows including DB_NAME(), 48 PASS. |
| `DB_DATABASE=DIEZ-BUILD-DB node /tmp/fx0-audit-run.cjs /tmp/fx0-audit.sql` | Exit 0. 269 rows including column-discovery metadata. |
| `DB_DATABASE=DIEZ-BUILD-DB node /tmp/fx0-audit-run.cjs /tmp/fx0-audit-extra.sql` | Exit 0. 18 rows including permissions, bindings, positions and trigger definition. |
| `tsc --noEmit --incremental false` | Exit 2 in both baselines and both current checkouts. Counts above. |
| Requisition behaviour and earlier write-dependent tests | NOT RUN. Live read-only restriction. |
| `git diff --cached --check` | Exit 0 before commit. |

## Differences

- The spec expects procurement resolution via `PROC`. The database uses `CON` for the procurement units.
- Route-specific approval bindings, effective function heads and budget owners required for successful routing were absent.
- Contract routes have tagline and description fields. The request masters have hint and keywords. The task refers to hint and keywords for all seven tables.
- The task asks for rollback-based DML tests and also makes FX0 read-only. This run observed the read-only restriction and recorded the tests as NOT RUN.
- The workspace-root spec is an earlier draft. The tracked frontend checkout carries the requested revision 1. The existing readiness query was reused without edits.

## Spec or SQL changes needed

1. Confirm `CON` as the procurement resolver code and reconcile the spec’s example.
2. Confirm where the route-specific bindings, function heads, budget owners and Flexible Workforce assignment will be provisioned. Current live data cannot verify successful routing.
3. Confirm the salary period and proposed seed labels, hints and keywords.
4. Designate a permitted isolated target or test fixture scope for transaction-based constraint tests and the Playwright provider stub.

## Open questions

See the four items above and the FR8 test-hosting and unresolved-error carry-over.

## Safe to proceed to FX1: yes for schema-dependent backend work

All specified readiness checks passed on the live database. The approval-resolution and test-hosting items remain open. Constraint behaviour and end-to-end submission have no fresh execution evidence.

## Files and commit

This commit updates `docs/reports/FX0-report.md` and adds `docs/reports/tsc-baseline-backend.txt` and `docs/reports/tsc-baseline-frontend.txt`. The existing readiness query remains at `docs/sql/request-flow-readiness.sql`. No code, schema or data changed.

Find the containing commit with `git log -1 --format=%H -- docs/reports/FX0-report.md`. The workspace-root copy records the literal hash.
