import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getInventory, deriveCatalog, inputFromHash, inputToHash, safeExternalUrl } from './api/client';
import type { Card, CatalogInput } from './api/client';
import './fonts.css';
import EntityDetail from './features/details/EntityDetail';
import { parseDetailRoute } from './api/details';

const asset = (name: string) => `/assets/mdb/${name}.svg`;

function useLocation() {
  const [location, setLocation] = useState(window.location.hash);
  useEffect(() => { const change = () => setLocation(window.location.hash); window.addEventListener('hashchange', change); return () => window.removeEventListener('hashchange', change); }, []);
  return location;
}
function ErrorState({ retry }: { retry: () => void }) {
  return <div className="usa-alert usa-alert--error" role="alert"><div className="usa-alert__body"><h2 className="usa-alert__heading">Unable to load data</h2><p className="usa-alert__text">We could not reach the model data. Your selection has been preserved.</p><button className="usa-button" onClick={retry}>Retry</button></div></div>;
}
function ModelCard({ card, returnQuery }: { card: Card; returnQuery: string }) {
  const external = safeExternalUrl(card.external_url);
  return <article className="model-card" aria-label={`${card.short_name} version ${card.version}`}>
    <div className="card-heading"><span className="entity-label">MODEL</span><h2>{card.display_name}</h2></div>
    <div className="version">{card.is_current && <span>current</span>}<span>v{card.version}</span>{card.release_date && <span>{card.release_date}</span>}</div>
    <p className="model-key">{card.short_name}{external && <> ; <a href={external} target="_blank" rel="noopener noreferrer">Resource Link <img src={asset('external')} alt="opens in a new tab" /></a></>}</p>
    <div className="card-bottom"><dl className="statistics"><div><dt>Nodes</dt><dd>{card.counts.nodes}</dd></div><div><dt>Properties</dt><dd>{card.counts.properties}</dd></div><div><dt>Relationships</dt><dd>{card.counts.relationships}</dd></div></dl><a className="details-link" href={`#/model/${encodeURIComponent(card.model_id)}/${encodeURIComponent(card.version)}${returnQuery}`}>View Details <span className="details-arrow"><img src={asset('details-arrow')} alt="" /></span></a></div>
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
    update({ models: [...selected].sort() });
  };
  const options = catalogOptions;
  return <><header className="page-header browse-header">
    <h1>Browse Models</h1>
    <div className="header-controls">
      <div ref={modelPickerRef} className="model-picker" onKeyDown={(event) => { if (event.key === 'Escape') { setFilterOpen(false); document.getElementById('model-picker-button')?.focus(); } }}>
        <button id="model-picker-button" className="model-picker-button" aria-label="Models" aria-expanded={filterOpen} aria-controls="model-filter" onClick={() => setFilterOpen(!filterOpen)}>
          <span>{input.models?.length ? input.models.join(', ') : input.models?.length === 0 ? 'No models selected' : 'Select your model(s), up to two maximum'}</span>
          <img src={asset('select-arrow')} alt="" className={filterOpen ? '' : 'point-down'} />
        </button>
        {filterOpen && <fieldset id="model-filter" className="filter-panel"><legend>Include models</legend>
          <label htmlFor="model-filter-search">Find models</label><input id="model-filter-search" type="search" placeholder="Search model names" value={input.search ?? ''} onChange={(event) => update({ search: event.target.value })} />
          <p className="selection-help">Choose up to two models, or show all models.</p>
          <div className="filter-actions"><button className="text-button" onClick={() => update({ models: null, search: '' })}>Show all models</button><button className="text-button" onClick={() => update({ models: [] })}>Clear model selection</button></div>
          <div className="filter-options">{options.filter(option => option.short_name.toLowerCase().includes((input.search ?? '').toLowerCase())).map((option) => <label key={option.model_id}><input type="checkbox" checked={input.models?.includes(option.model_id) ?? false} disabled={!!input.models && input.models.length >= 2 && !input.models.includes(option.model_id)} onChange={(event) => toggleModel(option.model_id, event.target.checked)} />{option.short_name}</label>)}</div>
          <button className="text-button" onClick={() => setFilterOpen(false)}>Done</button>
        </fieldset>}
      </div>
      <div className="version-controls"><label className="all-versions"><input type="checkbox" aria-label="Include all versions" checked={input.all} onChange={(event) => update({ all: event.target.checked })} /><span>Include all versions. Default shows current.</span></label>
        <div className="result-summary" aria-live="polite" aria-atomic="true">{inventoryQuery.data && !query.isError && <><strong>{input.all ? query.data.counts.model_versions : query.data.counts.models}</strong> {input.all ? 'Model versions' : 'Current models'}</>}</div>
      </div>
    </div>
    </header>
    <section className="content browse-content" aria-label="Model catalog">
      <div className="toolbar"><span>Sort by:</span>{([{ key: 'short_name', label: 'Short Name' }, { key: 'version', label: 'Release Version' }] as const).map(({ key, label }) => <button key={key} className={`sort-button ${input.sort === key ? 'is-active' : ''}`} aria-pressed={input.sort === key} aria-label={input.sort === key ? `${label}, ${input.direction === 'asc' ? 'ascending' : 'descending'}. Reverse sort` : label} onClick={() => update({ sort: key, direction: input.sort === key ? input.direction === 'asc' ? 'desc' : 'asc' : 'asc' })}>{label}{input.sort === key && <img className={input.direction === 'desc' ? 'point-down' : ''} src={asset('sort-arrow')} alt="" />}</button>)}<button className="sort-button" disabled title="Release dates are not supplied by the model API">Release Date</button></div>
      {query.isPending ? <div className="loading" role="status">Loading models…</div> : query.isError ? <ErrorState retry={() => void query.refetch()} /> : <><p className="usa-sr-only" role="status">{query.data.page.total} matching model versions</p>{query.data.items.length ? <div className="card-grid">{query.data.items.map((card) => <ModelCard key={card.version_id} card={card} returnQuery={hash.includes('?') ? `?${hash.split('?')[1]}` : ''} />)}</div> : <div className="empty-state"><h2>No models to display</h2><p>Change your search or model selection to see available models.</p><button className="usa-button" onClick={() => update({ models: null, search: '' })}>Show all models</button></div>}<nav className="pagination" aria-label="Model pages"><button disabled={input.skip === 0} onClick={() => setInput((previous) => ({ ...previous, skip: Math.max(0, previous.skip - previous.limit) }))}>Previous</button><span>{query.data.page.total ? `${input.skip + 1}–${Math.min(input.skip + input.limit, query.data.page.total)} of ${query.data.page.total}` : '0 results'}</span><button disabled={input.skip + input.limit >= query.data.page.total} onClick={() => setInput((previous) => ({ ...previous, skip: previous.skip + previous.limit }))}>Next</button></nav></>}
    </section></>;
}
function BrowseSidebar({ open, setOpen, browseHref = "#/" }: { open: boolean; setOpen: (value: boolean) => void; browseHref?: string }) {
  const [collapsed, setCollapsed] = useState(false);
  return <aside className={`sidebar browse-sidebar ${open ? 'is-open' : ''} ${collapsed ? 'is-collapsed' : ''}`}>
    <div className="brand"><a href="#/" aria-label="MDB STS home"><img src={asset('logo')} alt="MDB STS" /></a><button className="collapse-sidebar" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}><img src={asset('collapse')} alt="" /></button><button className="mobile-menu" aria-expanded={open} aria-controls="main-navigation" onClick={() => setOpen(!open)}>{open ? 'Close menu' : 'Menu'}</button></div>
    <nav id="main-navigation" aria-label="Main navigation"><p className="nav-caption">Explore</p><a className="nav-item active" href={browseHref} aria-current="page"><img src={asset('browse')} alt="" /><span>Browse Models</span></a>
      <span className="nav-item unavailable" aria-disabled="true" title="Search Terms is not available yet"><img src={asset('terms')} alt="" /><span>Search Terms</span></span>
      <span className="nav-item unavailable" aria-disabled="true" title="Compare Models is not available yet"><img src={asset('compare')} alt="" /><span>Compare Models</span></span>
      <div className="global-search"><span className="nav-item unavailable" aria-disabled="true" title="Global Search is not available yet"><img src={asset('search')} alt="" /><span>Global Search</span></span><button disabled title="Global Search is not available yet">Search all of MDB-STS</button></div>
      <p className="usa-sr-only">Search Terms, Compare Models, and Global Search are coming soon.</p>
    </nav>
  </aside>;
}
export default function App() {
  const hash = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const detail = parseDetailRoute(hash);
  const returnParams = new URLSearchParams(detail?.query);
  returnParams.delete("view");
  const browseHref = `#/${returnParams.size ? `?${returnParams}` : ""}`;
  return <><a className="usa-skipnav" href="#main" onClick={(event) => { event.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to main content</a><div className={`app-layout landing-layout ${detail ? 'entity-layout' : ''}`}><BrowseSidebar open={sidebarOpen} setOpen={setSidebarOpen} browseHref={browseHref} /><main id="main" tabIndex={-1}>{detail ? <EntityDetail key={`${detail.model}/${detail.version}`} route={detail} /> : <Browse />}</main></div></>;
}
