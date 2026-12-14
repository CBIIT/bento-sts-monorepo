import type { components } from './schema';
// Synthetic display metadata is local to MSW; it is not part of the backend contract.
export type Inventory = (components['schemas']['ModelWithCounts'] & { mock_release_date?: string })[];
export type Card = { model_id: string; version_id: string; short_name: string; display_name: string; version: string; is_current: boolean; release_date: string | null; external_url?: string; counts: Inventory[number]['counts'] };
export type Catalog = { items: Card[]; counts: { models: number; model_versions: number }; page: { skip: number; limit: number; total: number }; available_models: { model_id: string; short_name: string; display_name: string }[] };
export type CatalogInput = { search?: string; all: boolean; models: string[] | null; sort: 'short_name' | 'version' | 'release_date'; direction: 'asc' | 'desc'; skip: number; limit: number };
export const initialInput: CatalogInput = { all: false, models: null, sort: 'short_name', direction: 'asc', skip: 0, limit: 12 };
export const inventoryUrl = '/api/v2/models/?include_counts=true';
export async function getInventory(signal?: AbortSignal): Promise<Inventory> {
  const response = await fetch(inventoryUrl, { signal, headers: { Accept: 'application/json' } });
  if (response.status === 404) {
    const body = await response.json();
    if (body.detail === 'Not found.') return [];
  }
  if (!response.ok) throw new Error(`The request could not be completed (${response.status}). Please try again.`);
  const rows: Inventory = await response.json();
  if (!Array.isArray(rows) || rows.some(row => !row.name || !row.version || !row.nanoid ||
    !row.counts || ['nodes', 'properties', 'relationships'].some(key => {
      const value = row.counts[key as keyof typeof row.counts];
      return !Number.isSafeInteger(value) || value < 0;
    }))) throw new Error('Invalid model inventory response.');
  return rows;
}

export function safeExternalUrl(value: string | null | undefined): string | undefined {
  if (!value || [...value].some(c => c.charCodeAt(0) <= 32 || c.charCodeAt(0) === 127)) return undefined;
  try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : undefined; } catch { return undefined; }
}
const lexical = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
const names = (a: string, b: string) => lexical(a.toLowerCase(), b.toLowerCase()) || lexical(a, b);
// SemVer precedence with two-part normalization and deterministic opaque-label ties.
export function compareVersions(a: string, b: string): number {
  const parse = (value: string) => {
    const m = /^(0|[1-9]\d*)\.(0|[1-9]\d*)(?:\.(0|[1-9]\d*))?(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/.exec(value);
    if (!m || m[4]?.split('.').some(x => /^0\d+$/.test(x))) return null;
    return { core: [BigInt(m[1]), BigInt(m[2]), BigInt(m[3] || '0')], pre: m[4]?.split('.') };
  };
  const left = parse(a), right = parse(b);
  if (left && right) {
    for (let i = 0; i < 3; i++) if (left.core[i] !== right.core[i]) return left.core[i] < right.core[i] ? -1 : 1;
    if (!left.pre !== !right.pre) return left.pre ? -1 : 1;
    if (left.pre && right.pre) {
      for (let i = 0; i < Math.max(left.pre.length, right.pre.length); i++) {
        const x = left.pre[i], y = right.pre[i];
        if (x === undefined || y === undefined) return x === undefined ? -1 : 1;
        if (x === y) continue;
        const nx = /^\d+$/.test(x), ny = /^\d+$/.test(y);
        if (nx && ny) return BigInt(x) < BigInt(y) ? -1 : 1;
        return nx !== ny ? (nx ? -1 : 1) : lexical(x, y);
      }
    }
  } else if (!!left !== !!right) return left ? 1 : -1;
  return names(a, b);
}
// Parse the mock display format explicitly; never rely on locale-dependent Date parsing.
function releaseDateKey(model: Inventory[number]): number | null {
  if (!__USE_INTERNAL_MOCK__ || !model.mock_release_date) return null;
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(model.mock_release_date);
  if (!match) return null;
  const [, month, day, year] = match.map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
    ? date.getTime() : null;
}
export function deriveCatalog(inventory: Inventory, input: CatalogInput): Catalog {
  const grouped = new Map<string, Inventory>();
  for (const model of inventory) grouped.set(model.name!, [...(grouped.get(model.name!) || []), model]);
  const current = new Set<string>();
  for (const versions of grouped.values()) {
    const marked = versions.filter(m => m.is_latest_version);
    const candidates = marked.length ? marked : versions;
    const selected = [...candidates].sort((a, b) => compareVersions(a.version!, b.version!) || lexical(a.nanoid!, b.nanoid!)).at(-1)!;
    current.add(selected.nanoid!);
  }
  const options = [...grouped.keys()].sort(names).map(name => ({ model_id: name, short_name: name, display_name: grouped.get(name)!.find(model => current.has(model.nanoid!))?.full_name?.trim() || name }));
  const selected = applyModelSearch(input, options).models;
  const eligible = inventory.filter(m => (selected === null || selected.includes(m.name!)) && (input.all || current.has(m.nanoid!)));
  const direction = input.direction === 'asc' ? 1 : -1;
  eligible.sort((a, b) => {
    if (input.sort === 'release_date' && __USE_INTERNAL_MOCK__) {
      const left = releaseDateKey(a), right = releaseDateKey(b);
      // Missing or invalid dates stay last in either direction.
      const order = left === null ? (right === null ? 0 : 1) : right === null ? -1 : (left - right) * direction;
      return order || names(a.name!, b.name!) || -compareVersions(a.version!, b.version!) || lexical(a.nanoid!, b.nanoid!);
    }
    return input.sort === 'version'
      ? compareVersions(a.version!, b.version!) * direction || names(a.name!, b.name!) || lexical(a.nanoid!, b.nanoid!)
      : names(a.name!, b.name!) * direction || -compareVersions(a.version!, b.version!) || -lexical(a.nanoid!, b.nanoid!);
  });
  const skip = input.limit === 0 ? 0 : Math.min(input.skip, Math.max(0, Math.ceil(eligible.length / input.limit) - 1) * input.limit);
  return {
    items: eligible.slice(skip, input.limit === 0 ? undefined : skip + input.limit).map(m => ({ model_id: m.name!, version_id: m.nanoid!, short_name: m.name!, display_name: m.full_name?.trim() || m.name!, version: m.version!, is_current: current.has(m.nanoid!), release_date: __USE_INTERNAL_MOCK__ ? m.mock_release_date ?? null : null, external_url: safeExternalUrl(m.repository), counts: m.counts })),
    counts: { models: new Set(eligible.map(m => m.name)).size, model_versions: eligible.length },
    page: { skip, limit: input.limit, total: eligible.length }, available_models: options,
  };
}
export function inputFromHash(hash: string): CatalogInput {
  const params = new URLSearchParams(hash.split('?')[1] || '');
  const offset = Number(params.get('skip') || 0);
  const requestedLimit = params.get('limit') === 'all' ? 0 : Number(params.get('limit') || initialInput.limit);
  const limit = [0, 12, 24, 48, 96].includes(requestedLimit) ? requestedLimit : initialInput.limit;
  return {
    ...initialInput,
    all: params.get('all') === 'true',
    ...(params.get('q') ? { search: params.get('q')! } : {}),
    models: params.get('none') === 'true' ? [] : params.has('model') ? [...new Set(params.getAll('model'))].sort() : null,
    sort: params.get('sort') === 'release_date' && __USE_INTERNAL_MOCK__ ? 'release_date' : params.get('sort') === 'version' ? 'version' : 'short_name',
    direction: params.get('direction') === 'desc' ? 'desc' : 'asc',
    limit,
    skip: limit !== 0 && Number.isSafeInteger(offset) && offset >= 0 ? offset : 0,
  };
}
export function inputToHash(input: CatalogInput): string {
  const params = new URLSearchParams();
  if (input.search) params.set('q', input.search);
  if (input.all) params.set('all', 'true');
  if (input.models?.length === 0) params.set('none', 'true');
  [...new Set(input.models || [])].sort().forEach((value) => params.append('model', value));
  if (input.sort !== initialInput.sort) params.set('sort', input.sort);
  if (input.direction !== initialInput.direction) params.set('direction', input.direction);
  if (input.skip && input.limit !== 0) params.set('skip', String(input.skip));
  if (input.limit !== initialInput.limit) params.set('limit', input.limit === 0 ? 'all' : String(input.limit));
  return `#/${params.size ? `?${params}` : ''}`;
}

// Resolve names against the complete catalog options, before client pagination.
// Keep manual model selection independent so clearing search restores it.
export function applyModelSearch(input: CatalogInput, options: { model_id: string; short_name: string }[]): CatalogInput {
  const term = input.search?.trim().toLocaleLowerCase();
  if (!term) return input;
  return { ...input, models: options.filter(option =>
    (input.models === null || input.models.includes(option.model_id)) &&
    [option.model_id, option.short_name].some(name => name.toLocaleLowerCase().includes(term))
  ).map(option => option.model_id) };
}
