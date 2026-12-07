// Entirely invented development data. Never captured from a database or API.
const extraModels = ['BIOBANK', 'GENOMICS', 'IMAGING', 'TRIAL', 'REGISTRY', 'LAB', 'FOLLOWUP', 'SCREENING', 'PATHOLOGY', 'THERAPY', 'OUTCOMES', 'SURVEY'];
export const models = [
  { type: 'Model', name: 'DEMO_ALPHA', handle: 'DEMO_ALPHA', version: '2.0.0', nanoid: 'fake-alpha-v2', is_latest_version: true },
  { type: 'Model', name: 'DEMO_ALPHA', handle: 'DEMO_ALPHA', version: '1.0.0', nanoid: 'fake-alpha-v1', is_latest_version: false },
  { type: 'Model', name: 'DEMO_EMPTY', handle: 'DEMO_EMPTY', version: '1.0.0', nanoid: 'fake-empty-v1', is_latest_version: true },
  ...extraModels.flatMap(name => ['2.0.0', '1.0.0'].map(version => ({ type: 'Model', name: `DEMO_${name}`, handle: `DEMO_${name}`, version, nanoid: `fake-${name}-${version}`, is_latest_version: version === '2.0.0' }))),
];
export const fakeCDE = {
  CDECode: 'FAKE-CDE-001', CDEVersion: '1', CDEFullName: 'Fictional study category',
};
export const terms = ['Example category A', 'Example category B'].map((value, index) => ({
  type: 'Term', value, origin_name: 'Mock', origin_id: `FAKE-TERM-${index + 1}`,
  origin_version: '1', nanoid: `fake-term-${index + 1}`,
}));
export function modelData(model: typeof models[number]) {
  const identity = { model: model.name, version: model.version };
  const empty = model.name === 'DEMO_EMPTY';
  const expanded = model.name !== 'DEMO_ALPHA' && !empty;
  const handles = expanded ? ['study', 'participant', 'sample', 'specimen', 'diagnosis', 'treatment', 'visit', 'file', 'assay', 'outcome'] : ['study', 'participant'];
  const nodes = empty ? [] : handles.map(handle => ({ type: 'Node', ...identity, handle, nanoid: `fake-${model.name}-${model.version}-${handle}` }));
  const properties: Record<string, { type: string; model: string; version: string; handle: string; nanoid: string; value_domain: string; is_required: boolean; is_key: boolean; desc: string }[]> = empty ? {} : {
    study: [{ type: 'Property', ...identity, handle: 'study_category', nanoid: `fake-category-${model.version}`, value_domain: 'value_set', is_required: true, is_key: false, desc: 'An invented category used only for frontend development.' }],
    participant: [{ type: 'Property', ...identity, handle: 'participant_id', nanoid: `fake-id-${model.version}`, value_domain: 'string', is_required: true, is_key: true, desc: 'A fictional participant identifier.' }],
  };
  if (expanded) {
    for (const handle of handles) {
      properties[handle] = [
        ...(properties[handle] || []),
        ...['label', 'description', 'status', 'category', 'sequence', 'notes'].map((field, index) => ({
          type: 'Property', ...identity, handle: `${handle}_${field}`,
          nanoid: `fake-${model.name}-${model.version}-${handle}-${field}`,
          value_domain: ['status', 'category'].includes(field) ? 'value_set' : field === 'sequence' ? 'integer' : 'string',
          is_required: index < 3, is_key: false,
          desc: `Fictional ${field} for the ${handle} node in ${model.name}. For UI development only.`,
        })),
      ];
    }
  }
  const relationships = empty ? [] : [{ type: 'Relationship', ...identity, nanoid: `fake-edge-${model.version}`, handle: 'belongs_to', source: 'participant', target: 'study', multiplicity: 'many_to_one' }];
  if (expanded) {
    for (const [source, target] of [['sample', 'participant'], ['specimen', 'sample'], ['diagnosis', 'participant'], ['treatment', 'diagnosis'], ['visit', 'participant'], ['file', 'sample'], ['assay', 'specimen'], ['outcome', 'treatment'], ['file', 'assay']]) {
      relationships.push({ type: 'Relationship', ...identity, nanoid: `fake-${model.name}-${model.version}-${source}-${target}`, handle: `${source}_to_${target}`, source, target, multiplicity: 'many_to_one' });
    }
  }
  return { nodes, properties, relationships, counts: { nodes: nodes.length, properties: Object.values(properties).reduce((sum, rows) => sum + rows.length, 0), relationships: relationships.length } };
}

export const fakeValueSets = [
  { cde: fakeCDE, terms },
  ...['status', 'category'].map((field, index) => ({
    cde: { CDECode: `FAKE-CDE-00${index + 2}`, CDEVersion: '1', CDEFullName: `Fictional ${field}` },
    terms: Array.from({ length: field === 'status' ? 5 : 24 }, (_, i) => ({
      type: 'Term', value: `Example ${field} ${i + 1}`, origin_name: 'Mock',
      origin_id: `FAKE-${field.toUpperCase()}-${i + 1}`, origin_version: '1', nanoid: `fake-${field}-${i + 1}`,
    })),
  })),
];
export function valueSetFor(handle: string) {
  if (handle === 'study_category') return fakeValueSets[0];
  if (handle.endsWith('_status')) return fakeValueSets[1];
  if (handle.endsWith('_category')) return fakeValueSets[2];
  return undefined;
}
