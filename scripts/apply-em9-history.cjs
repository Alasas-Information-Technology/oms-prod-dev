
const fs = require("node:fs");
const path = require("node:path");

const file = path.join(
  process.cwd(),
  "components",
  "oms",
  "employees",
  "shell",
  "SectionCardPlaceholder.tsx"
);

if (!fs.existsSync(file)) {
  throw new Error(
    "SectionCardPlaceholder.tsx not found."
  );
}

let source = fs.readFileSync(
  file,
  "utf8"
);

const marker = "EM9_REPEATABLE_EDITOR_CONNECTED";

if (source.includes(marker)) {
  console.log(
    "EM9 repeatable editors already connected."
  );
  process.exit(0);
}

if (
  !source.includes("onExtrasField") ||
  !source.includes("data.extras")
) {
  throw new Error(
    "The existing Employee form integration was not found. No files were changed."
  );
}

const importLine = `
import {
  EmployeeRepeatableEditor,
  em4RowsKey,
} from "./EmployeeRepeatableEditor";
`;

if (
  !source.includes(
    '"use client";'
  )
) {
  throw new Error(
    "Expected a client component."
  );
}

source = source.replace(
  '"use client";',
  '"use client";' + importLine
);

const anchor =
  "{section.hasNoneOption && (";

if (
  source.split(anchor).length !== 2
) {
  throw new Error(
    "Could not locate the section toggle uniquely."
  );
}

const replacement = `
      {/* EM9_REPEATABLE_EDITOR_CONNECTED */}
      {[
        "contact",
        "languages",
        "qualification",
        "experience",
        "skills",
        "family",
      ].includes(section.id) && (
        <EmployeeRepeatableEditor
          sectionId={section.id}
          value={
            data.extras.fields[
              em4RowsKey(section.id)
            ] ?? ""
          }
          onChange={(value) =>
            onExtrasField(
              em4RowsKey(section.id),
              value
            )
          }
        />
      )}

      ${anchor}`;

source = source.replace(
  anchor,
  replacement
);

// Replace outdated placeholder wording for
// supported EM4 repeatable sections.
source = source.replace(
  "{note}",
  `{[
            "languages",
            "qualification",
            "experience",
            "skills",
            "family",
          ].includes(section.id)
            ? "Add records using the editor below. These records are included in the EM4 employee creation request."
            : note}`
);

const backup =
  file + ".pre-em9-history.bak";

fs.writeFileSync(
  backup,
  fs.readFileSync(file),
  { flag: "wx" }
);

fs.writeFileSync(
  file,
  source
);

console.log(
  "Updated SectionCardPlaceholder.tsx"
);
console.log(
  "Backup created: " + backup
);
console.log(
  "EM9 repeatable editors connected."
);
