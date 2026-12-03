import { drawTicket, isValidTicketBoard, payoutFor, rulesForTicket, ticketForPrint, TICKETS, validSoldCounts } from './tickets.js';

export { BIRD_SYMBOLS, TREASURES, TICKETS, birdRowPrize, payoutFor } from './tickets.js';

export const START_BALANCE = 100;
export const GOAL = 1_000_000;
export const SCRATCH = Object.freeze({ width: 160, height: 96, step: 4 });
export const MARKS_PER_CELL = (SCRATCH.width / SCRATCH.step) * (SCRATCH.height / SCRATCH.step);

const MIN_PRICE = Math.min(...Object.values(TICKETS).map(({ price }) => price));
const OLD_ROUND = { startBalance: 120, goal: 400 };
const CURRENT_ROUND = { startBalance: START_BALANCE, goal: GOAL };

export function roundLimits(game) {
  return game.version === 1 ? OLD_ROUND : CURRENT_ROUND;
}

export function createGame() {
  return {
    version: 2,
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
  if (game.balance >= roundLimits(game).goal) return 'won';
  if (game.balance < MIN_PRICE) return 'ended';
  return 'open';
}

export function buyTicket(game, kind, random = Math.random, print) {
  if (!Object.hasOwn(TICKETS, kind) || gameStatus(game) !== 'open') return game;
  const { price, group } = ticketForPrint(kind, print);
  if (game.balance < price) return game;
  const turns = game.turns + 1;
  const { ticket, sold } = drawTicket(kind, random, game.sold?.[group], print);
  return {
    ...game, balance: game.balance - price, spent: game.spent + price, turns,
    sold: { ...game.sold, [group]: sold },
    pending: { ...ticket, number: turns, marks: ticket.cells.map(() => []) },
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

export function settledTickets(game) {
  const history = game.history ?? [];
  return game.last && game.last.number > (history.at(-1)?.number ?? 0) ? [...history, game.last] : history;
}

export function settleTicket(game, reference) {
  if (!sameTicket(game, reference) || game.pending.marks.some(mark => mark !== null)) return game;
  const { kind, number, rulesVersion, print } = game.pending;
  const payout = payoutFor(game.pending);
  const last = { kind, number, payout };
  if (rulesVersion !== undefined) last.rulesVersion = rulesVersion;
  if (typeof print === 'string') last.print = print;
  return {
    ...game, balance: game.balance + payout, earned: game.earned + payout, pending: null,
    last, history: [...settledTickets(game), last],
  };
}

function nonnegativeInteger(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function validMark(mark) {
  return mark === null || (Array.isArray(mark) && mark.length <= MARKS_PER_CELL
    && mark.every(point => nonnegativeInteger(point) && point < MARKS_PER_CELL));
}

function validTicket(ticket, turn) {
  if (!ticket || !Object.hasOwn(TICKETS, ticket.kind) || ticket.number !== turn) return false;
  const { cells: size } = rulesForTicket(ticket);
  if (!Array.isArray(ticket.cells) || ticket.cells.length !== size
    || !Array.isArray(ticket.marks) || ticket.marks.length !== size
    || !ticket.marks.every(validMark)) return false;
  return isValidTicketBoard(ticket);
}

function validReceipt(receipt, earned) {
  return receipt && Object.hasOwn(TICKETS, receipt.kind)
    && nonnegativeInteger(receipt.number) && receipt.number > 0
    && nonnegativeInteger(receipt.payout) && receipt.payout <= earned;
}

function validHistory(history, lastTurn, earned) {
  if (history === undefined) return true;
  if (!Array.isArray(history)) return false;
  let previous = 0;
  let total = 0;
  for (const receipt of history) {
    if (!validReceipt(receipt, earned) || receipt.number <= previous || receipt.number > lastTurn) return false;
    previous = receipt.number;
    total += receipt.payout;
  }
  return total <= earned;
}

export function parseSave(raw) {
  let game;
  try {
    game = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!game || ![1, 2].includes(game.version) || typeof game.id !== 'string' || !game.id
    || ![game.balance, game.spent, game.earned, game.turns].every(nonnegativeInteger)
    || game.balance !== roundLimits(game).startBalance + game.earned - game.spent) return null;
  if (game.sold !== undefined && (!game.sold || typeof game.sold !== 'object' || Array.isArray(game.sold)
    || !Object.entries(game.sold).every(([kind, sold]) => validSoldCounts(kind, sold)))) return null;
  if (game.pending !== null && (game.turns === 0 || !validTicket(game.pending, game.turns))) return null;
  const previousTurn = game.turns - Number(Boolean(game.pending));
  if (!validHistory(game.history, previousTurn, game.earned)) return null;
  if (previousTurn === 0) return game.last === null ? game : null;
  if (!validReceipt(game.last, game.earned) || game.last.number !== previousTurn) return null;
  return game;
}
