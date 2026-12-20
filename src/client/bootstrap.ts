import { createClientPlugin } from './factory';

/**
 * Client bundle entry. `scripts/build.mjs` compiles this module to CommonJS
 * with React left external, then wraps it in the browser module loader's
 * `factory(require)`. The DSH module table supplies the one shared React
 * instance (including for Radix), so the bundle must never include its own
 * React copy.
 */
export function createPlugin(React: any) {
  return createClientPlugin(React);
}
