import type { ModelRelationship } from '../../api/details';

// Walk inward from terminal nodes. A visited set also handles cycles and disconnected components.
export function layoutRelationships(handles: string[], edges: ModelRelationship[]) {
  const names = [...new Set(handles)].sort();
  const levels = new Map<string, number>();
  const roots = names.filter(name => !edges.some(edge => edge.source === name && edge.target !== name));
  for (const seed of [...roots, ...names]) {
    if (levels.has(seed)) continue;
    levels.set(seed, 0);
    const queue = [seed];
    for (let i = 0; i < queue.length; i++) {
      const name = queue[i];
      const adjacent = edges.filter(edge => edge.target === name).map(edge => edge.source);
      for (const neighbor of adjacent) {
        if (names.includes(neighbor) && !levels.has(neighbor)) {
          levels.set(neighbor, levels.get(name)! + 1); queue.push(neighbor);
        }
      }
    }
  }
  const groups = new Map<number, string[]>();
  for (const name of names) { const level = levels.get(name)!; groups.set(level, [...(groups.get(level) || []), name]); }
  const positions = new Map<string, { x: number; y: number }>();
  // Keep the root and its first child vertically aligned, as in the reference design.
  const compact = groups.get(0)?.length === 1 && groups.get(1)?.length === 1;
  const height = Math.max(700, ...[...groups.values()].map(group => group.length * 80 + 100));
  for (const [level, group] of groups) {
    group.forEach((name, index) => positions.set(name, {
      x: compact ? level < 2 ? 150 : 800 + (level - 2) * 600 : 70 + level * 600,
      y: compact && level < 2 ? level === 0 ? 140 : height / 2 : (height - group.length * 80) / 2 + index * 80,
    }));
  }
  return { positions, width: Math.max(1200, ...[...positions.values()].map(point => point.x + 370)), height };
}

