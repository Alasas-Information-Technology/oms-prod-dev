import { execFileSync } from 'child_process';
import path from 'path';

const runnerPath = path.resolve(__dirname, '../../oms-backend/scripts/sql-runner.js');

export function runSqlQuery<T = any>(sql: string, params: any[] = []): T {
  const output = execFileSync(
    'node',
    [runnerPath, sql, JSON.stringify(params)],
    {
      encoding: 'utf-8',
      maxBuffer: 10 * 1024 * 1024,
    },
  );

  const startMarker = 'RESULT_JSON_START';
  const endMarker = 'RESULT_JSON_END';
  const startIdx = output.indexOf(startMarker);
  const endIdx = output.indexOf(endMarker);

  if (startIdx === -1 || endIdx === -1) {
    throw new Error(`Failed to find markers in SQL runner output: ${output}`);
  }

  const jsonStr = output.substring(startIdx + startMarker.length, endIdx);
  if (!jsonStr || jsonStr === 'undefined') {
    return null as any;
  }
  return JSON.parse(jsonStr);
}
