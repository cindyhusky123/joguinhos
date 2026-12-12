// Motor próprio (RNG local) seguindo as regras verificadas. NÃO é o RNG do PG Soft (que fica no servidor).
import { evaluate } from './evaluator.mjs';
export const WEIGHTS = { WILD: 4, INGOT: 4, JADE: 6, BAG: 9, ENVELOPE: 12, FIRECRACKER: 16, ORANGE: 20 };
export let FEATURE_CHANCE = 0.092;
export const setFeatureChance = v => { FEATURE_CHANCE = v; };
const pick = (w, rnd) => { let t = Object.values(w).reduce((a, b) => a + b, 0) * rnd(); for (const [k, v] of Object.entries(w)) if ((t -= v) < 0) return k; return 'ORANGE'; };
const SYMS = Object.keys(WEIGHTS).filter(s => s !== 'WILD');

export const FEATURE = { first: { s: 0.28, w: 0.10 }, respin: { s: 0.07, w: 0.03 } };

// Devolve os passos de animação: [{grid, feature, fixed}] e o resultado final.
export function spin(size, level, rnd = Math.random) {
  const steps = [];
  if (rnd() >= FEATURE_CHANCE) {
    const grid = Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => pick(WEIGHTS, rnd)));
    steps.push({ grid: grid.map(r => [...r]), feature: null });
    return { steps, result: evaluate(grid, size, level) };
  }
  // Recurso "Fortune Tiger": símbolo sorteado (exceto Wild); os rolos só têm esse símbolo, Wild ou vazio.
  const target = SYMS[Math.floor(rnd() * SYMS.length)];
  const fixed = Array.from({ length: 3 }, () => [false, false, false]);
  let grid = Array.from({ length: 3 }, () => [null, null, null]);
  let p = FEATURE.first;
  for (let guard = 0; guard < 30; guard++) {
    let added = 0;
    grid = grid.map((col, c) => col.map((cur, r) => {
      if (fixed[c][r]) return cur;
      const x = rnd(); let v = null;
      if (x < p.s) v = target; else if (x < p.s + p.w) v = 'WILD';
      if (v) { fixed[c][r] = true; added++; }
      return v;
    }));
    steps.push({ grid: grid.map(r => [...r]), feature: target, fixed: fixed.map(r => [...r]) });
    if (!added) break; // sem símbolo adicional: recurso termina e os prêmios são pagos
    p = FEATURE.respin;
  }
  return { steps, result: evaluate(grid, size, level) };
}
