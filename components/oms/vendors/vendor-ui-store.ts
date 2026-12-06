
export type VendorRecord = {
  id: string;
  code: string;
  name: string;
  accreditationStatus:
    | "PENDING"
    | "ACCREDITED"
    | "REJECTED";
  tradeLicenseNo: string;
  tradeLicenseExpiry: string;
  trnNumber: string;
  contactEmail: string;
  contactPhone: string;
  coordinator: string;
  oracleSupplierNumber: string;
  isActive: boolean;
};

const STORAGE_KEY = "diez-oms-vendors-ui-v1";

// Demo vendors for UI testing only.
// These are fictional/sample entries,
// not records from the actual OMS database.

export const seedVendors: VendorRecord[] = [
  // 1. Falcon Tech Resourcing
  {
    id: "ven-falcon",
    code: "FALCON_TECH",
    name: "Falcon Tech Resourcing",
    accreditationStatus: "ACCREDITED",
    tradeLicenseNo: "",
    tradeLicenseExpiry: "",
    trnNumber: "",
    contactEmail: "onboarding@falcontech.ae",
    contactPhone: "+971 4 398 1122",
    coordinator: "Layla Hassan",
    oracleSupplierNumber: "",
    isActive: true,
  },

  // 2. Meridian Workforce Solutions
  {
    id: "ven-meridian",
    code: "MERIDIAN",
    name: "Meridian Workforce Solutions",
    accreditationStatus: "ACCREDITED",
    tradeLicenseNo: "",
    tradeLicenseExpiry: "",
    trnNumber: "",
    contactEmail: "contact@meridianws.ae",
    contactPhone: "+971 4 412 8899",
    coordinator: "",
    oracleSupplierNumber: "",
    isActive: true,
  },

  // 3. Horizon Technical Services
  {
    id: "demo-horizon",
    code: "HORIZON_TECH",
    name: "Horizon Technical Services",
    accreditationStatus: "ACCREDITED",
    tradeLicenseNo: "",
    tradeLicenseExpiry: "",
    trnNumber: "",
    contactEmail: "contact@horizon.example",
    contactPhone: "",
    coordinator: "Ahmed Rahman",
    oracleSupplierNumber: "",
    isActive: true,
  },

  // 4. Apex Global Recruitment
  {
    id: "demo-apex",
    code: "APEX_GLOBAL",
    name: "Apex Global Recruitment",
    accreditationStatus: "PENDING",
    tradeLicenseNo: "",
    tradeLicenseExpiry: "",
    trnNumber: "",
    contactEmail: "recruitment@apex.example",
    contactPhone: "",
    coordinator: "Sarah Williams",
    oracleSupplierNumber: "",
    isActive: true,
  },

  // 5. Emirates Talent Partners
  {
    id: "demo-emirates",
    code: "EMIRATES_TALENT",
    name: "Emirates Talent Partners",
    accreditationStatus: "ACCREDITED",
    tradeLicenseNo: "",
    tradeLicenseExpiry: "",
    trnNumber: "",
    contactEmail: "support@emiratestalent.example",
    contactPhone: "",
    coordinator: "Fatima Al Mansoori",
    oracleSupplierNumber: "",
    isActive: true,
  },

  // 6. Vertex Engineering Resources
  {
    id: "demo-vertex",
    code: "VERTEX_ENG",
    name: "Vertex Engineering Resources",
    accreditationStatus: "ACCREDITED",
    tradeLicenseNo: "",
    tradeLicenseExpiry: "",
    trnNumber: "",
    contactEmail: "operations@vertex.example",
    contactPhone: "",
    coordinator: "Mohammed Ali",
    oracleSupplierNumber: "",
    isActive: true,
  },

  // 7. BluePeak Consulting
  {
    id: "demo-bluepeak",
    code: "BLUEPEAK",
    name: "BluePeak Consulting",
    accreditationStatus: "PENDING",
    tradeLicenseNo: "",
    tradeLicenseExpiry: "",
    trnNumber: "",
    contactEmail: "info@bluepeak.example",
    contactPhone: "",
    coordinator: "Daniel Thomas",
    oracleSupplierNumber: "",
    isActive: true,
  },

  // 8. Sterling Workforce Management
  {
    id: "demo-sterling",
    code: "STERLING_WF",
    name: "Sterling Workforce Management",
    accreditationStatus: "ACCREDITED",
    tradeLicenseNo: "",
    tradeLicenseExpiry: "",
    trnNumber: "",
    contactEmail: "admin@sterlingworkforce.example",
    contactPhone: "",
    coordinator: "Priya Nair",
    oracleSupplierNumber: "",
    isActive: true,
  },

  // 9. Nexus Digital Staffing
  {
    id: "demo-nexus",
    code: "NEXUS_DIGITAL",
    name: "Nexus Digital Staffing",
    accreditationStatus: "ACCREDITED",
    tradeLicenseNo: "",
    tradeLicenseExpiry: "",
    trnNumber: "",
    contactEmail: "hello@nexusdigital.example",
    contactPhone: "",
    coordinator: "Omar Khalid",
    oracleSupplierNumber: "",
    isActive: true,
  },

  // 10. PrimeStaff International
  {
    id: "demo-primestaff",
    code: "PRIME_STAFF",
    name: "PrimeStaff International",
    accreditationStatus: "REJECTED",
    tradeLicenseNo: "",
    tradeLicenseExpiry: "",
    trnNumber: "",
    contactEmail: "contact@primestaff.example",
    contactPhone: "",
    coordinator: "James Wilson",
    oracleSupplierNumber: "",
    isActive: false,
  },

  // 11. Elite Business Solutions
  {
    id: "demo-elite",
    code: "ELITE_BUSINESS",
    name: "Elite Business Solutions",
    accreditationStatus: "PENDING",
    tradeLicenseNo: "",
    tradeLicenseExpiry: "",
    trnNumber: "",
    contactEmail: "services@elitebusiness.example",
    contactPhone: "",
    coordinator: "Aisha Ahmed",
    oracleSupplierNumber: "",
    isActive: true,
  },

  // 12. Gulf Strategic Resources
  {
    id: "demo-gulf",
    code: "GULF_STRATEGIC",
    name: "Gulf Strategic Resources",
    accreditationStatus: "ACCREDITED",
    tradeLicenseNo: "",
    tradeLicenseExpiry: "",
    trnNumber: "",
    contactEmail: "info@gulfstrategic.example",
    contactPhone: "",
    coordinator: "Khalid Ibrahim",
    oracleSupplierNumber: "",
    isActive: false,
  },
];

// Read all demo and locally created vendors.
// Existing local records are preserved.
// If a saved record has the same ID as a demo
// record, the saved version takes priority.

export function readVendorRecords(): VendorRecord[] {
  if (typeof window === "undefined") {
    return [...seedVendors];
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return [...seedVendors];
    }

    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      return [...seedVendors];
    }

    const stored = parsed.filter(
      (item): item is VendorRecord =>
        typeof item === "object" &&
        item !== null &&
        typeof item.id === "string" &&
        typeof item.code === "string" &&
        typeof item.name === "string"
    );

    const records = new Map<string, VendorRecord>();

    for (const vendor of seedVendors) {
      records.set(vendor.id, vendor);
    }

    for (const vendor of stored) {
      records.set(vendor.id, vendor);
    }

    return Array.from(records.values());
  } catch {
    return [...seedVendors];
  }
}

// Add a new vendor to browser storage.
// This is UI testing only.
// No backend or database call is made.

export function addVendorRecord(
  vendor: VendorRecord
): void {
  if (typeof window === "undefined") {
    return;
  }

  const records = readVendorRecords();

  const exists = records.some(
    (existing) =>
      existing.id === vendor.id ||
      existing.code.toLowerCase() ===
        vendor.code.toLowerCase()
  );

  if (exists) {
    throw new Error(
      "A vendor with this code already exists."
    );
  }

  const updatedRecords = [...records, vendor];

  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(updatedRecords)
  );
}
