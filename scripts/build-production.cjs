const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const appDir = path.resolve(__dirname, '../app');
const stashDir = path.resolve(__dirname, '../.dev-pages-stash');

function findDevDirs(dir, devDirs = []) {
  if (!fs.existsSync(dir)) return devDirs;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (!entry.isDirectory()) continue;
    if (
      entry.name === 'design-system' ||
      entry.name === 'dev' ||
      entry.name.endsWith('-demo') ||
      entry.name.includes('primitives-demo') ||
      entry.name === 'test-detail'
    ) {
      devDirs.push(fullPath);
    } else {
      findDevDirs(fullPath, devDirs);
    }
  }
  return devDirs;
}

function stashDevPages() {
  const dirs = findDevDirs(appDir);
  const stashed = [];
  if (dirs.length === 0) return stashed;

  if (!fs.existsSync(stashDir)) {
    fs.mkdirSync(stashDir, { recursive: true });
  }

  for (const dir of dirs) {
    const rel = path.relative(appDir, dir);
    const dest = path.join(stashDir, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.renameSync(dir, dest);
    stashed.push({ orig: dir, dest });
  }
  return stashed;
}

function restoreDevPages(stashed) {
  for (const item of stashed.reverse()) {
    if (fs.existsSync(item.dest)) {
      fs.mkdirSync(path.dirname(item.orig), { recursive: true });
      fs.renameSync(item.dest, item.orig);
    }
  }
  if (fs.existsSync(stashDir)) {
    try {
      fs.rmSync(stashDir, { recursive: true, force: true });
    } catch {}
  }
}

function main() {
  console.log('[V20-BUILD] Isolating development-only pages from production build...');
  const stashed = stashDevPages();
  console.log(`[V20-BUILD] Excluded ${stashed.length} dev-only route directories:`);
  for (const item of stashed) {
    console.log(`  - ${path.relative(appDir, item.orig)}`);
  }

  let exitCode = 0;
  try {
    const dotNextDir = path.resolve(__dirname, '../.next');
    if (fs.existsSync(dotNextDir)) {
      fs.rmSync(dotNextDir, { recursive: true, force: true });
    }
    const nextBin = require.resolve('next/dist/bin/next');
    const result = spawnSync(process.execPath, [nextBin, 'build'], {
      cwd: path.resolve(__dirname, '..'),
      stdio: 'inherit',
      env: { ...process.env, NODE_ENV: 'production' },
    });
    if (result.error) {
      console.error('[V20-BUILD] Build process error:', result.error);
      exitCode = 1;
    } else {
      exitCode = result.status ?? 1;
    }
  } finally {
    console.log('[V20-BUILD] Restoring development-only pages for local workspace...');
    restoreDevPages(stashed);
    console.log('[V20-BUILD] Workspace restored.');
  }

  process.exit(exitCode);
}

if (require.main === module) {
  main();
}
