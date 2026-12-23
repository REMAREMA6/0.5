// Stands in for Cloudflare's password store when the gateway runs on a computer for testing.
import { Auth } from "./worker.js";
export function memoryAuth() {
  const data = new Map();
  let turn = Promise.resolve();
  const state = {
    storage: { get: async (k) => structuredClone(data.get(k)), put: async (k, v) => void data.set(k, structuredClone(v)) },
    blockConcurrencyWhile: (work) => (turn = turn.then(work, work)),
  };
  const auth = new Auth(state);
  return { idFromName: (name) => name, get: () => ({ fetch: (url, init) => auth.fetch(new Request(url, init)) }) };
}
