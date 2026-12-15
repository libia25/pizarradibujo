import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { openOperationLog } from '../../src/shared/operation-log.ts';

describe('operation log (H5.2)', () => {
  it('abre un descriptor real, escribe lineas JSON y lo cierra', async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'lumina-log-'));
    const file = path.join(dir, 'ops.log');

    const log = await openOperationLog(file);
    expect(typeof log.fd).toBe('number');
    expect(log.fd).toBeGreaterThan(0);

    await log.write({ action: 'create', entity: 'board', id: 1 });
    await log.write({ action: 'delete', entity: 'board', id: 2, detail: 'test' });
    await log.close();

    const content = await readFile(file, 'utf8');
    const lines = content.trim().split('\n').map((l) => JSON.parse(l) as Record<string, unknown>);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatchObject({ action: 'create', entity: 'board', id: 1 });
    expect(lines[1]).toMatchObject({ action: 'delete', entity: 'board', id: 2, detail: 'test' });
    expect(typeof lines[0]?.at).toBe('string');

    await rm(dir, { recursive: true, force: true });
  });
});
