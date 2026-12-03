import { PRIZE_TABLES } from './prize-tables.js';

export const RULES_VERSION = 4;
export const LINE_CELLS = 9;

export const BIRD_SYMBOLS = Object.freeze([
  { name: '白羽', glyph: '〰', value: 10 },
  { name: '青鸟', glyph: '✦', value: 30 },
  { name: '金冠', glyph: '♛', value: 90 },
]);

export const TREASURES = Object.freeze([
  { name: '空潮池', glyph: '≈', value: 0 },
  { name: '贝壳', glyph: '◈', value: 5 },
  { name: '海玻璃', glyph: '◆', value: 10 },
  { name: '珊瑚', glyph: '✿', value: 20 },
  { name: '银币', glyph: '◎', value: 50 },
  { name: '金锚', glyph: '⚓︎', value: 250 },
]);

const SLIP_SYMBOLS = [
  { name: '白羽', glyph: '〰' },
  { name: '翠鸟', glyph: '◆' },
  { name: '青星', glyph: '✦' },
  { name: '金冠', glyph: '♛' },
];
const STAR_SYMBOLS = [
  { name: '纸羽', glyph: '〰' },
  { name: '星光', glyph: '✦' },
];
const LAMP_SYMBOLS = [
  { name: '熄灭', glyph: '○' },
  { name: '点亮', glyph: '✺' },
];
const STEP_SYMBOLS = Array.from({ length: 8 }, (_, index) => ({
  name: `${index + 1} 级`, glyph: String(index + 1),
}));
const TIDE_POOL = [...TREASURES.slice(0, -1), { ...TREASURES.at(-1), value: 100 }];

const PREVIOUS_TICKETS = {
  // 奖档格式为 [奖金, 千分比权重]，由低到高排列。
  'bird-slip': {
    name: '翠鸟小签', price: 5, cells: 3, theme: 'birds', mechanic: 'match',
    label: '三图同花', summary: '一排三个图案相同即中奖',
    rule: '刮开一排三格，三个图案相同即中奖。',
    symbols: SLIP_SYMBOLS,
    prizes: [[0, 480], [2, 120], [5, 220], [10, 125], [20, 55]],
  },
  birds: {
    name: '青鸟连星', price: 10, cells: 9, theme: 'birds', mechanic: 'stars',
    label: '集星领奖', summary: '找齐至少两颗星光',
    rule: '九格一起数，刮出两颗星光就有奖。',
    symbols: STAR_SYMBOLS,
    prizeLabels: ['2 颗', '3 颗', '4 颗', '5 颗及以上'],
    prizes: [[0, 600], [4, 90], [10, 160], [25, 110], [75, 40]],
  },
  'alley-numbers': {
    name: '巷口对号', price: 20, cells: 6, theme: 'lantern', mechanic: 'numbers',
    label: '对幸运号', summary: '找到幸运号，拿走格内奖金',
    rule: '刮开六格，找到和票上幸运号相同的数字，就拿走那一格的积分。',
    prizes: [[0, 690], [8, 80], [20, 110], [50, 85], [220, 35]],
  },
  lantern: {
    name: '灯笼连线', price: 25, cells: 9, theme: 'lantern', mechanic: 'lines',
    label: '九宫连线', summary: '横、竖或斜线点亮三盏灯',
    rule: '横、竖或斜线上的三盏灯都亮才算一条线，按成线总数兑奖。',
    symbols: LAMP_SYMBOLS,
    prizeLabels: ['1 条线', '2 条线', '3 条线', '4 条线及以上'],
    prizes: [[0, 755], [10, 65], [25, 100], [75, 55], [425, 25]],
  },
  tide: {
    name: '潮汐寻宝', price: 50, cells: 6, theme: 'tide', mechanic: 'multiplier',
    label: '宝物倍率', summary: '宝物总分乘最后一格的倍率',
    rule: '把前五格的宝物积分加起来，再乘第六格的倍率。刮出 ×0 时落空。',
    symbols: TIDE_POOL,
    prizes: [[0, 842], [20, 45], [50, 60], [200, 35], [1400, 18]],
  },
};

const PRINT_RULES = {
  'bird-slip': {
    mechanic: 'cash', label: '直刮奖金',
    rule: '刮开三格，刮出的奖金相加。',
  },
  birds: {
    mechanic: 'pairs', label: '同图得奖', symbols: SLIP_SYMBOLS,
    rule: '同一横排的两个图案相同，就拿走右边的奖金。可中多排。',
  },
  'alley-numbers': {
    mechanic: 'numbers', label: '对幸运号',
    rule: '和票头幸运号相同的格子都中奖。对中多格时，奖金相加。',
  },
  lantern: {
    mechanic: 'bonus-lines', label: '九宫连线', symbols: LAMP_SYMBOLS,
    rule: '横、竖或斜线亮满三盏灯，即兑票头所示奖金。每张兑一次。',
  },
  tide: {
    mechanic: 'treasure-prizes', label: '宝物翻倍',
    rule: '每格宝物给出奖金。若有 ×2 或 ×5，先乘本格倍率，再把各格相加。',
  },
};

export const TICKETS = Object.freeze(Object.fromEntries(Object.entries(PRINT_RULES).map(([kind, rule]) => {
  const { name, cells, theme } = PREVIOUS_TICKETS[kind];
  const table = PRIZE_TABLES[kind];
  return [kind, { name, price: table.source.price, cells, theme, group: kind, ...rule, ...table }];
})));

const ASCENDING_PAIR = {
  mechanic: 'pairs', consecutive: true, symbols: STEP_SYMBOLS,
  label: '顺数接力', rule: '每排右边的号码比左边大 1，就拿走这一排的奖金。',
};
const PRINT_VARIANTS = {
  'paper-kite': { kind: 'bird-slip', ...ASCENDING_PAIR },
  'bamboo-wings': {
    kind: 'birds', mechanic: 'cash', cells: 6, label: '飞羽奖金',
    rule: '刮开六格，刮出的奖金相加。',
  },
  'night-birds': {
    kind: 'birds', group: 'snake-ten', mechanic: 'bonus-lines', symbols: STAR_SYMBOLS,
    label: '星阵成线', rule: '亮星连成一条横线、竖线或斜线，即兑票头所示奖金。每张兑一次。',
  },
  'snow-egret': {
    kind: 'alley-numbers', cells: 9, label: '九格对号',
    rule: '九格中与票头幸运号相同的号码都中奖。所有中奖格的奖金相加。',
  },
  'violet-lamps': { kind: 'alley-numbers', cells: 9, ...PRINT_RULES.lantern },
  'gold-seal': { kind: 'alley-numbers', group: 'snow-twenty', ...ASCENDING_PAIR },
  'red-crackers': {
    kind: 'alley-numbers', group: 'snow-twenty', mechanic: 'treasure-prizes',
    label: '爆竹翻奖', rule: '刮出奖金就计入总额。遇到倍率时先乘本格倍率，再把各格相加。',
  },
  'lantern-alley': {
    kind: 'lantern', group: 'festive-thirty', mechanic: 'festival', cells: LINE_CELLS + 3,
    label: '灯阵加码', rule: '点亮一条横线、竖线或斜线可兑灯阵奖。开盏区的奖金另加。',
  },
  'river-dusk': {
    kind: 'tide', group: 'festive-fifty', mechanic: 'shared-factor',
    label: '全票翻倍', rule: '将前五格的奖金相加，再乘最后一格的整票倍率。',
  },
  'coral-bay': {
    kind: 'tide', group: 'festive-fifty', mechanic: 'numbers', cells: 9,
    label: '珊瑚对号', rule: '找出九格中所有与幸运号相同的号码，奖金相加。',
  },
};

const VARIANT_CARDS = Object.fromEntries(Object.entries(PRINT_VARIANTS).map(([print, variant]) => {
  const { kind, group = kind, ...rule } = variant;
  return [print, { kind, card: { ...TICKETS[kind], ...PRIZE_TABLES[group], ...rule, group } }];
}));

export function ticketForPrint(kind, print) {
  const variant = Object.hasOwn(VARIANT_CARDS, print) ? VARIANT_CARDS[print] : null;
  return variant?.kind === kind ? variant.card : TICKETS[kind];
}

const SCALED_LANTERN = {
  ...TICKETS.lantern,
  price: 25,
  prizes: TICKETS.lantern.prizes.map(([points, count]) => [Math.round(points * 25 / 30), count]),
};

const LEGACY_RULES = {
  'bird-slip': { mechanic: 'birds', summary: '一排三个图案相同即中奖', symbols: BIRD_SYMBOLS },
  birds: { mechanic: 'birds', summary: '任意一横排三个相同即中奖', symbols: BIRD_SYMBOLS },
  'alley-numbers': { mechanic: 'numbers', rule: '刮开六格，对中幸运号即得格内积分，多格相加。' },
  lantern: { name: '灯笼对号', mechanic: 'numbers', rule: '刮开九格，对中幸运号即得格内积分，多格相加。' },
  tide: {
    mechanic: 'tide', symbols: TREASURES,
    rule: '六格里藏着贝壳、海玻璃、珊瑚、银币或金锚，分别值 5、10、20、50、250 分。宝物积分相加。',
  },
};
const LEGACY_NUMBER_PRIZES = [10, 20, 50, 100];

export function rulesForTicket({ kind, print, rulesVersion }) {
  if (rulesVersion === RULES_VERSION) return ticketForPrint(kind, print);
  if (rulesVersion === 3) return kind === 'lantern' ? SCALED_LANTERN : TICKETS[kind];
  if (rulesVersion === 2) return PREVIOUS_TICKETS[kind];
  const { name, price, cells, theme } = PREVIOUS_TICKETS[kind];
  return { name, price, cells, theme, ...LEGACY_RULES[kind] };
}

export function ticketOdds(kind, print) {
  const { price, prizes, copies } = ticketForPrint(kind, print);
  const [maxPrize, topCopies] = prizes.at(-1);
  const probability = minimum => prizes.reduce(
    (sum, [points, count]) => sum + (points >= minimum ? count : 0), 0,
  ) / copies;
  return {
    hit: probability(1),
    breakEven: probability(price),
    profit: probability(price + 1),
    maxPrize,
    topCopies,
    returnRate: prizes.reduce((total, [points, count]) => total + points * count, 0) / (copies * price),
  };
}

const LANTERN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];
export function lanternLines(cells) {
  return LANTERN_LINES.filter(line => line.every(index => cells[index] === 1));
}

const LINE_BOARDS = [[], []];
// 九宫格按有无线分组。票头的奖金独立于成线数量。
for (let pattern = 0; pattern < 2 ** LINE_CELLS; pattern += 1) {
  const cells = Array.from({ length: LINE_CELLS }, (_, index) => (pattern >> index) & 1);
  LINE_BOARDS[Number(lanternLines(cells).length > 0)].push(cells);
}

const PREVIOUS_MULTIPLIERS = new Set([0, 1, 2, 4, 10]);
const TREASURE_FACTORS = [1, 2, 5];
const sum = items => items.reduce((total, amount) => total + amount, 0);

function randomIndex(size, random) {
  return Math.floor(random() * size);
}

function shuffle(items, random) {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const other = randomIndex(index + 1, random);
    [items[index], items[other]] = [items[other], items[index]];
  }
  return items;
}

function smallAward(prizes, random) {
  return prizes[1 + randomIndex(4, random)][0];
}

function awardCells(count, prizes, payout, random) {
  const cells = Array(count).fill(0);
  cells[0] = payout;
  if (count > 1 && payout > 0 && random() < 0.5) {
    // 同一个单张奖级也可以由两处中奖组成。
    const parts = prizes.filter(([points]) => points > 0 && points < payout
      && prizes.some(([other]) => other === payout - points));
    if (parts.length) {
      cells[0] = parts[randomIndex(parts.length, random)][0];
      cells[1] = payout - cells[0];
    }
  }
  return shuffle(cells, random);
}

function lineCells(payout, random) {
  const boards = LINE_BOARDS[Number(payout > 0)];
  return boards[randomIndex(boards.length, random)].slice();
}

export function matchingPair(card, left, right) {
  return right === (card.consecutive ? left + 1 : left);
}

function prizeFactor(points, random) {
  const factors = TREASURE_FACTORS.filter(factor => points % factor === 0);
  return factors[randomIndex(factors.length, random)];
}

function drawCells({ cells: count, mechanic, prizes, symbols, consecutive }, payout, target, random) {
  switch (mechanic) {
    case 'cash':
      return awardCells(count, prizes, payout, random);
    case 'pairs':
      return awardCells(count / 3, prizes, payout, random).flatMap(points => {
        const left = randomIndex(symbols.length - Number(Boolean(consecutive) && points > 0), random);
        const winningRight = consecutive ? left + 1 : left;
        if (points) return [left, winningRight, points];
        const choice = randomIndex(symbols.length - Number(winningRight < symbols.length), random);
        const right = choice >= winningRight ? choice + 1 : choice;
        return [left, right, smallAward(prizes, random)];
      });
    case 'numbers':
      return awardCells(count, prizes, payout, random).map(points => {
        if (points) return { number: target, prize: points };
        const number = randomIndex(11, random) + 1;
        return { number: number >= target ? number + 1 : number, prize: smallAward(prizes, random) };
      });
    case 'bonus-lines':
      return lineCells(payout, random);
    case 'treasure-prizes':
      return awardCells(count, prizes, payout, random).map(points => {
        if (points === 0) return { prize: 0, factor: 1 };
        const factor = prizeFactor(points, random);
        return { prize: points / factor, factor };
      });
    case 'shared-factor': {
      const factor = prizeFactor(payout, random);
      return [...awardCells(count - 1, prizes, payout / factor, random), factor];
    }
  }
}

export function drawTicket(kind, random, sold = [], print) {
  const card = ticketForPrint(kind, print);
  const remaining = card.copies - sum(sold);
  // 一组售罄后，从一组同版新票继续出票。
  const batch = remaining ? sold : [];
  let roll = randomIndex(remaining || card.copies, random);
  const rank = card.prizes.findIndex(([, count], index) => (roll -= count - (batch[index] ?? 0)) < 0);
  const payout = card.prizes[rank][0];
  const target = card.mechanic === 'numbers' ? randomIndex(12, random) + 1 : null;
  const ticket = { kind, target, rulesVersion: RULES_VERSION };
  if (typeof print === 'string') ticket.print = print;
  if (card.mechanic === 'festival') {
    const [linePrize, cashPrize] = awardCells(2, card.prizes, payout, random);
    ticket.bonus = linePrize || smallAward(card.prizes, random);
    ticket.cells = [...lineCells(linePrize, random), ...awardCells(card.cells - LINE_CELLS, card.prizes, cashPrize, random)];
  } else {
    ticket.cells = drawCells(card, payout, target, random);
    if (card.mechanic === 'bonus-lines') ticket.bonus = payout || smallAward(card.prizes, random);
  }
  return { ticket, sold: card.prizes.map((_, index) => (batch[index] ?? 0) + Number(index === rank)) };
}

export function validSoldCounts(group, sold) {
  if (!Object.hasOwn(PRIZE_TABLES, group) || !Array.isArray(sold)) return false;
  const { prizes } = PRIZE_TABLES[group];
  return sold.length === prizes.length && sold.every((count, index) => (
    Number.isSafeInteger(count) && count >= 0 && count <= prizes[index][1]
  ));
}

export function birdRowPrize(cells) {
  const [first, second, third] = cells;
  return first === second && first === third ? BIRD_SYMBOLS[first].value : 0;
}

function multipliedPrize(cells, symbols) {
  const subtotal = cells.slice(0, -1).reduce((total, cell) => total + symbols[cell].value, 0);
  return subtotal * cells.at(-1);
}

export function treasureCellPrize({ prize, factor }) {
  return prize * factor;
}

export function sharedFactorBreakdown(cells) {
  const subtotal = sum(cells.slice(0, -1));
  const factor = cells.at(-1);
  return { subtotal, factor, payout: subtotal * factor };
}

export function payoutFor(ticket) {
  const { cells, target } = ticket;
  const card = rulesForTicket(ticket);
  const { mechanic, prizes, symbols } = card;
  switch (mechanic) {
    case 'cash':
      return sum(cells);
    case 'pairs': {
      let payout = 0;
      for (let index = 0; index < cells.length; index += 3) {
        if (matchingPair(card, cells[index], cells[index + 1])) payout += cells[index + 2];
      }
      return payout;
    }
    case 'bonus-lines':
      return lanternLines(cells).length ? ticket.bonus : 0;
    case 'festival':
      return (lanternLines(cells).length ? ticket.bonus : 0) + sum(cells.slice(LINE_CELLS));
    case 'treasure-prizes':
      return cells.reduce((total, cell) => total + treasureCellPrize(cell), 0);
    case 'shared-factor':
      return sharedFactorBreakdown(cells).payout;
    case 'match':
      return cells.every(cell => cell === cells[0]) ? prizes[cells[0] + 1][0] : 0;
    case 'stars': {
      const starCount = cells.filter(cell => cell === 1).length;
      return prizes[Math.min(4, Math.max(0, starCount - 1))][0];
    }
    case 'numbers':
      return cells.reduce((total, cell) => total + (cell.number === target ? cell.prize : 0), 0);
    case 'lines':
      return prizes[Math.min(lanternLines(cells).length, 4)][0];
    case 'multiplier':
      return multipliedPrize(cells, symbols);
    case 'birds': {
      let payout = 0;
      for (let row = 0; row < cells.length; row += 3) {
        payout += birdRowPrize(cells.slice(row, row + 3));
      }
      return payout;
    }
    case 'tide':
      return cells.reduce((total, cell) => total + symbols[cell].value, 0);
  }
}

function validNumber(number) {
  return Number.isInteger(number) && number >= 1 && number <= 12;
}

export function isValidTicketBoard(ticket) {
  const { target, cells, rulesVersion } = ticket;
  if (rulesVersion !== undefined && ![1, 2, 3, RULES_VERSION].includes(rulesVersion)) return false;
  const { mechanic, prizes, symbols } = rulesForTicket(ticket);
  const values = prizes ? prizes.slice(1).map(([points]) => points) : LEGACY_NUMBER_PRIZES;
  const validAmount = amount => amount === 0 || values.includes(amount);
  const validTotal = () => validAmount(payoutFor(ticket));
  if (mechanic === 'numbers') {
    if (!validNumber(target)) return false;
    if (!cells.every(cell => cell && validNumber(cell.number) && values.includes(cell.prize))) return false;
    if (rulesVersion >= 3) return validTotal();
    return !prizes || cells.filter(cell => cell.number === target).length <= 1;
  }
  if (target !== null) return false;
  const validSymbol = cell => Number.isInteger(cell) && cell >= 0 && cell < symbols.length;
  if (mechanic === 'cash') return cells.every(validAmount) && validTotal();
  if (mechanic === 'pairs') return cells.every((cell, index) => (
    index % 3 === 2 ? values.includes(cell) : validSymbol(cell)
  )) && validTotal();
  if (mechanic === 'bonus-lines') return values.includes(ticket.bonus) && cells.every(validSymbol);
  if (mechanic === 'festival') {
    return values.includes(ticket.bonus) && cells.slice(0, LINE_CELLS).every(validSymbol)
      && cells.slice(LINE_CELLS).every(validAmount) && validTotal();
  }
  if (mechanic === 'treasure-prizes') return cells.every(cell => (
    cell && Number.isSafeInteger(cell.prize) && TREASURE_FACTORS.includes(cell.factor)
    && validAmount(treasureCellPrize(cell))
  )) && validTotal();
  if (mechanic === 'multiplier') {
    return PREVIOUS_MULTIPLIERS.has(cells.at(-1)) && cells.slice(0, -1).every(validSymbol) && validTotal();
  }
  if (mechanic === 'shared-factor') {
    return TREASURE_FACTORS.includes(cells.at(-1))
      && cells.slice(0, -1).every(points => Number.isSafeInteger(points) && points >= 0) && validTotal();
  }
  return cells.every(validSymbol);
}
