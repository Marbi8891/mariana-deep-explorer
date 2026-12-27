import { computeChunk } from './terrain.js';
import { RELIEFS } from '../expeditions/reliefs.js';

self.onmessage = ({ data: { id, place, i, j, cells } }) => {
  const chunk = computeChunk(i, j, cells, RELIEFS[place].ground);
  self.postMessage({ id, chunk }, [chunk.position.buffer, chunk.normal.buffer]);
};
