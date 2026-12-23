// Stands in for Cloudflare's password store when the gateway runs on a computer for testing.
import { Auth } from "./worker.js";
export function memoryAuth(env = {}) {
  const data = new Map();
  let turn = Promise.resolve();
  let timer;
  const state = {
    storage: { get: async (k) => structuredClone(data.get(k)), put: async (k, v) => void data.set(k, structuredClone(v)), setAlarm: async (at) => { clearTimeout(timer); timer = setTimeout(() => auth.alarm(), Math.max(0, at - Date.now())); } },
    blockConcurrencyWhile: (work) => (turn = turn.then(work, work)),
  };
  const auth = new Auth(state, env);
  return { idFromName: (name) => name, get: () => ({ fetch: (url, init) => auth.fetch(new Request(url, init)) }) };
}
