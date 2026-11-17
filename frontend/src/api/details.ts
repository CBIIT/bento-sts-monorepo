import type { components } from './schema';
import { getJson } from './client';

export type Property = components['schemas']['PropertyResponse'];
export type Term = components['schemas']['Term'];
export type CDE = components['schemas']['CDEPermissibleValues'];
export type CDEAssociation = components['schemas']['CDE'];
export const getPropertyCDEs = (model: string, version: string, node: string, property: string, signal?: AbortSignal) => getList<CDEAssociation>(`${modelPath(model, version)}/node/${encodeURIComponent(node)}/property/${encodeURIComponent(property)}/cdes`, signal, 'No associated CDEs.');
export function cdeHref(route: DetailRoute, cde: CDEAssociation): string {
  const [path, query] = detailHref(route, route.node, route.property).split('?');
  return `${path}/cde/${encodeURIComponent(cde.CDECode)}/${encodeURIComponent(cde.CDEVersion!)}${query ? `?${query}` : ''}`;
}
export type ModelRelationship = components['schemas']['RelationshipResponse'];
export const getRelationships = (model: string, version: string, signal?: AbortSignal) => getList<ModelRelationship>(`${modelPath(model, version)}/relationships`, signal, 'No relationships.');
export const modelPath = (model: string, version: string) => `/api/v2/model/${encodeURIComponent(model)}/version/${encodeURIComponent(version)}`;
export const propertiesPath = (model: string, version: string, node: string) => `${modelPath(model, version)}/node/${encodeURIComponent(node)}/properties`;
export const termsPath = (model: string, version: string, node: string, property: string) => `${modelPath(model, version)}/node/${encodeURIComponent(node)}/property/${encodeURIComponent(property)}/terms`;

async function getList<T>(url: string, signal?: AbortSignal, emptyDetail = 'Not found.'): Promise<T[]> {
  const response = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  const body = await response.json();
  if (response.status === 404 && body.detail === emptyDetail) return [];
  if (!response.ok) throw new Error(`The request could not be completed (${response.status}). Please try again.`);
  if (!Array.isArray(body)) throw new Error('Invalid detail response.');
  return body;
}
export const getProperties = (model: string, version: string, node: string, signal?: AbortSignal) => getList<Property>(propertiesPath(model, version, node), signal);
export const getTerms = (model: string, version: string, node: string, property: string, signal?: AbortSignal) => getList<Term>(termsPath(model, version, node, property), signal, 'Property exists, but does not use an acceptable value set.');
export const getCDE = (id: string, version: string, signal?: AbortSignal) => getJson<CDE[]>(`/api/v2/terms/cde-pvs/${encodeURIComponent(id)}/${encodeURIComponent(version)}/pvs`, signal);
export const requiredLabel = (value: Property['is_required']) => value == null ? 'not specified' : value === true ? 'yes' : value === false ? 'no' : String(value).toLowerCase();

export type DetailRoute = { model: string; version: string; node?: string; property?: string; term?: string; cde?: string; cdeVersion?: string; query: string; relationships: boolean };
export function parseDetailRoute(hash: string): DetailRoute | null {
  const [path, query = ''] = hash.split('?');
  const parts = path.split('/');
  if (parts[0] !== '#' || parts[1] !== 'model' || !parts[2] || !parts[3]) return null;
  try {
    const route: DetailRoute = { model: decodeURIComponent(parts[2]), version: decodeURIComponent(parts[3]), query, relationships: new URLSearchParams(query).get('view') === 'relationships' };
    if (parts.length === 4) return route;
    if (parts[4] !== 'node' || !parts[5]) return null;
    route.node = decodeURIComponent(parts[5]);
    if (parts.length === 6) return route;
    if (parts[6] !== 'property' || !parts[7]) return null;
    route.property = decodeURIComponent(parts[7]);
    if (parts.length === 8) return route;
    if (parts[8] === 'term' && parts[9] && parts.length === 10) route.term = decodeURIComponent(parts[9]);
    else if (parts[8] === 'cde' && parts[9] && parts[10] && parts.length === 11) { route.cde = decodeURIComponent(parts[9]); route.cdeVersion = decodeURIComponent(parts[10]); }
    else return null;
    return route;
  } catch { return null; }
}
export function detailHref(route: DetailRoute, node?: string, property?: string, term?: string): string {
  const segments = ['#', 'model', encodeURIComponent(route.model), encodeURIComponent(route.version)];
  if (node) segments.push('node', encodeURIComponent(node));
  if (property) segments.push('property', encodeURIComponent(property));
  if (term) segments.push('term', encodeURIComponent(term));
  const params = new URLSearchParams(route.query); params.delete('view');
  return `${segments.join('/')}${params.size ? `?${params}` : ''}`;
}
