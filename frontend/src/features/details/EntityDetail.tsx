import { lazy, Suspense, useState } from 'react';
import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getModelDetail, safeExternalUrl } from '../../api/client';
import { cdeHref, detailHref, getCDE, getPropertyCDEs, getProperties, getTerms, requiredLabel } from '../../api/details';
import type { DetailRoute, Property, Term } from '../../api/details';
import './details.css';
const RelationshipGraph = lazy(() => import('./RelationshipGraph').then(module => ({ default: module.RelationshipGraph })));

const icon = (name: string) => `/assets/mdb/detail/${name}.svg`;
function Arrow() { return <span className="entity-arrow"><img src={icon('arrow')} alt="" /></span>; }
function Retry({ retry }: { retry: () => void }) { return <div className="entity-error" role="alert"><h2>Unable to load data</h2><p>This information could not be retrieved. Please try again.</p><button onClick={retry}>Retry</button></div>; }
function Missing({ title, children }: { title: string; children?: ReactNode }) { return <div className="entity-empty"><h2>{title}</h2>{children && <p>{children}</p>}</div>; }
function Description({ text, definition = false }: { text?: string | null; definition?: boolean }) { return <section className="entity-description"><h2>{definition ? 'Definition' : 'Description'}</h2><p>{text || `${definition ? 'Definition' : 'Description'} not provided.`}</p></section>; }
function Field({ label, children }: { label: string; children: ReactNode }) { return <div className="entity-field"><dt>{label}</dt><dd>{children}</dd></div>; }
function PropertyRows({ properties, route, node, links = true }: { properties: Property[]; route: DetailRoute; node: string; links?: boolean }) {
  return <div className="property-rows">{properties.map((property, index) => <div className="property-row" key={property.nanoid || `${property.handle}-${index}`}>
    <a className="property-name" href={detailHref(route, node, property.handle!)}>{property.handle || 'Unnamed property'}</a>
    <div className="property-badges"><span className="type-badge">{property.value_domain === 'value_set' ? 'list: enum' : `type: ${property.value_domain}`}</span><span className="required-badge">req: {requiredLabel(property.is_required)}</span>{property.is_key && <span className="key-badge">key property</span>}</div>
    {links && <a className="entity-detail-link" href={detailHref(route, node, property.handle!)}>Property Detail <Arrow /></a>}
  </div>)}</div>;
}
function NodeGroup({ node, route, expanded, onToggle }: { node: string; route: DetailRoute; expanded: boolean; onToggle: () => void }) {
  const properties = useQuery({ queryKey: ['node-properties', route.model, route.version, node], queryFn: ({ signal }) => getProperties(route.model, route.version, node, signal), enabled: expanded, retry: false });
  return <section className="node-group" aria-label={node}>
    <div className="node-group-header"><button aria-expanded={expanded} aria-controls={`properties-${encodeURIComponent(node)}`} onClick={onToggle}><span>{node}</span><img className={expanded ? '' : 'is-closed'} src={icon('expand')} alt="" /></button><div className="node-group-summary"><span className="node-description">{properties.data ? `${properties.data.length} properties` : 'Node properties'}</span><a className="entity-detail-link" href={detailHref(route, node)}>Node Detail <Arrow /></a></div></div>
    {expanded && <div id={`properties-${encodeURIComponent(node)}`}>{properties.isPending ? <p className="entity-status" role="status">Loading properties…</p> : properties.isError ? <Retry retry={() => void properties.refetch()} /> : properties.data.length ? <PropertyRows properties={properties.data} route={route} node={node} links={false} /> : <p className="entity-status">No properties in this node.</p>}</div>}
  </section>;
}
function NodeInventory({ nodes, route }: { nodes: { handle?: string | null }[]; route: DetailRoute }) {
  const [single, setSingle] = useState(false);
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<string | null>(nodes[0]?.handle || null);
  return <><div className="nodes-toolbar"><h2>Nodes &amp; Properties <strong>({nodes.length} Nodes)</strong></h2><label><input type="checkbox" checked={single} onChange={event => setSingle(event.target.checked)} /> Display one node at a time. Default shows all.</label></div><div className="node-list">{nodes.map((node, index) => { const name = node.handle || ''; return <NodeGroup key={`${name}-${index}`} node={name} route={route} expanded={single ? selected === name : !closed.has(name)} onToggle={() => single ? setSelected(selected === name ? null : name) : setClosed(previous => { const next = new Set(previous); if (next.has(name)) next.delete(name); else next.add(name); return next; })} />; })}</div></>;
}
function NodePage({ route }: { route: DetailRoute }) {
  const query = useQuery({ queryKey: ['node-properties', route.model, route.version, route.node], queryFn: ({ signal }) => getProperties(route.model, route.version, route.node!, signal), retry: false });
  return <><Description />{query.isPending ? <p role="status">Loading properties…</p> : query.isError ? <Retry retry={() => void query.refetch()} /> : <><h2 className="entity-section-title">Properties ({query.data.length})</h2><div className="node-list">{query.data.length ? <PropertyRows route={route} node={route.node!} properties={query.data} /> : <p className="entity-status">No properties in this node.</p>}</div></>}</>;
}
function TermPage({ term }: { term: Term }) {
  return <><Description definition /><dl className="entity-fields"><Field label="VM Long Name">{term.value}</Field><Field label="VM Public ID">{term.origin_name.toLowerCase().includes('cadsr') ? term.origin_id || 'Not provided' : 'Not provided'}</Field><Field label="Origin">{term.origin_name}</Field><Field label="Version">{term.origin_version || 'Not provided'}</Field><Field label="Concept Codes">{term.origin_name.toLowerCase() === 'ncit' ? term.origin_id : 'Not provided'}</Field></dl></>;
}
function CDEPage({ route }: { route: DetailRoute }) {
  const query = useQuery({ queryKey: ['cde', route.cde, route.cdeVersion], queryFn: ({ signal }) => getCDE(route.cde!, route.cdeVersion!, signal), retry: false });
  if (query.isPending) return <p role="status">Loading CDE…</p>;
  if (query.isError) return <Retry retry={() => void query.refetch()} />;
  const matches = query.data.filter(item => item.CDECode === route.cde && item.CDEVersion === route.cdeVersion);
  const cde = matches[0];
  // The legacy CDE-PV endpoint may return a separate row for each value.
  const values = [...new Map(matches.flatMap(item => item.permissibleValues).map(value => [value.value, value])).values()];
  if (!cde) return <Missing title="CDE not found" />;
  return <><Description definition /><dl className="entity-fields"><Field label="Public ID">{cde.CDECode}</Field><Field label="Long Name">{cde.CDEFullName}</Field><Field label="Version">{cde.CDEVersion}</Field><Field label="Origin">caDSR</Field><Field label="Acceptable Values">{values.length === 0 ? 'No permissible values recorded' : ''}</Field>{values.map((value, index) => <Field label="" key={`${value.value}-${index}`}><span>{value.value}</span>{value.ncit_concept_code && <span className="concept-code">{value.ncit_concept_code}</span>}</Field>)}</dl></>;
}
function PropertyPage({ route }: { route: DetailRoute }) {
  const properties = useQuery({ queryKey: ['node-properties', route.model, route.version, route.node], queryFn: ({ signal }) => getProperties(route.model, route.version, route.node!, signal), retry: false });
  const property = properties.data?.find(item => item.handle === route.property);
  const cdes = useQuery({ queryKey: ['property-cdes', route.model, route.version, route.node, route.property], queryFn: ({ signal }) => getPropertyCDEs(route.model, route.version, route.node!, route.property!, signal), enabled: !!property && !route.term, retry: false });
  const terms = useQuery({ queryKey: ['property-terms', route.model, route.version, route.node, route.property], queryFn: ({ signal }) => getTerms(route.model, route.version, route.node!, route.property!, signal), enabled: !!property, retry: false });
  if (properties.isPending) return <p role="status">Loading property…</p>;
  if (properties.isError) return <Retry retry={() => void properties.refetch()} />;
  if (!property) return <Missing title="Property not found" />;
  if (route.cde) {
    if (cdes.isPending) return <p role="status">Loading CDE association…</p>;
    if (cdes.isError) return <Retry retry={() => void cdes.refetch()} />;
    if (!cdes.data?.some(cde => cde.CDECode === route.cde && cde.CDEVersion === route.cdeVersion)) return <Missing title="CDE is not associated with this property" />;
    return <CDEPage route={route} />;
  }
  if (route.term) {
    if (terms.isPending) return <p role="status">Loading term…</p>;
    if (terms.isError) return <Retry retry={() => void terms.refetch()} />;
    const term = terms.data?.find((item, index) => (item.nanoid || String(index)) === route.term);
    return term ? <TermPage term={term} /> : <Missing title="Term not found" />;
  }
  return <><Description text={property.desc} /><dl className="entity-fields">{cdes.isPending ? <Field label="CDE-ID"><span role="status">Loading CDE associations…</span></Field> : cdes.isError ? <Field label="CDE-ID"><Retry retry={() => void cdes.refetch()} /></Field> : !cdes.data?.length ? <Field label="CDE-ID">No associated CDE</Field> : cdes.data.map(cde => <Field label="CDE-ID" key={`${cde.CDECode}-${cde.CDEVersion}`}><div className="property-cde"><div>{cde.CDEVersion ? <a href={cdeHref(route, cde)}>{cde.CDECode}</a> : <span>{cde.CDECode}</span>}<span>Version: {cde.CDEVersion || 'Not provided'}</span></div><p><strong>CDE Long Name: </strong>{cde.CDEFullName}</p>{cde.CDEVersion ? <a className="entity-detail-link" href={cdeHref(route, cde)}>CDE Detail <Arrow /></a> : <p>Detail unavailable: CDE version is not recorded.</p>}</div></Field>)}<Field label="Enum">{terms.data?.length === 0 ? 'No acceptable value set' : ''}</Field>
    {terms.isPending ? <Field label=""><span role="status">Loading values…</span></Field> : terms.isError ? <Field label=""><Retry retry={() => void terms.refetch()} /></Field> : terms.data?.map((term, index) => <Field label="" key={term.nanoid || index}><span>{term.value}</span><a className="entity-detail-link" href={detailHref(route, route.node, route.property, term.nanoid || String(index))}>Term Definition <Arrow /></a></Field>)}
    <Field label="Req">{requiredLabel(property.is_required)}</Field><Field label="Displayed as">{property.handle}</Field><Field label="Type">{property.value_domain}</Field>{property.is_key && <Field label="Key property">Yes</Field>}</dl></>;
}
export default function EntityDetail({ route }: { route: DetailRoute }) {
  const query = useQuery({ queryKey: ['model-nodes', route.model, route.version], queryFn: ({ signal }) => getModelDetail(route.model, route.version, signal), retry: false });
  const card = query.data?.model;
  const type = route.term ? 'TERM' : route.cde ? 'CDE' : route.property ? 'PROPERTY' : route.node ? 'NODE' : 'MODEL';
  const termQuery = useQuery({ queryKey: ['property-terms', route.model, route.version, route.node, route.property], queryFn: ({ signal }) => getTerms(route.model, route.version, route.node!, route.property!, signal), enabled: !!route.term, retry: false });
  const term = termQuery.data?.find((item, index) => (item.nanoid || String(index)) === route.term);
  const title = route.term ? term?.value || 'Term' : route.cde ? `CDE ${route.cde}` : route.property || route.node || card?.display_name || route.model;
  const resource = safeExternalUrl(card?.external_url);
  const baseHref = detailHref(route);
  const graphHref = `${baseHref}${baseHref.includes('?') ? '&' : '?'}view=relationships`;
  return <article className="entity-detail">
    <header className="entity-header"><div className="entity-header-main"><p className="entity-kind">Entity View: <span>{type}</span></p><h1>{title}</h1>
      {type === 'MODEL' ? <><p className="entity-model-name">Model: {card?.short_name || route.model}{resource && <> ; <a href={resource} target="_blank" rel="noopener noreferrer">Resource Link <img src={icon('resource')} alt="opens in a new tab" /></a></>}</p>{card && <dl className="entity-counts"><div><dd>{card.counts.nodes}</dd><dt>Nodes</dt></div><div><dd>{card.counts.properties}</dd><dt>Properties</dt></div><div><dd>{card.counts.relationships}</dd><dt>Relationships</dt></div></dl>}</> : <nav className="entity-ancestors" aria-label="Entity navigation"><span>In Model: <a href={baseHref}>{route.model}</a></span>{route.property && <span>‹ In Node: <a href={detailHref(route, route.node)}>{route.node}</a></span>}{(route.term || route.cde) && <span>‹ In Property: <a href={detailHref(route, route.node, route.property)}>{route.property}</a></span>}</nav>}
    </div><div className="entity-header-side"><p className="entity-version">{card?.is_current && <span>current</span>}<span>v{route.version}</span></p><div className="entity-actions"><a href={graphHref}>View Model Graph <img src={icon('graph')} alt="" /></a><button onClick={() => window.print()}>PDF Export <img src={icon('export')} alt="" /></button></div></div></header>
    {type === 'MODEL' && <nav className="entity-tabs" aria-label="Model views"><a className={!route.relationships ? 'selected' : ''} aria-current={!route.relationships ? 'page' : undefined} href={baseHref}>Nodes and Properties</a><a className={route.relationships ? 'selected' : ''} aria-current={route.relationships ? 'page' : undefined} href={graphHref}>Relationships</a></nav>}
    <div className={`entity-content ${route.relationships && !route.node ? 'graph-content' : ''}`}>
      {query.isPending ? <p role="status">Loading model details…</p> : query.isError ? <Retry retry={() => void query.refetch()} /> : !card ? <Missing title="Model version not found">This model version is not in the available catalog.</Missing> : route.node && !query.data.nodes.some(node => node.handle === route.node) ? <Missing title="Node not found" /> : route.property ? <PropertyPage route={route} /> : route.node ? <NodePage route={route} /> : route.relationships ? <Suspense fallback={<p role="status">Loading graph…</p>}><RelationshipGraph route={route} handles={query.data.nodes.map(node => node.handle!)} /></Suspense> : query.data.nodes.length ? <NodeInventory nodes={query.data.nodes} route={route} /> : <Missing title="No nodes in this model version">This model version exists but does not contain any nodes.</Missing>}
    </div>
  </article>;
}
