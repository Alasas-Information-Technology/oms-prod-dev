
const fs = require("node:fs");
const path = require("node:path");

const {
  spawnSync,
} = require("node:child_process");

const target =
  process.env.SS13_BACKEND_DIR;

if (!target) {
  console.log(
    "NOT VERIFIED: SS13_BACKEND_DIR is not set. Original backend has not been compiled.",
  );

  process.exit(2);
}

const dir = path.resolve(target);

const packagePath = path.join(
  dir,
  "package.json",
);

if (!fs.existsSync(packagePath)) {
  console.error(
    `FAIL: No backend package.json at ${dir}`,
  );

  process.exit(1);
}

const pkg = JSON.parse(
  fs.readFileSync(
    packagePath,
    "utf8",
  ),
);

if (!pkg.scripts?.build) {
  console.error(
    "FAIL: Backend package.json does not define a build script.",
  );

  process.exit(1);
}

const executable =
  process.platform === "win32"
    ? "cmd.exe"
    : "npm";

const args =
  process.platform === "win32"
    ? [
        "/d",
        "/s",
        "/c",
        "npm run build",
      ]
    : [
        "run",
        "build",
      ];

const result = spawnSync(
  executable,
  args,
  {
    cwd: dir,
    env: process.env,
    stdio: "inherit",
    shell: false,
    timeout: 15 * 60 * 1000,
  },
);

if (result.error) {
  console.error(
    result.error.message,
  );
}

process.exit(
  result.status === 0
    ? 0
    : 1,
);
