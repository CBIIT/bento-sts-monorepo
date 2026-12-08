import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from '../../App';
import { detailHref, parseDetailRoute } from '../../api/details';
const model = { name: 'PSDC', nanoid: 'psdc', version: '1.0.0', is_latest_version: true, counts: { nodes: 2, properties: 2, relationships: 1 } };
const property = { type: 'Property', model: 'PSDC', handle: 'study_design', nanoid: 'prop', value_domain: 'value_set', is_required: 'Preferred', is_key: true, desc: 'The study design.' };
beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  window.location.hash = '#/model/PSDC/1.0.0?all=true';
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    const body = url.includes('include_counts') ? [model] : url.endsWith('/cdes') ? [{ CDECode: '16979765', CDEVersion: '1', CDEFullName: 'Research Activity Study Design Type' }, { CDECode: 'other', CDEVersion: '2', CDEFullName: 'Another association' }] : url.endsWith('/pvs') ? [{ CDECode: '16979765', CDEVersion: '1', CDEFullName: 'Research Activity Study Design Type', permissibleValues: [{ value: 'Observational', ncit_concept_code: 'C16084' }] }, { CDECode: '16979765', CDEVersion: '1', CDEFullName: 'Research Activity Study Design Type', permissibleValues: [{ value: 'Interventional' }] }] : url.endsWith('/relationships') ? [{ source: 'study', target: 'program', handle: 'belongs_to', multiplicity: 'many_to_one' }] : url.endsWith('/nodes') ? [{ handle: 'study', version: '1.0.0' }, { handle: 'program', version: '1.0.0' }] : url.endsWith('/properties') ? [property] : url.endsWith('/terms') ? [{ value: 'Clinical Trial', nanoid: 'term1', origin_name: 'NCIt', origin_id: 'C71104' }] : {};
    return new Response(JSON.stringify(body));
  }));
});
afterEach(() => vi.unstubAllGlobals());
const mount = () => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><App detailsEnabled /></QueryClientProvider>);
it('shows Figma node groups and one-node-at-a-time controls', async () => {
  mount();
  const group = await screen.findByRole('region', { name: 'study' });
  expect(await within(group).findByText('req: preferred')).toBeVisible();
  expect(within(group).getByText('key property')).toBeVisible();
  await userEvent.click(screen.getByRole('checkbox', { name: /Display one node/ }));
  expect(within(screen.getByRole('region', { name: 'program' })).getByRole('button')).toHaveAttribute('aria-expanded', 'false');
  await userEvent.click(within(screen.getByRole('region', { name: 'program' })).getByRole('button'));
  expect(within(group).getByRole('button')).toHaveAttribute('aria-expanded', 'false');
});
it('navigates model → node → property → term and retains catalog state', async () => {
  mount();
  const group = await screen.findByRole('region', { name: 'study' });
  await userEvent.click(within(group).getByRole('link', { name: 'Node Detail' }));
  await screen.findByRole('heading', { name: 'study', level: 1 });
  await userEvent.click(await screen.findByRole('link', { name: 'Property Detail' }));
  expect(await screen.findByText('The study design.')).toBeVisible();
  await userEvent.click(await screen.findByRole('link', { name: 'Term Definition' }));
  expect(await screen.findByRole('heading', { name: 'Clinical Trial', level: 1 })).toBeVisible();
  expect(screen.getByText('C71104', { selector: 'dd' })).toBeVisible();
  expect(window.location.hash).toContain('all=true');
});
it('renders directed API relationships and supports PDF export', async () => {
  const print = vi.spyOn(window, 'print').mockImplementation(() => {});
  mount();
  await screen.findByRole('region', { name: 'study' });
  await userEvent.click(screen.getByRole('link', { name: 'Relationships' }));
  await userEvent.click(await screen.findByText('View relationship list (1)'));
  expect(screen.getByText(/belongs_to · many_to_one/)).toBeVisible();
  expect(screen.getAllByRole('link', { name: /View Detail/ })).toHaveLength(2);
  await userEvent.click(screen.getByRole('button', { name: 'PDF Export' }));
  expect(print).toHaveBeenCalledOnce(); print.mockRestore();
});
it('preserves a property-service error rather than presenting an empty property list', async () => {
  window.location.hash = '#/model/PSDC/1.0.0/node/study';
  const original = fetch;
  vi.stubGlobal('fetch', vi.fn((url: string) => url.endsWith('/properties') ? Promise.resolve(new Response('{}', { status: 503 })) : original(url)));
  mount();
  expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load data');
  expect(screen.queryByText('No properties in this node.')).not.toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole('button', { name: 'Retry' })).toBeVisible());
});
it('parses encoded route segments and rejects malformed links', () => {
  const route = parseDetailRoute('#/model/A%2FB/1.0/node/study/property/a%2Fb?all=true&view=relationships')!;
  expect(route.property).toBe('a/b');
  expect(detailHref(route, 'study', 'a/b')).toBe('#/model/A%2FB/1.0/node/study/property/a%2Fb?all=true');
  expect(parseDetailRoute('#/model/A/1/node/%ZZ')).toBeNull();
});

it('distinguishes relationship failures from models with no edges', async () => {
  window.location.hash = '#/model/PSDC/1.0.0?view=relationships';
  const original = fetch;
  vi.stubGlobal('fetch', vi.fn((url: string) => url.endsWith('/cdes') ? [{ CDECode: '16979765', CDEVersion: '1', CDEFullName: 'Research Activity Study Design Type' }, { CDECode: 'other', CDEVersion: '2', CDEFullName: 'Another association' }] : url.endsWith('/pvs') ? [{ CDECode: '16979765', CDEVersion: '1', CDEFullName: 'Research Activity Study Design Type', permissibleValues: [{ value: 'Observational', ncit_concept_code: 'C16084' }] }, { CDECode: '16979765', CDEVersion: '1', CDEFullName: 'Research Activity Study Design Type', permissibleValues: [{ value: 'Interventional' }] }] : url.endsWith('/relationships') ? Promise.resolve(new Response('{}', { status: 503 })) : original(url)));
  mount();
  expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load relationships');
  expect(screen.queryByText('No relationships in this model version.')).not.toBeInTheDocument();
});


it('links every exact CDE association and displays all legacy PV response rows', async () => {
  window.location.hash = '#/model/PSDC/1.0.0/node/study/property/study_design?all=true';
  mount();
  const links = await screen.findAllByRole('link', { name: 'CDE Detail' });
  expect(links).toHaveLength(2);
  await userEvent.click(links[0]);
  expect(await screen.findByRole('heading', { name: 'CDE 16979765' })).toBeVisible();
  expect(await screen.findByText('Research Activity Study Design Type', { selector: 'dd' })).toBeVisible();
  expect(screen.getByText('Observational')).toBeVisible();
  expect(screen.getByText('Interventional')).toBeVisible();
  expect(window.location.hash).toContain('all=true');
});
it('does not allow an unrelated CDE to masquerade as a property association', async () => {
  window.location.hash = '#/model/PSDC/1.0.0/node/study/property/study_design/cde/16979765/99';
  mount();
  expect(await screen.findByRole('heading', { name: 'CDE is not associated with this property' })).toBeVisible();
});
it('keeps CDE association service errors distinct from no association', async () => {
  window.location.hash = '#/model/PSDC/1.0.0/node/study/property/study_design';
  const original = fetch;
  vi.stubGlobal('fetch', vi.fn((url: string) => url.endsWith('/cdes') ? Promise.resolve(new Response('{}', { status: 503 })) : original(url)));
  mount();
  expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load data');
  expect(screen.queryByText('No associated CDE')).not.toBeInTheDocument();
});
