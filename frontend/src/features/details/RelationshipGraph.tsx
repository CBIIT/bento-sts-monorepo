import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ReactFlow, ReactFlowProvider, Handle, Position, BaseEdge, MarkerType, useNodesState, useReactFlow, useViewport } from '@xyflow/react';
import type { Node, NodeProps, Edge, EdgeProps } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { detailHref, getRelationships } from '../../api/details';
import type { DetailRoute, ModelRelationship } from '../../api/details';
import { layoutRelationships } from './relationshipLayout';

type GraphNode = Node<{ name: string; href: string; ports: { id: string; type: 'source' | 'target'; position: Position; offset: number }[] }, 'entity'>;
type GraphEdge = Edge<{ name: string; multiplicity: string; showLabel: boolean; vertical: boolean; self: boolean; parallel: number }, 'relationship'>;
function EntityNode({ data }: NodeProps<GraphNode>) {
  return <div className="flow-entity-card">
    <strong style={{ fontSize: data.name.length > 27 ? 13 : 17 }}>{data.name}</strong>
    <a className="nodrag nopan" href={data.href} aria-label={`${data.name} View Detail`}>View Detail →</a><span className="flow-node-badge">N</span>
    {data.ports.map(port => <Handle key={port.id} id={port.id} type={port.type} position={port.position} isConnectable={false} style={port.position === Position.Left || port.position === Position.Right ? { top: `${port.offset}%` } : { left: `${port.offset}%` }} />)}
  </div>;
}
function RelationshipEdge({ sourceX: sx, sourceY: sy, targetX: tx, targetY: ty, markerEnd, data, source, target }: EdgeProps<GraphEdge>) {
  const path = data?.self ? `M ${sx} ${sy} C ${sx + 90} ${sy - 80}, ${tx + 90} ${ty + 80}, ${tx} ${ty}` : data?.parallel ? `M ${sx} ${sy} Q ${(sx + tx) / 2} ${(sy + ty) / 2 + data.parallel * 24}, ${tx} ${ty}` : `M ${sx} ${sy} L ${tx} ${ty}`;
  const x = data?.vertical ? (sx + tx) / 2 + 16 : sx;
  const y = data?.vertical ? (sy + ty) / 2 : sy - 60;
  return <g className="relationship-edge" data-source={source} data-target={target}><title>{`${source} → ${target}: ${data?.name} (${data?.multiplicity})`}</title><BaseEdge path={path} markerEnd={markerEnd} style={{ stroke: '#4d63d7', strokeWidth: 1.8 }} />{data?.showLabel && <text x={x} y={y} className="relationship-label">{data.name}<tspan x={x} dy="17" className="relationship-multiplicity">{data.multiplicity}</tspan></text>}</g>;
}
const nodeTypes = { entity: EntityNode };
const edgeTypes = { relationship: RelationshipEdge };
function InteractiveGraph({ route, handles, relationships }: { route: DetailRoute; handles: string[]; relationships: ModelRelationship[] }) {
  const initial = useMemo(() => {
    const { positions } = layoutRelationships(handles, relationships);
    const nodes: GraphNode[] = [...positions].map(([name, position]) => ({ id: name, type: 'entity', position, width: 300, height: 66, data: { name, href: detailHref(route, name), ports: [] } }));
    const edges: GraphEdge[] = relationships.map((edge, index) => {
      const s = positions.get(edge.source)!; const t = positions.get(edge.target)!;
      const vertical = s.x === t.x; const self = edge.source === edge.target;
      const incoming = relationships.filter(item => item.target === edge.target && item.source !== item.target);
      nodes.find(node => node.id === edge.source)!.data.ports.push({ id: `source-${index}`, type: 'source', position: self ? Position.Right : vertical ? s.y > t.y ? Position.Top : Position.Bottom : s.x > t.x ? Position.Left : Position.Right, offset: self ? 25 : 50 });
      nodes.find(node => node.id === edge.target)!.data.ports.push({ id: `target-${index}`, type: 'target', position: self ? Position.Right : vertical ? s.y > t.y ? Position.Bottom : Position.Top : s.x > t.x ? Position.Right : Position.Left, offset: self ? 75 : !vertical && incoming.length > 1 ? 15 + incoming.indexOf(edge) * 70 / (incoming.length - 1) : 50 });
      return { id: edge.nanoid || `edge-${index}`, type: 'relationship', source: edge.source, target: edge.target, sourceHandle: `source-${index}`, targetHandle: `target-${index}`, markerEnd: { type: MarkerType.ArrowClosed, color: '#4d63d7', width: 12, height: 12 }, data: { name: edge.handle || 'relationship', multiplicity: edge.multiplicity || 'not specified', vertical, self, parallel: relationships.slice(0, index).filter(item => item.source === edge.source && item.target === edge.target).length, showLabel: vertical || !relationships.slice(0, index).some(item => item.target === edge.target && item.handle === edge.handle && item.multiplicity === edge.multiplicity) } };
    });
    return { nodes, edges };
  }, [handles, relationships, route]);
  const [nodes, setNodes, onNodesChange] = useNodesState(initial.nodes);
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const { zoom } = useViewport();
  return <section aria-label="Model relationships"><div className="relationship-toolbar"><h2 className="entity-section-title">Relationships ({handles.length} Nodes, {relationships.length} Relationships)</h2><div><button aria-label="Zoom out" onClick={() => void zoomOut()}>−</button><output>{Math.round(zoom * 100)}%</output><button aria-label="Zoom in" onClick={() => void zoomIn()}>+</button><button onClick={() => void fitView({ padding: '8%' })}>Fit view</button><button onClick={() => { setNodes(initial.nodes); requestAnimationFrame(() => void fitView({ padding: '8%' })); }}>Reset</button></div></div>
    {!relationships.length && <p>No relationships in this model version.</p>}
    <p className="relationship-help">Drag nodes to rearrange. Drag the background to pan; scroll or pinch to zoom.</p>
    <div className="relationship-canvas flow-canvas"><ReactFlow nodes={nodes} edges={initial.edges} onNodesChange={onNodesChange} nodeTypes={nodeTypes} edgeTypes={edgeTypes} fitView fitViewOptions={{ padding: '8%' }} minZoom={0.1} maxZoom={2.5} nodesConnectable={false} edgesReconnectable={false} deleteKeyCode={null} attributionPosition="bottom-right" /></div>
    <details className="relationship-list"><summary>View relationship list ({relationships.length})</summary><ul>{relationships.map((edge, index) => <li key={edge.nanoid || index}><a href={detailHref(route, edge.source)}>{edge.source}</a> → <a href={detailHref(route, edge.target)}>{edge.target}</a> · {edge.handle} · {edge.multiplicity || 'multiplicity not specified'}</li>)}</ul></details>
  </section>;
}
export function RelationshipGraph({ route, handles }: { route: DetailRoute; handles: string[] }) {
  const query = useQuery({ queryKey: ['relationships', route.model, route.version], queryFn: ({ signal }) => getRelationships(route.model, route.version, signal) });
  if (query.isPending) return <p role="status">Loading relationships…</p>;
  if (query.isError) return <div role="alert" className="entity-error"><h2>Unable to load relationships</h2><p>The relationship service is unavailable. Please try again.</p><button onClick={() => void query.refetch()}>Retry</button></div>;
  if (query.data.some(edge => !handles.includes(edge.source) || !handles.includes(edge.target))) return <p role="alert">Relationship endpoints do not match this model version. Please refresh the model data.</p>;
  return <ReactFlowProvider><InteractiveGraph route={route} handles={handles} relationships={query.data} /></ReactFlowProvider>;
}
