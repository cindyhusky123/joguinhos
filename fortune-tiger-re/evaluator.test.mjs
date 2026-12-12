import assert from 'node:assert/strict';
import { evaluate } from './evaluator.mjs';
const W='WILD', I='INGOT', O='ORANGE', B='BAG';
// sem vitória
assert.equal(evaluate([[O,I,B],[I,B,O],[I,O,B]],1,1).total, 0);
// linha do meio com 3 laranjas = 3 x (tamanho*nível)
assert.equal(evaluate([[I,O,I],[W,O,I],[I,O,W]].map(r=>r),1,1).wins.some(w=>w.line===1&&w.symbol==='ORANGE'),true);
// curinga substitui: W,W,INGOT na linha 1 paga INGOT
const r = evaluate([[I,W,O],[I,W,O],[I,I,O]],0.6,2); // linha1 = W,W,I -> ingot
assert.ok(r.wins.find(w=>w.line===1 && w.symbol==='INGOT'));
// teto documentado: 9 curingas => 5 linhas x 250 x 10 = 12500 x unidade = 2500x a aposta total
const m = evaluate([[W,W,W],[W,W,W],[W,W,W]],1,1);
assert.equal(m.multiplier,10); assert.equal(m.total/m.totalBet, 2500);
// espaço vazio quebra a linha
assert.equal(evaluate([[null,O,O],[O,O,O],[O,O,O]],1,1).wins.some(w=>w.line===2),false);
console.log('ok');
