# IA1 · One redirect map

Implemented all 16 direct and four lookup rows. next.config.ts owns path rules. proxy.ts carries employee edit and approval process state and allows the verified login redirect to run. LoginForm uses /app for internal sessions. Global search uses organization codes. Search CVs prefers request evidence, otherwise /app/go/candidate. The server resolver reuses proxyToBackend and returns notFound on 404. Development-only /dev/kit reuses the kit component.

Removed the 20 mapped page files and obsolete case lookup helper. Removed the two unassigned public and vendor demo pages per section 6 (candidate portal and onboarding documents). Sourcing and Organization re-export the existing screens at the new destinations until IA5 and IA6. Draft forwarding stays in the launcher until its IA3 removal. Existing vendor aliases remain in the table.

| Check | Result |
|---|---|
| npx playwright test e2e/redirects.spec.ts --project=chromium --workers=1 --retries=0 --trace=off --reporter=line | PASS · 1 test, 22 redirect status and destination assertions plus 2 public 404s |
| Authenticated resolver success, denial, vendor 404 and login | DEFERRED · connection refused on GET /home/needs-you, /navigation/resolve and health. No login needed for the redirect responses themselves |
| npx eslint on changed files and login recheck | PASS · 0 errors, 1 existing image warning |
| npx tsc --noEmit | FAIL · 242 project errors, 0 in changed files |

Contract gaps and differences. No response body available for IB1. Redirect tests inspect Location before authentication. Production kit exclusion is code-gated and was not production-built. No open contract questions. Commit reference via git log -1 --format=%h -- docs/reports/IA1-report.md.
