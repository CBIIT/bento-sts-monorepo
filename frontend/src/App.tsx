import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getInventory, deriveCatalog, inputFromHash, inputToHash, safeExternalUrl } from './api/client';
import type { Card, CatalogInput } from './api/client';
import './fonts.css';
import ResultsPagination from './components/ResultsPagination';

const asset = (name: string) => `/assets/mdb/${name}.svg`;

function useLocation() {
  const [location, setLocation] = useState(window.location.hash);
  useEffect(() => { const change = () => setLocation(window.location.hash); window.addEventListener('hashchange', change); return () => window.removeEventListener('hashchange', change); }, []);
  return location;
}
function ErrorState({ retry }: { retry: () => void }) {
  return <div className="usa-alert usa-alert--error" role="alert"><div className="usa-alert__body"><h2 className="usa-alert__heading">Unable to load data</h2><p className="usa-alert__text">We could not reach the model data. Your selection has been preserved.</p><button className="usa-button" onClick={retry}>Retry</button></div></div>;
}
function ModelCard({ card }: { card: Card }) {
  const external = safeExternalUrl(card.external_url);
  return <article className={`model-card ${card.is_current ? 'is-current' : 'is-historical'}`} aria-label={`${card.short_name} version ${card.version}`}>
    <div className="card-heading"><span className="entity-label">MODEL</span><h2>{card.short_name}</h2></div>
    <div className="version"><div className="version-line">{card.is_current && <span className="current-badge">current</span>}<span>v{card.version}</span></div>{card.release_date && <span>{card.release_date}</span>}</div>
    <p className="model-key">{card.display_name}{external && <> ; <a href={external} target="_blank" rel="noopener noreferrer">Resource Link <img src={asset('external')} alt="opens in a new tab" /></a></>}</p>
    <div className="card-bottom"><dl className="statistics"><div><dt>Nodes</dt><dd>{card.counts.nodes}</dd></div><div><dt>Properties</dt><dd>{card.counts.properties}</dd></div><div><dt>Relationships</dt><dd>{card.counts.relationships}</dd></div></dl><button type="button" className="details-link" aria-disabled="true">View Details <span className="details-arrow"><img src={asset('details-arrow')} alt="" /></span></button></div>
  </article>;
}
function Browse() {
  const hash = useLocation();
  const [input, setLocalInput] = useState<CatalogInput>(() => inputFromHash(window.location.hash));
  useEffect(() => { setLocalInput(inputFromHash(hash)); }, [hash]);
  const setInput = (next: CatalogInput | ((previous: CatalogInput) => CatalogInput)) => {
    const resolved = typeof next === 'function' ? next(input) : next;
    setLocalInput(resolved);
    window.location.hash = inputToHash(resolved);
  };
  const [filterOpen, setFilterOpen] = useState(false);
  const modelPickerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!filterOpen) return;
    const dismissOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !modelPickerRef.current?.contains(event.target)) {
        setFilterOpen(false);
      }
    };
    document.addEventListener('pointerdown', dismissOutside, true);
    return () => document.removeEventListener('pointerdown', dismissOutside, true);
  }, [filterOpen]);
  const inventoryQuery = useQuery({ queryKey: ['model-inventory'], queryFn: ({ signal }) => getInventory(signal), staleTime: 60_000 });
  const catalog = deriveCatalog(inventoryQuery.data || [], input);
  const query = { ...inventoryQuery, data: catalog };
  const catalogOptions = catalog.available_models;
  const update = (change: Partial<CatalogInput>) => setInput((previous) => ({ ...previous, ...change, skip: 0 }));
  const toggleModel = (model: string, enabled: boolean) => {
    const selected = new Set(input.models ?? []);
    if (enabled && selected.size < 2) selected.add(model); else if (!enabled) selected.delete(model);
    update({ models: selected.size ? [...selected].sort() : null, search: '' });
  };
  const options = catalogOptions;
  return <><header className="page-header browse-header">
    <h1>Browse Models</h1>
    <div className="header-controls">
      <div ref={modelPickerRef} className={`model-picker ${filterOpen ? 'is-expanded' : ''}`} onKeyDown={(event) => { if (event.key === 'Escape') { setFilterOpen(false); document.getElementById('model-picker-button')?.focus(); } }}>
        <button id="model-picker-button" className="model-picker-button" aria-label="Models" aria-expanded={filterOpen} aria-controls="model-filter" onClick={() => setFilterOpen(!filterOpen)}>
          <span>{input.models?.length && !filterOpen ? input.models.join(', ') : 'Select your model(s), up to two maximum'}</span>
          {(!input.models?.length || filterOpen) && <span className="model-picker-icon" aria-hidden="true"><img src={asset('select-arrow')} alt="" className={filterOpen ? undefined : 'point-down'} /></span>}
        </button>
        {!!input.models?.length && !filterOpen && <button className="model-picker-clear model-picker-icon" aria-label="Clear model selection" onClick={() => { update({ models: null, search: '' }); document.getElementById('model-picker-button')?.focus(); }}>×</button>}
        {filterOpen && <div id="model-filter" className="model-picker-options" role="group" aria-label="Select up to two models">
          {options.map((option) => <button key={option.model_id} type="button" aria-pressed={input.models?.includes(option.model_id) ?? false} disabled={!!input.models && input.models.length >= 2 && !input.models.includes(option.model_id)} onClick={() => toggleModel(option.model_id, !input.models?.includes(option.model_id))}>{option.display_name}</button>)}
        </div>}
      </div>
      <div className="version-controls"><label className="all-versions"><input type="checkbox" aria-label="Include all versions" checked={input.all} onChange={(event) => update({ all: event.target.checked })} /><span>Include all versions. Default shows current.</span></label>

      </div>
    </div>
    </header>
    <section className="content browse-content" aria-label="Model catalog">
      <div className="toolbar"><span>Sort by:</span>{([{ key: 'short_name', label: 'Short Name' }, { key: 'version', label: 'Release Version' }, { key: 'release_date', label: 'Release Date' }] as const).map(({ key, label }) => <button key={key} disabled={key === 'release_date' && !__USE_INTERNAL_MOCK__} title={key === 'release_date' && !__USE_INTERNAL_MOCK__ ? 'Release dates are not supplied by the model API' : undefined} className={`sort-button ${input.sort === key ? 'is-active' : ''}`} aria-pressed={input.sort === key} aria-label={input.sort === key ? `${label}, ${input.direction === 'asc' ? 'ascending' : 'descending'}. Reverse sort` : label} onClick={() => update({ sort: key, direction: input.sort === key ? input.direction === 'asc' ? 'desc' : 'asc' : 'asc' })}>{label}{input.sort === key && <img className={input.direction === 'desc' ? 'point-down' : ''} src={asset('sort-arrow')} alt="" />}</button>)}</div>
      {query.isPending ? <div className="loading" role="status">Loading models…</div> : query.isError ? <ErrorState retry={() => void query.refetch()} /> : <><div className="results-toolbar">        <div className="result-summary" aria-live="polite" aria-atomic="true">{inventoryQuery.data && !query.isError && <><span><strong>{query.data.counts.models}</strong> {input.all ? 'Model' : 'Current Model'}{query.data.counts.models === 1 ? '' : 's'}</span>{input.all && <span className="version-count"><strong>{query.data.counts.model_versions}</strong> Model version{query.data.counts.model_versions === 1 ? '' : 's'}</span>}</>}</div><ResultsPagination key={`${catalog.page.skip}/${catalog.page.limit}/${catalog.page.total}`} page={catalog.page} onChange={change => setInput(previous => ({ ...previous, ...change }))} /></div><p className="usa-sr-only" role="status">{query.data.page.total} matching model versions</p>{query.data.items.length ? <div className="card-grid">{query.data.items.map((card) => <ModelCard key={card.version_id} card={card} />)}</div> : <div className="empty-state"><h2>No models to display</h2><p>Change your search or model selection to see available models.</p><button className="usa-button" onClick={() => update({ models: null, search: '' })}>Show all models</button></div>}<div className="results-toolbar results-toolbar-bottom"><ResultsPagination label="Bottom model pages" key={`${catalog.page.skip}/${catalog.page.limit}/${catalog.page.total}`} page={catalog.page} onChange={change => setInput(previous => ({ ...previous, ...change }))} /></div></>}
    </section></>;
}
function BrowseSidebar({ open, setOpen }: { open: boolean; setOpen: (value: boolean) => void }) {
  const [collapsed, setCollapsed] = useState(false);
  const docsUrl = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)
    ? 'http://localhost:8000/docs' : '/docs';
  return <aside className={`sidebar browse-sidebar ${open ? 'is-open' : ''} ${collapsed ? 'is-collapsed' : ''}`}>
    <div className="brand"><a href="#/" aria-label="MDB STS home"><img className="brand-full" src={asset('logo')} alt="MDB STS" /><img className="brand-compact" src={asset('logo-compact')} alt="MDB STS" /></a><button className="collapse-sidebar" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}><img src={asset(collapsed ? 'expand' : 'collapse')} alt="" /></button><button className="mobile-menu" aria-expanded={open} aria-controls="main-navigation" onClick={() => setOpen(!open)}>{open ? 'Close menu' : 'Menu'}</button></div>
    <nav id="main-navigation" aria-label="Main navigation"><p className="nav-caption">Explore</p><a className="nav-item active" aria-label="Browse Models" title="Browse Models" href="#/" aria-current="page"><img className="browse-expanded-icon" src={asset('browse')} alt="" /><img className="browse-collapsed-icon" src={asset('browse-inactive')} alt="" /><span>Browse Models</span></a>
      <span className="nav-item unavailable" aria-disabled="true" title="Search Terms is not available yet"><img src={asset('terms')} alt="" /><span>Search Terms</span></span>
      <span className="nav-item unavailable" aria-disabled="true" title="Compare Models is not available yet"><img src={asset('compare')} alt="" /><span>Compare Models</span></span>
      <a className="nav-item api-documentation" href={docsUrl} target="_blank" rel="noopener noreferrer" aria-label="API Documentation" title="API Documentation (opens in a new tab)"><img src={asset('api-documentation')} alt="" /><span>API Documentation</span></a>
      <div className="global-search"><span className="nav-item unavailable" aria-disabled="true" title="Global Search is not available yet"><img src={asset('search')} alt="" /><span>Global Search</span></span><input type="search" aria-label="Global Search" placeholder="Search all of MDB-STS" disabled title="Global Search is not available yet" /></div>
      <p className="usa-sr-only">Search Terms, Compare Models, and Global Search are coming soon.</p>
    </nav>
  </aside>;
}
// Unknown or retired routes return to the catalog while preserving catalog state.
export default function App() {
  const hash = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  useEffect(() => {
    if (hash.split('?')[0] !== '#/' && hash !== '') {
      window.history.replaceState(null, '', inputToHash(inputFromHash(hash)));
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    }
  }, [hash]);
  return <><a className="usa-skipnav" href="#main" onClick={(event) => { event.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to main content</a><div className="app-layout landing-layout"><BrowseSidebar open={sidebarOpen} setOpen={setSidebarOpen} /><main id="main" tabIndex={-1}><Browse /></main></div></>;
}
