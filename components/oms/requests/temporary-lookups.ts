/**
 * Temporary Lookups for Resource Requisitions
 * 
 * Central registry for lookups needed across resource requisition workflows
 * that do not currently have a dedicated platform master table or service.
 * Listed in the project audit per GROUND RULES.
 */

export interface LookupItem {
  id: string;
  code: string;
  name: string;
  description?: string;
  group?: string;
  isActive?: boolean;
}

// ============================================================================
// 1. Job Titles (Common Corporate & Technical Roles)
// ============================================================================
export const TEMPORARY_JOB_TITLES: LookupItem[] = [
  {
    id: "jt-001",
    code: "ORACLE_HCM_CONSULTANT",
    name: "Oracle HCM Functional Consultant",
    description: "Core HR, Workforce Management & Compensation specialist",
    group: "Enterprise Applications",
  },
  {
    id: "jt-002",
    code: "CLOUD_SOL_ARCH",
    name: "Senior Cloud Solutions Architect",
    description: "AWS / Azure cloud infrastructure and security topology design",
    group: "Cloud & Infrastructure",
  },
  {
    id: "jt-003",
    code: "CYBER_DEF_ENG",
    name: "Principal Cyber Defense Engineer",
    description: "SOC detection, threat hunting, and perimeter hardening",
    group: "Cybersecurity",
  },
  {
    id: "jt-004",
    code: "FULLSTACK_LEAD",
    name: "Full Stack Technical Lead",
    description: "Next.js, Node.js, enterprise microservices architecture",
    group: "Software Engineering",
  },
  {
    id: "jt-005",
    code: "DEVOPS_INFRA_LEAD",
    name: "DevOps & Infrastructure Lead",
    description: "Kubernetes, CI/CD pipelines, and zero-downtime deployment automation",
    group: "Cloud & Infrastructure",
  },
  {
    id: "jt-006",
    code: "DATA_PLATFORM_ENG",
    name: "Enterprise Data Platform Engineer",
    description: "Data lakes, ETL orchestration, and analytics engineering",
    group: "Data & AI",
  },
  {
    id: "jt-007",
    code: "IT_PMO_MANAGER",
    name: "Lead IT PMO Project Manager",
    description: "Strategic milestone tracking, stakeholder governance, and vendor delivery",
    group: "Project & Program Management",
  },
  {
    id: "jt-008",
    code: "SAP_FIN_SPECIALIST",
    name: "Senior SAP Financials Specialist",
    description: "FICO integration, ledger management, and procurement linkage",
    group: "Enterprise Applications",
  },
  {
    id: "jt-009",
    code: "AI_ML_ENGINEER",
    name: "AI & Machine Learning Engineer",
    description: "LLM fine-tuning, retrieval systems, and predictive workflows",
    group: "Data & AI",
  },
  {
    id: "jt-010",
    code: "SYS_INT_ANALYST",
    name: "Business Systems Integration Analyst",
    description: "API mapping, business process modeling, and integration architecture",
    group: "Enterprise Applications",
  },
  {
    id: "jt-011",
    code: "HR_OPERATIONS_LEAD",
    name: "HR Operations & People Systems Lead",
    description: "Talent acquisition workflows, employee lifecycle automation",
    group: "Human Resources",
  },
  {
    id: "jt-012",
    code: "PROCUREMENT_CONTRACT_SPEC",
    name: "Procurement & Sourcing Specialist",
    description: "Rate card negotiation, vendor RFP execution, and contract SLA governance",
    group: "Procurement",
  },
];

// ============================================================================
// 2. Job Categories
// ============================================================================
export const TEMPORARY_CATEGORIES: LookupItem[] = [
  {
    id: "cat-tech",
    code: "TECHNOLOGY",
    name: "Technology & Digital",
    description: "Software engineering, infrastructure, cloud, and digital services",
  },
  {
    id: "cat-cyber",
    code: "CYBERSECURITY",
    name: "Cybersecurity & Risk",
    description: "Information security, compliance, SOC operations, and audit",
  },
  {
    id: "cat-hr",
    code: "HUMAN_RESOURCES",
    name: "Human Capital & Talent",
    description: "People operations, talent acquisition, and workforce management",
  },
  {
    id: "cat-finance",
    code: "FINANCE_ACCOUNTING",
    name: "Finance & Accounting",
    description: "Treasury, budget control, accounts, and financial analysis",
  },
  {
    id: "cat-procurement",
    code: "PROCUREMENT_SUPPLY",
    name: "Procurement & Supply Chain",
    description: "Strategic sourcing, vendor onboarding, and contract governance",
  },
  {
    id: "cat-corp",
    code: "CORP_STRATEGY",
    name: "Corporate Strategy & PMO",
    description: "Transformation offices, program management, and executive reporting",
  },
  {
    id: "cat-operations",
    code: "OPERATIONS",
    name: "Business Operations",
    description: "Free zone customer operations, licensing, and facility services",
  },
];

// ============================================================================
// 3. Role Types
// ============================================================================
export const TEMPORARY_ROLE_TYPES: LookupItem[] = [
  {
    id: "rt-tm",
    code: "TIME_MATERIALS",
    name: "Time & Materials",
    description: "Hourly or monthly billed based on verified timesheets against approved rate cards",
  },
  {
    id: "rt-staff-aug",
    code: "STAFF_AUGMENTATION",
    name: "Staff Augmentation",
    description: "Dedicated full-time outsourced resource working directly under DIEZ management",
  },
  {
    id: "rt-contract",
    code: "FULL_TIME_CONTRACT",
    name: "Full-Time Fixed Contract",
    description: "Direct contractual engagement with specified term and deliverables",
  },
  {
    id: "rt-sow",
    code: "STATEMENT_OF_WORK",
    name: "Statement of Work (Deliverables-based)",
    description: "Milestone-driven vendor team or individual tied to project sign-offs",
  },
];

// ============================================================================
// 4. Experience Levels
// ============================================================================
export const TEMPORARY_EXPERIENCE_LEVELS: LookupItem[] = [
  {
    id: "exp-entry",
    code: "JUNIOR",
    name: "Junior (1 to 3 years)",
    description: "Entry-level professional with foundational domain knowledge",
  },
  {
    id: "exp-mid",
    code: "MID_LEVEL",
    name: "Mid-level (3 to 6 years)",
    description: "Independent practitioner capable of handling standard operational responsibilities",
  },
  {
    id: "exp-senior",
    code: "SENIOR",
    name: "Senior (6 to 10 years)",
    description: "Experienced specialist with demonstrated autonomy, mentoring, and technical depth",
  },
  {
    id: "exp-lead",
    code: "LEAD_PRINCIPAL",
    name: "Lead / Principal (10+ years)",
    description: "High-level domain authority, solution architect, or strategic delivery leader",
  },
  {
    id: "exp-exec",
    code: "EXECUTIVE_SME",
    name: "Executive SME (15+ years)",
    description: "Recognized industry expert for high-impact advisory and enterprise transformation",
  },
];

// ============================================================================
// 5. Work Locations
// ============================================================================
export const TEMPORARY_LOCATIONS: LookupItem[] = [
  {
    id: "loc-hq",
    code: "DIEZ_HQ",
    name: "DIEZ Headquarters (Dubai Airport Freezone)",
    description: "Building 9W, DAFZ Main Campus",
  },
  {
    id: "loc-dso",
    code: "DSO_CAMPUS",
    name: "Dubai Silicon Oasis Campus",
    description: "DSO Headquarters & Technology Park",
  },
  {
    id: "loc-dafz-ops",
    code: "DAFZ_OPS",
    name: "DAFZ Operations & Customer Centre",
    description: "Block E, Client Facing Facility",
  },
  {
    id: "loc-offsite",
    code: "OFFSITE_CLIENT",
    name: "Offsite / Client Facility",
    description: "Assigned partner location or designated government entity",
  },
  {
    id: "loc-remote-uae",
    code: "REMOTE_UAE",
    name: "Remote (Within UAE)",
    description: "Approved telework within the United Arab Emirates",
  },
  {
    id: "loc-remote-abroad",
    code: "REMOTE_ABROAD",
    name: "Offshore / Remote Abroad",
    description: "Approved international remote delivery center",
  },
];

// ============================================================================
// 6. Projects & Strategic Initiatives
// ============================================================================
export const TEMPORARY_PROJECTS: LookupItem[] = [
  {
    id: "prj-hr-trans",
    code: "HR_TRANS_2026",
    name: "HR Transformation Program",
    description: "Modernization of Core HR systems, self-service portals, and talent workflows",
  },
  {
    id: "prj-cloud-mod",
    code: "CLOUD_MOD_2026",
    name: "Cloud Modernization Initiative",
    description: "Migration of legacy infrastructure workloads to hybrid cloud platforms",
  },
  {
    id: "prj-soc-exp",
    code: "SOC_EXP_2026",
    name: "Cyber Defense SOC Expansion",
    description: "24/7 incident response, threat hunting, and critical asset defense expansion",
  },
  {
    id: "prj-data-gov",
    code: "DATA_GOV_AI",
    name: "Enterprise Data Governance & AI Platform",
    description: "Unified business intelligence, data cataloging, and automated reporting",
  },
  {
    id: "prj-erp-wave2",
    code: "ERP_WAVE_2",
    name: "Oracle ERP Financials Wave 2",
    description: "Unified financial consolidation and automated vendor disbursement controls",
  },
  {
    id: "prj-smart-freezone",
    code: "SMART_FREEZONE",
    name: "Smart Free Zone Customer Experience Portal",
    description: "Digital onboarding, visa automation, and trade license self-service",
  },
];

// ============================================================================
// 7. Skill Suggestions
// ============================================================================
export const TEMPORARY_SKILL_SUGGESTIONS: Record<string, string[]> = {
  "Enterprise Applications": [
    "Oracle Cloud HCM",
    "Oracle Core HR",
    "Oracle Payroll & Compensation",
    "Fast Formulas",
    "HCM Data Loader (HDL)",
    "OTBI Reporting",
    "BIP Reports",
    "SAP S/4HANA",
    "SAP FICO",
    "Workday Integration",
  ],
  "Cybersecurity": [
    "Threat Hunting",
    "Incident Response",
    "SIEM (Splunk / Sentinel)",
    "Cloud Security Architecture",
    "Vulnerability Assessment",
    "Penetration Testing",
    "ISO 27001",
    "Zero Trust Architecture",
    "Identity & Access Governance",
  ],
  "Cloud & Infrastructure": [
    "Amazon Web Services (AWS)",
    "Microsoft Azure",
    "Terraform",
    "Kubernetes",
    "Docker",
    "Linux Administration",
    "CI/CD Pipelines",
    "Network Architecture",
    "Active Directory & Okta",
  ],
  "Software Engineering": [
    "TypeScript",
    "React / Next.js",
    "Node.js",
    "Python",
    "RESTful API Design",
    "GraphQL",
    "Microservices Architecture",
    "Tailwind CSS",
    "PostgreSQL",
    "SQL Server",
  ],
  "Data & AI": [
    "Data Warehousing",
    "Power BI",
    "Apache Spark",
    "Python Data Stack (Pandas/NumPy)",
    "Data Pipelines & ETL",
    "Machine Learning",
    "Snowflake",
    "Large Language Models (LLMs)",
  ],
  "Project Management & Governance": [
    "Agile / Scrum",
    "Stakeholder Management",
    "Risk Mitigation",
    "Vendor Contract Management",
    "Budget & Financial Oversight",
    "Change Management",
    "PMP / Prince2",
  ],
};

// Flattened unique skills list for rapid lookup
export const ALL_TEMPORARY_SKILLS: string[] = Array.from(
  new Set(Object.values(TEMPORARY_SKILL_SUGGESTIONS).flat())
).sort((a, b) => a.localeCompare(b));

// ============================================================================
// 8. Document Types
// ============================================================================
export const TEMPORARY_DOCUMENT_TYPES: LookupItem[] = [
  {
    id: "doc-job-desc",
    code: "JOB_DESCRIPTION",
    name: "Job Description / Terms of Reference",
    description: "Detailed statement of duties, competency requirements, and deliverables",
  },
  {
    id: "doc-biz-case",
    code: "BUSINESS_CASE",
    name: "Business Case & Headcount Justification",
    description: "Signed departmental memorandum explaining business necessity and budget alignment",
  },
  {
    id: "doc-org-align",
    code: "ORG_ALIGNMENT",
    name: "Operating Plan Alignment Form",
    description: "Approved workforce plan reference proving allocation alignment",
  },
  {
    id: "doc-budget-exception",
    code: "BUDGET_EXCEPTION_MEMO",
    name: "Budget Exception / Top-Up Memo",
    description: "Finance endorsement for unbudgeted lines or shortfall coverage",
  },
  {
    id: "doc-vendor-quote",
    code: "VENDOR_QUOTATION",
    name: "Vendor Quotation / Rate Card Match",
    description: "Supplier quote or formal rate card line confirmation",
  },
  {
    id: "doc-passport",
    code: "PASSPORT_COPY",
    name: "Passport Copy",
    description: "Valid passport photo page for named candidate verification",
  },
  {
    id: "doc-eid",
    code: "EMIRATES_ID",
    name: "Emirates ID (Front & Back)",
    description: "Official identity card for UAE residents and nationals",
  },
  {
    id: "doc-cv",
    code: "CANDIDATE_CV",
    name: "Candidate Resume / Curriculum Vitae",
    description: "Detailed professional experience and education background",
  },
];

// ============================================================================
// 9. Fallback Approver Personas (for Org Units without assigned Head)
// ============================================================================
export const FALLBACK_APPROVER_PERSONAS = {
  lineManager: {
    id: "usr-sarah",
    name: "Sarah Ahmed",
    title: "Senior Information Security Manager",
    email: "sarah.ahmed@diez.ae",
    role: "LINE_MANAGER",
  },
  deptHeadHr: {
    id: "usr-omar-h",
    name: "Omar Hassan",
    title: "Head of Human Resources",
    email: "omar.hassan@diez.ae",
    role: "DEPARTMENT_HEAD",
  },
  deptHeadFinance: {
    id: "usr-layla-n",
    name: "Layla Noor",
    title: "Head of Corporate Finance",
    email: "layla.noor@diez.ae",
    role: "DEPARTMENT_HEAD",
  },
  hrReviewer: {
    id: "usr-aisha",
    name: "Aisha Al Nuaimi",
    title: "HR Reviewer & Talent Acquisition Lead",
    email: "aisha.alnuaimi@diez.ae",
    role: "HR",
  },
  financeInfo: {
    id: "usr-rashid-m",
    name: "Rashid Al Mansoori",
    title: "Director of Financial Planning & Budget Control",
    email: "rashid.almansoori@diez.ae",
    role: "FINANCE_INFO",
  },
};
