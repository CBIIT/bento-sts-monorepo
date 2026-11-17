import { expect, it } from 'vitest';
import { layoutRelationships } from './relationshipLayout';
import type { ModelRelationship } from '../../api/details';
const edge = (source: string, target: string): ModelRelationship => ({ type: 'Relationship', model: 'A', source, target });
it('retains isolated nodes without looping on cycles', () => {
  const result = layoutRelationships(['a', 'b', 'c', 'isolated'], [edge('a', 'b'), edge('b', 'a'), edge('c', 'c')]);
  expect([...result.positions.keys()].sort()).toEqual(['a', 'b', 'c', 'isolated']);
  expect(new Set([...result.positions.values()].map(p => `${p.x},${p.y}`)).size).toBe(4);
  for (const point of result.positions.values()) {
    expect(point.x + 300).toBeLessThanOrEqual(result.width);
    expect(point.y + 66).toBeLessThanOrEqual(result.height);
  }
});
