import { computeChunk } from './terrain.js';

self.onmessage = ({ data: { id, i, j, cells } }) => {
  const chunk = computeChunk(i, j, cells);
  self.postMessage({ id, chunk }, [chunk.position.buffer, chunk.normal.buffer]);
};
