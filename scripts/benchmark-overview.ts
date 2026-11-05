import { SignJWT } from 'jose';

const API_BASE = process.env.API_BASE || 'http://localhost:4000/api/v1';
const JWT_SECRET = new TextEncoder().encode(
  '6000576da50db77526e8258b4b29353405b3d0936678de321cf5c781b29a6b5eca007840ea28c5caddd1ec155174303d0251ab2000d7b4e9f904d419d569e94a'
);

async function getAdminToken(): Promise<string> {
  const adminUser = process.env.E2E_ADMIN_USER || 'admin';
  const adminPass = process.env.E2E_ADMIN_PASSWORD || 'Admin@123';
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: adminUser,
      password: adminPass,
      confirmRevokeOldest: true,
    }),
  });
  const data = await res.json();
  if (!data?.data?.accessToken) {
    throw new Error(`Login failed: ${JSON.stringify(data)}`);
  }
  return data.data.accessToken;
}

interface BenchmarkResult {
  code: string;
  name: string;
  runs: number[];
  p50: number;
  p95: number;
  payloadBytes: number;
  status: number;
}

function percentile(arr: number[], p: number): number {
  const sorted = [...arr].sort((a, b) => a - b);
  const idx = (p / 100) * (sorted.length - 1);
  const lower = Math.floor(idx);
  const upper = Math.ceil(idx);
  const weight = idx - lower;
  return Math.round(sorted[lower] * (1 - weight) + sorted[upper] * weight);
}

async function benchmarkTarget(
  token: string,
  code: string,
  name: string
): Promise<BenchmarkResult> {
  const runs: number[] = [];
  let payloadBytes = 0;
  let lastStatus = 0;

  console.log(`\nBenchmarking ${name} (${code}) over 5 consecutive requests...`);
  for (let i = 1; i <= 5; i++) {
    const start = Date.now();
    const res = await fetch(`${API_BASE}/workforce/employees/${code}/overview`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const duration = Date.now() - start;
    lastStatus = res.status;
    const text = await res.text();
    payloadBytes = Buffer.byteLength(text, 'utf8');
    runs.push(duration);
    console.log(`  Run ${i}: ${res.status} in ${duration}ms (Payload: ${payloadBytes} bytes)`);
  }

  const p50 = percentile(runs, 50);
  const p95 = percentile(runs, 95);

  return {
    code,
    name,
    runs,
    p50,
    p95,
    payloadBytes,
    status: lastStatus,
  };
}

async function main() {
  const token = await getAdminToken();
  console.log('Admin authenticated for benchmark.');

  const targets = [
    { code: 'DV-EMP-NOMGR', name: '0 Peers (No Manager)' },
    { code: 'DV-EMP-MGR6', name: '6 Direct Reports' },
    { code: 'DV-EMP-PEER40', name: '40 Peers' },
  ];

  const results: BenchmarkResult[] = [];
  for (const t of targets) {
    const res = await benchmarkTarget(token, t.code, t.name);
    results.push(res);
  }

  console.log('\n================ BENCHMARK SUMMARY ================');
  console.table(
    results.map((r) => ({
      Target: r.name,
      Code: r.code,
      'HTTP Status': r.status,
      'p50 (ms)': r.p50,
      'p95 (ms)': r.p95,
      'Payload (bytes)': r.payloadBytes,
    }))
  );
}

main().catch((err) => {
  console.error('Benchmark failed:', err);
  process.exit(1);
});

