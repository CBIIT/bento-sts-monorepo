import snapshot from './snapshot.json';
import { createSnapshotHandlers } from './snapshotHandlers';

export const handlers = createSnapshotHandlers(snapshot.responses);
