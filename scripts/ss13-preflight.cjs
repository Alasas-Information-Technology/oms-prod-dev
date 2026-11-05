
const fs = require("node:fs");
const path = require("node:path");

const root = process.cwd();

const checks = [];

const required = [
  "components/auth/login-form.tsx",
  "context/AuthContext.tsx",
  "components/oms/employees/shell/EmployeeFormShell.tsx",
  "components/oms/employees/shell/EmployeeStepContent.tsx",
  "components/oms/employees/shell/Step5.tsx",
  "components/oms/employees/shell/Step6.tsx",
  "components/oms/self-service/AppContextProvider.tsx",
  "components/oms/self-service/AppShellSwitcher.tsx",
  "components/oms/self-service/EssNavigationContext.tsx",
  "components/oms/self-service/EssPortalNavigation.tsx",
  "app/app/layout.tsx",
  "app/app/page.tsx",
  "app/employee/login/page.tsx",
  "app/app/administration/navigation/page.tsx",
  "app/app/administration/role-permissions/page.tsx",
  "app/app/approvals/page.tsx",
  "app/app/approvals/[id]/page.tsx",
  "e2e/self-service/support.ts",
  "playwright.config.ts",
];

for (const item of required) {
  const exists = fs.existsSync(
    path.join(root, item),
  );

  checks.push({
    name: item,
    status: exists
      ? "PASS"
      : "FAIL",
  });

  console.log(
    `${exists ? "PASS" : "FAIL"}  ${item}`,
  );
}

const loginFile = path.join(
  root,
  "components/auth/login-form.tsx",
);

if (fs.existsSync(loginFile)) {
  const login = fs.readFileSync(
    loginFile,
    "utf8",
  );

  const isolated =
    !login.includes(
      "fetchLoginLandingContext(",
    ) &&
    !login.includes(
      "verifyEmployeeAccess(",
    );

  checks.push({
    name:
      "Original login independent of ESS",
    status: isolated
      ? "PASS"
      : "FAIL",
  });

  console.log(
    `${isolated ? "PASS" : "FAIL"}  Original Admin login independent of ESS`,
  );
}

const pkgFile = path.join(
  root,
  "package.json",
);

if (fs.existsSync(pkgFile)) {
  const pkg = JSON.parse(
    fs.readFileSync(
      pkgFile,
      "utf8",
    ),
  );

  const deps = {
    ...pkg.dependencies,
    ...pkg.devDependencies,
  };

  for (const name of [
    "typescript",
    "@playwright/test",
    "@axe-core/playwright",
  ]) {
    const exists = !!deps[name];

    checks.push({
      name: `Dependency ${name}`,
      status: exists
        ? "PASS"
        : "FAIL",
    });

    console.log(
      `${exists ? "PASS" : "FAIL"}  Dependency ${name}`,
    );
  }
}

const results = {
  at: new Date().toISOString(),
  checks,
};

const directory = path.join(
  root,
  "docs/evidence/self-service",
);

fs.mkdirSync(directory, {
  recursive: true,
});

fs.writeFileSync(
  path.join(
    directory,
    "preflight.json",
  ),
  JSON.stringify(
    results,
    null,
    2,
  ),
);

if (
  checks.some(
    (item) =>
      item.status === "FAIL",
  )
) {
  process.exitCode = 1;
}
