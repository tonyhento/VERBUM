/**
 * @jest-environment node
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import manifest from '@/database/bible-db-manifest.json';

const report = JSON.parse(
  readFileSync(resolve(__dirname, '../../scripts/reports/bible-validation-report.json'), 'utf8'),
) as {
  checks: { id: string; ok: boolean }[];
  output: { sha256: string; buildId: string };
  source: { sha256: string };
  pendingBeforePublication: string[];
};

describe('relatório de validação do banco bíblico', () => {
  it('corresponde ao banco empacotado', () => {
    expect(report.output.sha256).toBe(manifest.sha256);
    expect(report.output.buildId).toBe(manifest.buildId);
  });

  it('tem todas as verificações aprovadas', () => {
    expect(report.checks.length).toBeGreaterThanOrEqual(18);
    expect(report.checks.filter((c) => !c.ok)).toEqual([]);
  });

  it('registra a fonte por hash e mantém as pendências de publicação', () => {
    const source = readFileSync(resolve(__dirname, '../../../prototype/dist/bible.js'));
    const sha = require('node:crypto').createHash('sha256').update(source).digest('hex');
    expect(report.source.sha256).toBe(sha);
    expect(report.pendingBeforePublication.join(' ')).toMatch(/eBible/);
    expect(report.pendingBeforePublication.join(' ')).toMatch(/licença/);
  });
});
