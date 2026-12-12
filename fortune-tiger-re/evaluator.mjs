// Avaliador das regras DETERMINÍSTICAS do Fortune Tiger (PG Soft), conforme as telas
// "Paytable" e "Game Rules" do próprio jogo. NÃO reproduz o RNG/sorteio (é feito no servidor).
export const PAYTABLE = { WILD: 250, INGOT: 100, JADE: 25, BAG: 10, ENVELOPE: 8, FIRECRACKER: 5, ORANGE: 3 };
// 3 rolos x 3 linhas; cada linha = índice da fileira (0=topo) em cada rolo. Numeração do jogo (1..5).
export const PAYLINES = { 1: [1,1,1], 2: [0,0,0], 3: [2,2,2], 4: [0,1,2], 5: [2,1,0] };

// grid[reel][row] -> símbolo. bet = tamanho * nível (por linha). Retorna ganhos por linha e total.
export function evaluate(grid, size, level) {
  const unit = size * level, wins = [], involved = new Set();
  for (const [id, rows] of Object.entries(PAYLINES)) {
    const syms = rows.map((r, reel) => grid[reel][r]);
    if (syms.some(s => s == null)) continue; // espaço vazio (recurso Fortune Tiger) quebra a linha
    const base = syms.find(s => s !== 'WILD') ?? 'WILD'; // curinga substitui qualquer símbolo
    if (syms.every(s => s === base || s === 'WILD')) {
      wins.push({ line: +id, symbol: base, amount: PAYTABLE[base] * unit });
      rows.forEach((r, reel) => involved.add(reel * 3 + r));
    }
  }
  const allInvolved = involved.size === 9; // todos os 9 símbolos participam de vitórias -> x10
  const total = wins.reduce((a, w) => a + w.amount, 0) * (allInvolved ? 10 : 1);
  return { wins, multiplier: allInvolved ? 10 : 1, total, totalBet: unit * 5 };
}
