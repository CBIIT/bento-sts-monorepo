// Entirely invented development data. Never captured from a database or API.
const extraModels = ['BIOBANK', 'GENOMICS', 'IMAGING', 'TRIAL', 'REGISTRY', 'LAB', 'FOLLOWUP', 'SCREENING', 'PATHOLOGY', 'THERAPY', 'OUTCOMES', 'SURVEY'];
export const models = [
  { type: 'Model', name: 'DEMO_ALPHA', handle: 'DEMO_ALPHA', version: '2.0.0', nanoid: 'fake-alpha-v2', is_latest_version: true, mock_release_date: '11-18-2026' },
  { type: 'Model', name: 'DEMO_ALPHA', handle: 'DEMO_ALPHA', version: '1.0.0', nanoid: 'fake-alpha-v1', is_latest_version: false, mock_release_date: '04-09-2025' },
  { type: 'Model', name: 'DEMO_EMPTY', handle: 'DEMO_EMPTY', version: '1.0.0', nanoid: 'fake-empty-v1', is_latest_version: true, mock_release_date: '06-12-2026' },
  ...extraModels.flatMap((name, index) => ['2.0.0', '1.0.0'].map(version => ({ type: 'Model', name: `DEMO_${name}`, handle: `DEMO_${name}`, version, nanoid: `fake-${name}-${version}`, is_latest_version: version === '2.0.0', mock_release_date: `${String(index % 11 + 1).padStart(2, '0')}-${String(index + 5).padStart(2, '0')}-${version === '2.0.0' ? '2026' : '2025'}` }))),
];

// Card statistics only; no detail entities or real backend data are stored.
export function modelCounts(model: typeof models[number]) {
  if (model.name === 'DEMO_EMPTY') return { nodes: 0, properties: 0, relationships: 0 };
  if (model.name === 'DEMO_ALPHA') return { nodes: 2, properties: 2, relationships: 1 };
  return { nodes: 10, properties: 62, relationships: 10 };
}
