import { describe, expect, it, vi, afterEach } from 'vitest';
import { deriveCatalog, compareVersions, getInventory, inventoryUrl, initialInput, inputFromHash, inputToHash, safeExternalUrl } from './client';
import type { Inventory } from './client';
afterEach(() => vi.unstubAllGlobals());
const record = (name: string, version: string, marked = false): Inventory[number] => ({ type: 'Model', name, version, nanoid: `${name}-${version}`, is_latest_version: marked, counts: { nodes: 0, properties: 2, relationships: 1 } });
const inventory = [record('A','1.9'),record('A','1.10'),record('A','TBD'),record('B','1.0.0',true),record('B','2.0.0',true),record('B','3.0.0'),record('TEST','1.0.0')];
describe('inventory adapter', () => {
  it('sorts release dates chronologically before pagination with missing dates last', () => {
    vi.stubGlobal('__USE_INTERNAL_MOCK__', true);
    const rows = [
      { ...record('A', '1.0.0'), mock_release_date: '01-05-2026' },
      { ...record('B', '1.0.0'), mock_release_date: '12-31-2025' },
      { ...record('C', '1.0.0'), mock_release_date: '02-30-2026' },
      record('D', '1.0.0'),
      { ...record('E', '1.0.0'), mock_release_date: '01-05-2026' },
    ];
    const input = { ...initialInput, sort: 'release_date' as const, limit: 0 };
    expect(deriveCatalog(rows, input).items.map(card => card.model_id)).toEqual(['B', 'A', 'E', 'C', 'D']);
    expect(deriveCatalog(rows, { ...input, direction: 'desc' }).items.map(card => card.model_id)).toEqual(['A', 'E', 'B', 'C', 'D']);
    expect(deriveCatalog(rows, { ...input, skip: 1, limit: 1 }).items[0].model_id).toBe('A');
    expect(inputFromHash(inputToHash(input))).toEqual(input);
    vi.stubGlobal('__USE_INTERNAL_MOCK__', false);
    expect(inputFromHash(inputToHash(input)).sort).toBe('short_name');
  });
  it('only displays synthetic release dates in mock mode', () => {
    const rows = [{ ...record('DEMO', '1.0.0', true), mock_release_date: '11-18-2026' }];
    vi.stubGlobal('__USE_INTERNAL_MOCK__', true);
    expect(deriveCatalog(rows, initialInput).items[0].release_date).toBe('11-18-2026');
    expect(deriveCatalog(inventory, initialInput).items.every(card => card.release_date === null)).toBe(true);
    vi.stubGlobal('__USE_INTERNAL_MOCK__', false);
    expect(deriveCatalog(rows, initialInput).items[0].release_date).toBeNull();
  });
  it('selects highest marked or highest available and includes TEST', () => {
    const result = deriveCatalog(inventory, initialInput);
    expect(result.items.map(m => [m.model_id,m.version])).toEqual([['A','1.10'],['B','2.0.0'],['TEST','1.0.0']]);
    expect(result.counts).toEqual({ models: 3, model_versions: 3 });
    expect(inventory[1].is_latest_version).toBe(false);
  });
  it('orders semantic and opaque versions deterministically', () => {
    expect(['TBD','1.10','1.9','2.0.0','2.0.0-rc.2','2.0.0-rc.10','unknown','2026'].sort(compareVersions)).toEqual(['2026','TBD','unknown','1.9','1.10','2.0.0-rc.2','2.0.0-rc.10','2.0.0']);
    expect(compareVersions('1.0.0+a','1.0.0+b')).toBeLessThan(0);
    expect(compareVersions('1.0.0-01','1.0.0-1')).toBeLessThan(0);
  });
  it('filters before paging and retains complete model options', () => {
    const result = deriveCatalog(inventory, { ...initialInput, all: true, search: ' b ', skip: 1, limit: 1 });
    expect(result.items[0].version).toBe('2.0.0');
    expect(result.counts).toEqual({ models: 1, model_versions: 3 });
    expect(result.available_models).toHaveLength(3);
    expect(deriveCatalog(inventory, { ...initialInput, models: [], search: 'B' }).items).toEqual([]);
    expect(deriveCatalog(inventory, { ...initialInput, models: ['A'], search: 'B' }).items).toEqual([]);
  });
  it('supports both sort directions and pages beyond 200', () => {
    expect(deriveCatalog(inventory, { ...initialInput, direction: 'desc' }).items.map(m => m.model_id)).toEqual(['TEST','B','A']);
    const all = Array.from({length: 223}, (_,i) => record('A', `1.0.${i}`));
    expect(deriveCatalog(all, { ...initialInput, all: true, sort: 'version', skip: 200, limit: 50 }).items).toHaveLength(23);
  });
  it('round-trips complete URL state', () => {
    const input = { ...initialInput, all: true, models: ['A'], search: 'a', sort: 'version' as const, direction: 'desc' as const, skip: 50 };
    expect(inputFromHash(inputToHash(input))).toEqual(input);
    expect(inputFromHash('#/?skip=bad').skip).toBe(0);
  });
  it('rejects unsafe links', () => {
    for (const value of ['javascript:alert(1)', 'https://user:pass@example.org', 'https://example.org/\n']) expect(safeExternalUrl(value)).toBeUndefined();
  });
});
describe('inventory transport', () => {
  it('fetches the unbounded list and passes cancellation', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify(inventory)));
    vi.stubGlobal('fetch', fetcher);
    const signal = new AbortController().signal;
    expect(await getInventory(signal)).toEqual(inventory);
    expect(fetcher).toHaveBeenCalledWith(inventoryUrl, expect.objectContaining({ signal }));
  });
  it('only treats the documented empty-list404 as empty', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response('{"detail":"Not found."}', {status:404})).mockResolvedValueOnce(new Response('{"detail":"Not Found"}', {status:404})));
    expect(await getInventory()).toEqual([]);
    await expect(getInventory()).rejects.toThrow('404');
  });
  it('rejects missing counts and service failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response('[{"name":"A"}]')).mockResolvedValueOnce(new Response('{}', {status:503})));
    await expect(getInventory()).rejects.toThrow('Invalid');
    await expect(getInventory()).rejects.toThrow('503');
  });
});

it('uses server full_name for options without changing identity and falls back on null', () => {
  const rows = [
    { ...record('CUSTOM', '1.0.0', true), full_name: 'Server Provided Custom Name' },
    { ...record('UNKNOWN', '1.0.0', true), full_name: null },
  ];
  expect(deriveCatalog(rows, initialInput).available_models).toEqual([
    { model_id: 'CUSTOM', short_name: 'CUSTOM', display_name: 'Server Provided Custom Name' },
    { model_id: 'UNKNOWN', short_name: 'UNKNOWN', display_name: 'UNKNOWN' },
  ]);
});

it('persists supported page sizes, bounds stale offsets and supports unpaged results', () => {
  for (const limit of [12, 24, 48, 96, 0]) {
    const input = { ...initialInput, limit };
    expect(inputFromHash(inputToHash(input))).toEqual(input);
  }
  expect(inputFromHash('#/?limit=-1').limit).toBe(12);
  expect(inputFromHash('#/?limit=all&skip=999').skip).toBe(0);
  expect(deriveCatalog(inventory, { ...initialInput, skip: 999 }).page.skip).toBe(0);
  const all = deriveCatalog(inventory, { ...initialInput, all: true, limit: 0, skip: 99 });
  expect(all.items).toHaveLength(inventory.length);
  expect(all.page.skip).toBe(0);
});
