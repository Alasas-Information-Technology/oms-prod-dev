
const fs = require("node:fs");
const path = require("node:path");

const {
  spawnSync,
} = require("node:child_process");

const ROOT = process.cwd();

const OUT = path.join(
  ROOT,
  "docs",
  "evidence",
  "self-service",
);

fs.mkdirSync(OUT, {
  recursive: true,
});

const stages = [];

function run(
  name,
  args,
  jsonReporter = false,
) {
  console.log(
    `\n=== ${name} ===`,
  );

  const output = spawnSync(
    process.execPath,
    args,
    {
      cwd: ROOT,
      env: process.env,
      encoding: "utf8",
      maxBuffer:
        40 * 1024 * 1024,
      timeout:
        20 * 60 * 1000,
      shell: false,
    },
  );

  const log = [
    output.stdout || "",
    output.stderr || "",
  ].join("\n");

  const file = path.join(
    OUT,
    `${name.replace(
      /[^a-zA-Z0-9_-]/g,
      "_",
    )}.log`,
  );

  fs.writeFileSync(
    file,
    log,
    "utf8",
  );

  let status =
    output.status === 0
      ? "PASS"
      : "FAIL";

  let counts = null;

  if (
    jsonReporter &&
    output.status === 0
  ) {
    try {
      const result =
        JSON.parse(output.stdout);

      counts = result.stats;

      if (
        (counts?.skipped ?? 0) > 0 ||
        (counts?.expected ?? 0) === 0
      ) {
        status = "NOT_VERIFIED";
      }
    } catch {
      status = "NOT_VERIFIED";
    }
  }

  const record = {
    name,
    status,
    exitCode:
      output.status,
    logFile:
      path.relative(
        ROOT,
        file,
      ),
    counts,
    error:
      output.error?.message ??
      null,
  };

  stages.push(record);

  console.log(
    `${name}: ${status}${
      record.error
        ? ` — ${record.error}`
        : ""
    }`,
  );

  if (
    name ===
      "Self_Service_Playwright" &&
    counts
  ) {
    console.log(
      "Playwright:",
      counts,
    );
  }

  return record;
}

const scripts = [
  [
    "Preflight",
    "scripts/ss13-preflight.cjs",
  ],
  [
    "Frontend_TypeScript",
    "node_modules/typescript/bin/tsc",
    "--noEmit",
  ],
  [
    "Frontend_Build",
    "node_modules/next/dist/bin/next",
    "build",
  ],
  [
    "Self_Service_Playwright",
    "node_modules/playwright/cli.js",
    "test",
    "e2e/self-service",
    "--reporter=json",
  ],
];

for (
  const [name, ...args] of scripts
) {
  const absolute = path.join(
    ROOT,
    args[0],
  );

  if (
    !fs.existsSync(absolute)
  ) {
    stages.push({
      name,
      status: "NOT_VERIFIED",
      exitCode: null,
      logFile: null,
      counts: null,
      error:
        `Missing: ${args[0]}`,
    });

    console.log(
      `${name}: NOT VERIFIED — missing ${args[0]}`,
    );

    continue;
  }

  run(
    name,
    args,
    name ===
      "Self_Service_Playwright",
  );
}

if (
  process.env.SS13_BACKEND_DIR
) {
  run(
    "Backend_Build",
    [
      "scripts/ss13-backend-build.cjs",
    ],
  );
} else {
  stages.push({
    name: "Backend_Build",
    status: "NOT_VERIFIED",
    exitCode: null,
    logFile: null,
    error:
      "Set SS13_BACKEND_DIR to verify the backend build",
  });
}

const acceptance =
  Array.from(
    {
      length: 30,
    },
    (_, i) => ({
      id: `P${i + 1}`,
      status: "NOT_VERIFIED",
      note:
        "Individual acceptance evidence must be reviewed before marking PASS",
    }),
  );

const report = {
  project:
    "DIEZ OMS Employee Self-Service",
  generatedAt:
    new Date().toISOString(),
  stages,
  acceptance,
  overall:
    stages.some(
      (s) =>
        s.status === "FAIL",
    )
      ? "FAILED"
      : "NOT_VERIFIED",
};

fs.writeFileSync(
  path.join(
    OUT,
    "ss13-run-results.json",
  ),
  JSON.stringify(
    report,
    null,
    2,
  ),
);

const lines = [
  "# DIEZ OMS — SS13 Integration Results",
  "",
  `Generated: ${report.generatedAt}`,
  "",
  "| Stage | Status | Evidence |",
  "|---|---|---|",
  ...stages.map(
    (s) =>
      `| ${s.name} | ${s.status} | ${s.logFile ?? "None"} |`,
  ),
  "",
  "## Acceptance P1–P30",
  "",
  "No acceptance criterion is automatically marked PASS. Tests skipped for missing accounts or data are NOT VERIFIED.",
  "",
  ...acceptance.map(
    (c) =>
      `- ${c.id}: ${c.status}`,
  ),
];

fs.mkdirSync(
  path.join(
    ROOT,
    "docs",
  ),
  {
    recursive: true,
  },
);

fs.writeFileSync(
  path.join(
    ROOT,
    "docs",
    "EMPLOYEE-SELF-SERVICE-ACCEPTANCE.md",
  ),
  lines.join("\n"),
);

console.log(
  "\nReport: docs/EMPLOYEE-SELF-SERVICE-ACCEPTANCE.md",
);

if (
  stages.some(
    (s) =>
      s.status === "FAIL",
  )
) {
  process.exitCode = 1;
}
