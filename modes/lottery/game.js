export const START_BALANCE = 120;
export const GOAL = 400;
export const SCRATCH = Object.freeze({ width: 160, height: 96, step: 4 });
export const MARKS_PER_CELL = (SCRATCH.width / SCRATCH.step) * (SCRATCH.height / SCRATCH.step);

export const TICKETS = Object.freeze({
  'bird-slip': {
    name: '翠鸟小签', price: 5, cells: 3, mechanic: 'birds',
    summary: '横排刮出三个相同图案',
    rule: '刮开一排三格，三个图案相同即中奖。白羽 10 分、青鸟 30 分、金冠 90 分。',
  },
  birds: {
    name: '青鸟连星', price: 10, cells: 9, mechanic: 'birds',
    summary: '横排刮出三个相同图案',
    rule: '任意一横排出现三个相同图案就中奖。白羽 10 分、青鸟 30 分、金冠 90 分。各排奖金相加。',
  },
  'alley-numbers': {
    name: '巷口对号', price: 20, cells: 6, mechanic: 'lantern',
    summary: '对中奖号，拿走格内奖金',
    rule: '刮开六格，用格内号码对票面上的幸运号。每个相同号码赢得格内积分，所得积分相加。',
  },
  lantern: {
    name: '灯笼对号', price: 25, cells: 9, mechanic: 'lantern',
    summary: '对中奖号，拿走格内奖金',
    rule: '票面上方给出一个幸运号。刮开任意一格，号码与幸运号相同就赢得格内的积分。多格中的奖金相加。',
  },
  tide: {
    name: '潮汐寻宝', price: 50, cells: 6, mechanic: 'tide',
    summary: '刮开潮池，找藏起来的宝物',
    rule: '六格里藏着贝壳、海玻璃、珊瑚、银币或金锚，分别值 5、10、20、50、250 分。空潮池不计分，所有宝物的积分相加。',
  },
});

const MIN_PRICE = Math.min(...Object.values(TICKETS).map(({ price }) => price));
export const BIRD_SYMBOLS = Object.freeze([
  { name: '白羽', glyph: '〰', value: 10, weight: 48 },
  { name: '青鸟', glyph: '✦', value: 30, weight: 34 },
  { name: '金冠', glyph: '♛', value: 90, weight: 18 },
]);
export const TREASURES = Object.freeze([
  { name: '空潮池', glyph: '≈', value: 0, weight: 64 },
  { name: '贝壳', glyph: '◈', value: 5, weight: 12 },
  { name: '海玻璃', glyph: '◆', value: 10, weight: 10 },
  { name: '珊瑚', glyph: '✿', value: 20, weight: 8 },
  { name: '银币', glyph: '◎', value: 50, weight: 5 },
  { name: '金锚', glyph: '⚓︎', value: 250, weight: 1 },
]);
const LANTERN_PRIZES = [
  { value: 10, weight: 30 }, { value: 20, weight: 38 },
  { value: 50, weight: 24 }, { value: 100, weight: 8 },
];

function weightedIndex(items, random) {
  let roll = random() * 100;
  return items.findIndex(({ weight }) => (roll -= weight) < 0);
}

function drawTicket(kind, number, random) {
  const { cells: cellCount, mechanic } = TICKETS[kind];
  const rollNumber = () => Math.floor(random() * 12) + 1;
  const target = mechanic === 'lantern' ? rollNumber() : null;
  const cells = Array.from({ length: cellCount }, () => {
    if (mechanic === 'birds') return weightedIndex(BIRD_SYMBOLS, random);
    if (mechanic === 'tide') return weightedIndex(TREASURES, random);
    return { number: rollNumber(), prize: LANTERN_PRIZES[weightedIndex(LANTERN_PRIZES, random)].value };
  });

  return { kind, number, target, cells, marks: cells.map(() => []) };
}

export function createGame() {
  return {
    version: 1,
    id: crypto.getRandomValues(new Uint32Array(3)).join('-'),
    balance: START_BALANCE,
    spent: 0,
    earned: 0,
    turns: 0,
    pending: null,
    last: null,
  };
}

export function gameStatus(game) {
  if (game.pending) return 'pending';
  if (game.balance >= GOAL) return 'won';
  if (game.balance < MIN_PRICE) return 'ended';
  return 'open';
}

export function buyTicket(game, kind, random = Math.random) {
  if (!Object.hasOwn(TICKETS, kind) || gameStatus(game) !== 'open') return game;
  const { price } = TICKETS[kind];
  if (game.balance < price) return game;
  const turns = game.turns + 1;
  return {
    ...game, balance: game.balance - price, spent: game.spent + price, turns,
    pending: drawTicket(kind, turns, random),
  };
}

function sameTicket(game, reference) {
  return Boolean(game.pending) && game.id === reference.gameId && game.pending.number === reference.number;
}

export function addScratchMarks(game, reference, changes) {
  if (!sameTicket(game, reference)) return game;
  const marks = game.pending.marks.slice();
  let changed = false;
  for (const [index, change] of changes) {
    const previous = marks[index];
    if (!previous) continue;
    if (change === null) {
      marks[index] = null;
    } else {
      const combined = [...new Set([...previous, ...change])];
      if (combined.length === previous.length) continue;
      marks[index] = combined;
    }
    changed = true;
  }
  return changed ? { ...game, pending: { ...game.pending, marks } } : game;
}

export function birdRowPrize(cells) {
  const [first, second, third] = cells;
  return first === second && first === third ? BIRD_SYMBOLS[first].value : 0;
}

export function payoutFor(ticket) {
  const { kind, target, cells } = ticket;
  const { mechanic } = TICKETS[kind];
  if (mechanic === 'birds') {
    let payout = 0;
    for (let row = 0; row < cells.length; row += 3) {
      payout += birdRowPrize(cells.slice(row, row + 3));
    }
    return payout;
  }
  if (mechanic === 'lantern') {
    return cells.reduce((total, cell) => total + (cell.number === target ? cell.prize : 0), 0);
  }
  return cells.reduce((total, value) => total + TREASURES[value].value, 0);
}

export function settleTicket(game, reference) {
  if (!sameTicket(game, reference) || game.pending.marks.some(mark => mark !== null)) return game;
  const { kind, number } = game.pending;
  const payout = payoutFor(game.pending);
  return {
    ...game, balance: game.balance + payout, earned: game.earned + payout, pending: null,
    last: { kind, number, payout },
  };
}

function nonnegativeInteger(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function validNumber(number) {
  return Number.isInteger(number) && number >= 1 && number <= 12;
}

function validMark(mark) {
  return mark === null || (Array.isArray(mark) && mark.length <= MARKS_PER_CELL
    && mark.every(point => nonnegativeInteger(point) && point < MARKS_PER_CELL));
}

function validTicket(ticket, turn) {
  if (!ticket || !Object.hasOwn(TICKETS, ticket.kind) || ticket.number !== turn) return false;
  const { cells: size, mechanic } = TICKETS[ticket.kind];
  if (!Array.isArray(ticket.cells) || ticket.cells.length !== size
    || !Array.isArray(ticket.marks) || ticket.marks.length !== size
    || !ticket.marks.every(validMark)) return false;
  if (mechanic === 'lantern') {
    return validNumber(ticket.target) && ticket.cells.every(cell => cell && validNumber(cell.number)
      && LANTERN_PRIZES.some(({ value }) => value === cell.prize));
  }
  const symbols = mechanic === 'birds' ? BIRD_SYMBOLS : TREASURES;
  return ticket.target === null && ticket.cells.every(cell => nonnegativeInteger(cell) && cell < symbols.length);
}

export function parseSave(raw) {
  let game;
  try {
    game = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!game || game.version !== 1 || typeof game.id !== 'string' || !game.id
    || ![game.balance, game.spent, game.earned, game.turns].every(nonnegativeInteger)
    || game.balance !== START_BALANCE + game.earned - game.spent) return null;
  if (game.pending !== null && (game.turns === 0 || !validTicket(game.pending, game.turns))) return null;
  const previousTurn = game.turns - Number(Boolean(game.pending));
  if (previousTurn === 0) return game.last === null ? game : null;
  if (!game.last || !Object.hasOwn(TICKETS, game.last.kind) || game.last.number !== previousTurn
    || !nonnegativeInteger(game.last.payout) || game.last.payout > game.earned) return null;
  return game;
}
