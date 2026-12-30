import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from './App';
const response = [{ name: 'A', nanoid: 'A-3', version: '3.0.0', is_latest_version: true, counts: { nodes: 2, properties: 3, relationships: 1 } }, { name: 'A', nanoid: 'A-2', version: '2.0.0', is_latest_version: false, counts: { nodes: 0, properties: 0, relationships: 0 } }];
const mount = () => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><App /></QueryClientProvider>);
beforeEach(() => { window.location.hash = '#/'; vi.stubGlobal('fetch', vi.fn().mockImplementation(() => Promise.resolve(new Response(JSON.stringify(response), { status: 200 })))); });
afterEach(() => vi.unstubAllGlobals());
it('opens the local backend Swagger directly in expanded and collapsed sidebars', async () => {
  mount();
  await screen.findByRole('article');
  const link = screen.getByRole('link', { name: 'API Documentation' });
  expect(link).toHaveAttribute('href', 'http://localhost:8000/docs');
  expect(link).toHaveAttribute('target', '_blank');
  expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  expect(link).not.toHaveAttribute('aria-disabled');
  expect(screen.queryByText(/API Documentation.*coming soon/)).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
  expect(screen.getByRole('link', { name: 'API Documentation' })).toBe(link);
});
it('toggles release-date sorting in mock mode and resets the page', async () => {
  vi.stubGlobal('__USE_INTERNAL_MOCK__', true);
  window.location.hash = '#/?all=true&skip=12';
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify([
    { ...response[0], mock_release_date: '01-05-2026' },
    { ...response[1], mock_release_date: '12-31-2025' },
  ]))));
  mount();
  await screen.findByRole('article', { name: 'A version 3.0.0' });
  await userEvent.click(screen.getByRole('button', { name: 'Release Date' }));
  expect(screen.getAllByRole('article')[0]).toHaveAttribute('aria-label', 'A version 2.0.0');
  expect(window.location.hash).toContain('sort=release_date');
  expect(window.location.hash).not.toContain('skip=');
  await userEvent.click(screen.getByRole('button', { name: /Release Date, ascending/ }));
  expect(screen.getAllByRole('article')[0]).toHaveAttribute('aria-label', 'A version 3.0.0');
  expect(screen.getByRole('button', { name: /Release Date, descending/ })).toHaveAttribute('aria-pressed', 'true');
});
it('keeps release-date sorting disabled for the real API', async () => {
  vi.stubGlobal('__USE_INTERNAL_MOCK__', false);
  mount();
  await screen.findByRole('article');
  expect(screen.getByRole('button', { name: 'Release Date' })).toBeDisabled();
});
it('renders API-backed cards and current-version controls', async () => {
  vi.stubGlobal('fetch', vi.fn().mockImplementation(() => Promise.resolve(new Response(JSON.stringify([response[0]])))));
  mount();
  expect(screen.getByRole('heading', { name: 'Browse Models' })).toBeInTheDocument();
  const card = await screen.findByRole('article', { name: 'A version 3.0.0' });
  expect(within(card).getByText('Nodes')).toBeInTheDocument();
  expect(within(card).getByRole('button', { name: 'View Details' })).toHaveAttribute('aria-disabled', 'true');
  expect(screen.getByRole('checkbox', { name: 'Include all versions' })).not.toBeChecked();
  expect(document.querySelector('.result-summary')).toHaveTextContent(/^1 Current Model$/);
  await userEvent.click(screen.getByRole('checkbox', { name: 'Include all versions' }));
  expect(document.querySelector('.result-summary')).toHaveTextContent(/^1 Model1 Model version$/);
});
it('includes older versions without refetching inventory', async () => {
  mount(); await screen.findByRole('article');
  await userEvent.click(screen.getByRole('checkbox', { name: 'Include all versions' }));
  expect(screen.getByRole('checkbox', { name: 'Include all versions' })).toBeChecked();
  await waitFor(() => expect(window.location.hash).toContain('all=true'));
  expect(await screen.findByRole('article', { name: 'A version 2.0.0' })).toBeInTheDocument();
  expect(fetch).toHaveBeenCalledTimes(1);
});
it('shows recoverable errors instead of empty success', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 503 })));
  mount(); expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load data');
  expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  expect(screen.queryByText('No models to display')).not.toBeInTheDocument();
});
it('selects models, preserves the URL, and clears back to all models', async () => {
  mount(); await screen.findByRole('article');
  await userEvent.click(screen.getByRole('button', { name: 'Models' }));
  expect(within(screen.getByRole('group', { name: 'Select up to two models' })).queryByRole('searchbox')).not.toBeInTheDocument();
  expect(screen.getByRole('searchbox', { name: 'Global Search' })).toBeDisabled();
  await userEvent.click(screen.getByRole('button', { name: 'A' }));
  expect(screen.getByRole('button', { name: 'A' })).toHaveAttribute('aria-pressed', 'true');
  expect(window.location.hash).toContain('model=A');
  await userEvent.keyboard('{Escape}');
  expect(screen.getByRole('button', { name: 'Models' })).toHaveFocus();
  await userEvent.click(screen.getByRole('button', { name: 'Clear model selection' }));
  expect(screen.getByText('Select your model(s), up to two maximum')).toBeInTheDocument();
  expect(window.location.hash).not.toContain('model=A');
});

it('limits explicit model selection to two and restores all models', async () => {
  vi.stubGlobal('fetch', vi.fn().mockImplementation(() => Promise.resolve(new Response(JSON.stringify(['A', 'B', 'C'].map(name => ({ ...response[0], name, nanoid: name })))))));
  mount();
  await screen.findByRole('article', { name: 'A version 3.0.0' });
  await userEvent.click(screen.getByRole('button', { name: 'Models' }));
  await userEvent.click(screen.getByRole('button', { name: 'A' }));
  await userEvent.click(screen.getByRole('button', { name: 'B' }));
  expect(screen.getByRole('button', { name: 'C' })).toBeDisabled();
  expect(screen.getAllByRole('article')).toHaveLength(2);
  await userEvent.keyboard('{Escape}');
  await userEvent.click(screen.getByRole('button', { name: 'Clear model selection' }));
  await userEvent.click(screen.getByRole('button', { name: 'Models' }));
  expect(screen.getAllByRole('article')).toHaveLength(3);
  expect(screen.getByRole('button', { name: 'C' })).toBeEnabled();
});

it('shows full model names in the menu and abbreviations after selection', async () => {
  vi.stubGlobal('fetch', vi.fn().mockImplementation(() => Promise.resolve(new Response(JSON.stringify(Object.entries({ C3DC: 'Childhood Cancer Clinical Data Commons', GDC: 'Genomic Data Commons', ICDC: 'Integrated Canine Data Commons', PSDC: 'Population Science Data Commons' }).map(([name, full_name]) => ({ ...response[0], name, full_name, nanoid: name })))))));
  mount();
  await screen.findByRole('article', { name: 'C3DC version 3.0.0' });
  await userEvent.click(screen.getByRole('button', { name: 'Models' }));
  for (const name of ['Childhood Cancer Clinical Data Commons', 'Genomic Data Commons', 'Integrated Canine Data Commons', 'Population Science Data Commons']) {
    expect(screen.getByRole('button', { name })).toBeInTheDocument();
  }
  await userEvent.click(screen.getByRole('button', { name: 'Population Science Data Commons' }));
  await userEvent.keyboard('{Escape}');
  expect(screen.getByRole('button', { name: 'Models' })).toHaveTextContent('PSDC');
  expect(window.location.hash).toContain('model=PSDC');
});

it('expands additional verified names and preserves unverified identifiers', async () => {
  vi.stubGlobal('fetch', vi.fn().mockImplementation(() => Promise.resolve(new Response(JSON.stringify(Object.entries({ 'CCDI-DCC': 'Childhood Cancer Data Initiative Data Coordinating Center', HTAN: 'Human Tumor Atlas Network', SDM: null, TEST: null }).map(([name, full_name]) => ({ ...response[0], name, full_name, nanoid: name })))))));
  mount();
  await screen.findByRole('article', { name: 'HTAN version 3.0.0' });
  await userEvent.click(screen.getByRole('button', { name: 'Models' }));
  expect(screen.getByRole('button', { name: 'Childhood Cancer Data Initiative Data Coordinating Center' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'SDM' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'TEST' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Human Tumor Atlas Network' }));
  await userEvent.keyboard('{Escape}');
  expect(screen.getByRole('button', { name: 'Models' })).toHaveTextContent('HTAN');
});

it('uses full names in cards and keeps model and version counts together', async () => {
  vi.stubGlobal('fetch', vi.fn().mockImplementation(() => Promise.resolve(new Response(JSON.stringify(response.map(row => ({ ...row, full_name: 'Full Model Name' })))))));
  mount();
  const card = await screen.findByRole('article', { name: 'A version 3.0.0' });
  expect(within(card).getByRole('heading', { name: 'A' })).toBeInTheDocument();
  expect(within(card).getByText('Full Model Name')).toBeInTheDocument();
  expect(card).toHaveClass('is-current');
  await userEvent.click(screen.getByRole('checkbox', { name: 'Include all versions' }));
  expect(await screen.findByRole('article', { name: 'A version 2.0.0' })).toHaveClass('is-historical');
  expect(document.querySelector('.result-summary')).toHaveTextContent(/^1 Model2 Model versions$/);
});

it('pages the inventory, changes page size, jumps, and resets model filters', async () => {
  const rows = Array.from({ length: 27 }, (_, index) => ({ ...response[0], name: `MODEL_${String(index).padStart(2, '0')}`, nanoid: `model-${index}` }));
  vi.stubGlobal('fetch', vi.fn().mockImplementation(() => Promise.resolve(new Response(JSON.stringify(rows)))));
  mount();
  const top = () => within(screen.getByRole('navigation', { name: 'Model pages' }));
  await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(12));
  expect(top().getByRole('button', { name: 'First page' })).toBeDisabled();
  await userEvent.click(top().getByRole('button', { name: 'Last page' }));
  await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(3));
  expect(top().getByRole('button', { name: 'Next page' })).toBeDisabled();
  const page = top().getByRole('textbox', { name: 'Page number' });
  await userEvent.clear(page); await userEvent.type(page, '2{Enter}');
  await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(12));
  expect(window.location.hash).toContain('skip=12');
  await userEvent.selectOptions(top().getByRole('combobox', { name: 'Cards per page' }), '24');
  await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(24));
  expect(window.location.hash).toContain('limit=24');
  await userEvent.selectOptions(top().getByRole('combobox', { name: 'Cards per page' }), '0');
  await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(27));
  expect(top().getByRole('button', { name: 'Next page' })).toBeDisabled();
  await userEvent.click(screen.getByRole('button', { name: 'Models' }));
  await userEvent.click(screen.getByRole('button', { name: 'MODEL_00' }));
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(1));
  expect(screen.queryByRole('button', { name: 'All Results' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Models' })).toHaveTextContent('MODEL_00');
  expect(screen.getByRole('checkbox', { name: 'Include all versions' })).toBeInTheDocument();
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('returns retired routes to the catalog and keeps View Details inert', async () => {
  window.location.hash = '#/model/A/3.0.0/node/study?all=true';
  mount();
  await screen.findByRole('article', { name: 'A version 3.0.0' });
  await waitFor(() => expect(window.location.hash).toBe('#/?all=true'));
  expect(screen.queryByRole('link', { name: 'View Details' })).not.toBeInTheDocument();
  for (const button of screen.getAllByRole('button', { name: 'View Details' })) {
    expect(button).not.toBeDisabled();
    expect(button).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(button);
  }
  expect(window.location.hash).toBe('#/?all=true');
  expect(screen.getByRole('heading', { name: 'Browse Models' })).toBeInTheDocument();
  expect(fetch).toHaveBeenCalledTimes(1);
});


it('keeps top and bottom pagers synchronized through navigation, page sizes and filters', async () => {
  const rows = Array.from({ length: 27 }, (_, index) => ({ ...response[0], name: `MODEL_${String(index).padStart(2, '0')}`, nanoid: `model-${index}` }));
  vi.stubGlobal('fetch', vi.fn().mockImplementation(() => Promise.resolve(new Response(JSON.stringify(rows)))));
  mount();
  await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(12));
  const top = () => within(screen.getByRole('navigation', { name: 'Model pages' }));
  const bottom = () => within(screen.getByRole('navigation', { name: 'Bottom model pages' }));
  const expectSynchronized = (page: string, size: string, first: boolean, last: boolean) => {
    for (const pager of [top(), bottom()]) {
      expect(pager.getByRole('textbox', { name: 'Page number' })).toHaveValue(page);
      expect(pager.getByRole('combobox', { name: 'Cards per page' })).toHaveValue(size);
      for (const name of ['First page', 'Previous page']) expect(pager.getByRole('button', { name })).toHaveProperty('disabled', first);
      for (const name of ['Next page', 'Last page']) expect(pager.getByRole('button', { name })).toHaveProperty('disabled', last);
    }
  };
  expectSynchronized('1', '12', true, false);
  await userEvent.click(bottom().getByRole('button', { name: 'Next page' }));
  expectSynchronized('2', '12', false, false);
  expect(screen.getAllByRole('article')[0]).toHaveAttribute('aria-label', 'MODEL_12 version 3.0.0');
  await userEvent.click(top().getByRole('button', { name: 'Last page' }));
  expectSynchronized('3', '12', false, true);
  expect(screen.getAllByRole('article')).toHaveLength(3);
  await userEvent.click(bottom().getByRole('button', { name: 'Previous page' }));
  expectSynchronized('2', '12', false, false);
  await userEvent.click(top().getByRole('button', { name: 'First page' }));
  expectSynchronized('1', '12', true, false);
  const jump = bottom().getByRole('textbox', { name: 'Page number' });
  await userEvent.clear(jump);
  await userEvent.type(jump, '3{Enter}');
  expectSynchronized('3', '12', false, true);
  for (const size of ['24', '48', '96', '0', '12']) {
    await userEvent.selectOptions(bottom().getByRole('combobox', { name: 'Cards per page' }), size);
    expectSynchronized('1', size, true, ['48', '96', '0'].includes(size));
    expect(screen.getAllByRole('article')).toHaveLength(size === '0' ? 27 : Math.min(27, Number(size)));
  }
  await userEvent.click(bottom().getByRole('button', { name: 'Last page' }));
  await userEvent.click(screen.getByRole('button', { name: 'Models' }));
  await userEvent.click(screen.getByRole('button', { name: 'MODEL_00' }));
  expectSynchronized('1', '12', true, true);
  expect(screen.getAllByRole('article')).toHaveLength(1);
});
