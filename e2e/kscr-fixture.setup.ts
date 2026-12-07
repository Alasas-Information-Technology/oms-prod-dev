import { execFileSync } from 'node:child_process';
import path from 'node:path';

export default function setupKscrFixture() {
  const backendDir = process.env.E2E_BACKEND_DIR?.trim();
  if (!backendDir) {
    throw new Error('Set E2E_BACKEND_DIR to the oms-backend checkout before running the KSCR fixture tests.');
  }
  const checkout = path.resolve(__dirname, '..', backendDir);

  function run(action: 'setup' | 'teardown') {
    execFileSync('npm', ['run', 'e2e:kscr-fixture', '--', action], {
      cwd: checkout,
      stdio: 'inherit',
    });
  }

  run('setup');
  return () => run('teardown');
}
