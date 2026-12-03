import test from 'node:test';
import assert from 'node:assert/strict';
import {
  START_BALANCE, GOAL, MARKS_PER_CELL, TICKETS, createGame, roundLimits, gameStatus,
  buyTicket, addScratchMarks, payoutFor, settleTicket, settledTickets, parseSave,
} from './game.js';
import { drawTicket, lanternLines, rulesForTicket, sharedFactorBreakdown, ticketForPrint, ticketOdds, treasureCellPrize } from './tickets.js';

const reference = game => ({ gameId: game.id, number: game.pending.number });

function rollFor(kind, payout, print) {
  const { prizes, copies } = ticketForPrint(kind, print);
  const index = prizes.findIndex(([points]) => points === payout);
  assert.ok(index >= 0, `Unknown award ${payout} for ${kind}`);
  return (prizes.slice(0, index).reduce((total, [, count]) => total + count, 0) + 0.5) / copies;
}

function revealAll(game) {
  const changes = game.pending.marks.map((_, index) => [index, null]);
  return addScratchMarks(game, reference(game), changes);
}

test('a pending ticket charges once and blocks other purchases', () => {
  const game = buyTicket(createGame(), 'lantern', () => 0);
  assert.equal(game.balance, START_BALANCE - 30);
  assert.equal(game.spent, 30);
  assert.equal(gameStatus(game), 'pending');
  assert.equal(buyTicket(game, 'birds'), game);
  assert.equal(settleTicket(game, reference(game)), game);
});

test('each new face pays according to what its cells reveal', () => {
  assert.equal(payoutFor({ kind: 'bird-slip', rulesVersion: 3, cells: [5, 0, 5] }), 10);
  assert.equal(payoutFor({ kind: 'birds', rulesVersion: 3, cells: [0, 0, 10, 1, 2, 500, 3, 3, 20] }), 30);
  assert.equal(payoutFor({ kind: 'alley-numbers', rulesVersion: 3, target: 8, cells: [
    { number: 8, prize: 20 }, { number: 10, prize: 780_000 }, { number: 8, prize: 30 },
  ] }), 50);
  const diagonal = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  assert.deepEqual(lanternLines(diagonal), [[0, 4, 8]]);
  assert.equal(payoutFor({ kind: 'lantern', rulesVersion: 3, bonus: 125, cells: diagonal }), 125);
  assert.equal(payoutFor({ kind: 'lantern', rulesVersion: 3, bonus: 125, cells: Array(9).fill(1) }), 125);
  assert.equal(payoutFor({ kind: 'lantern', rulesVersion: 3, bonus: 125, cells: Array(9).fill(0) }), 0);
  assert.equal(payoutFor({ kind: 'tide', rulesVersion: 3, cells: [
    { prize: 10, factor: 5 }, { prize: 25, factor: 2 }, { prize: 0, factor: 1 },
  ] }), 100);
  const kite = { kind: 'bird-slip', rulesVersion: 4, print: 'paper-kite' };
  assert.equal(payoutFor({ ...kite, cells: [2, 3, 10] }), 10);
  assert.equal(payoutFor({ ...kite, cells: [1, 1, 10] }), 0);
  const festival = { kind: 'lantern', rulesVersion: 4, print: 'lantern-alley', bonus: 50 };
  assert.equal(payoutFor({ ...festival, cells: [...diagonal, 50, 0, 0] }), 100);
  assert.equal(payoutFor({ ...festival, cells: [...diagonal, 0, 0, 0] }), 50);
  assert.equal(payoutFor({ ...festival, cells: [...Array(9).fill(0), 50, 0, 0] }), 50);
  assert.equal(payoutFor({ ...festival, cells: Array(12).fill(0) }), 0);
  const crackers = { kind: 'alley-numbers', rulesVersion: 4, print: 'red-crackers', cells: [
    { prize: 10, factor: 5 }, { prize: 25, factor: 2 }, ...Array(4).fill({ prize: 0, factor: 1 }),
  ] };
  assert.deepEqual(crackers.cells.map(treasureCellPrize), [50, 50, 0, 0, 0, 0]);
  assert.equal(payoutFor(crackers), 100);
  const river = { kind: 'tide', rulesVersion: 4, print: 'river-dusk', cells: [10, 10, 0, 0, 0, 5] };
  assert.deepEqual(sharedFactorBreakdown(river.cells), { subtotal: 20, factor: 5, payout: 100 });
  assert.equal(payoutFor(river), 100);
  assert.deepEqual(sharedFactorBreakdown([0, 0, 0, 0, 0, 2]), { subtotal: 0, factor: 2, payout: 0 });
});

test('published totals and first and last positions of every award agree with settlement', () => {
  const published = [
    ['bird-slip', undefined, 1_800_000, 724_906, 5_850_000, 100_000],
    ['birds', undefined, 1_800_000, 703_031, 11_700_000, 300_000],
    ['alley-numbers', undefined, 1_200_000, 449_311, 15_600_000, 780_000],
    ['lantern', undefined, 9_000_000, 3_304_306, 175_500_000, 1_000_000],
    ['tide', undefined, 9_000_000, 3_132_388, 292_500_000, 1_000_000],
    ['birds', 'night-birds', 1_800_000, 641_531, 11_700_000, 300_000],
    ['alley-numbers', 'gold-seal', 9_000_000, 3_215_052, 117_000_000, 1_000_000],
    ['lantern', 'lantern-alley', 9_000_000, 3_443_613, 175_500_000, 1_000_000],
    ['tide', 'river-dusk', 7_200_000, 2_666_985, 234_000_000, 1_000_000],
  ];
  const initial = createGame();
  let previous;
  for (const [kind, print, copies, winners, prizeTotal, highest] of published) {
    const card = ticketForPrint(kind, print);
    let first = 0;
    let total = 0;
    for (const [index, [points, count]] of card.prizes.entries()) {
      for (const [slot, draw] of [[first, 0.18], [first + count - 1, 0.83]]) {
        const calls = [(slot + 0.5) / copies];
        const bought = buyTicket(initial, kind, () => calls.shift() ?? draw, print);
        assert.equal(bought.sold[card.group][index], 1);
        assert.deepEqual(parseSave(JSON.stringify(bought)), bought);
        assert.equal(settleTicket(revealAll(bought), reference(bought)).last.payout, points, `${kind}, ${slot}`);
      }
      first += count;
      total += points * count;
    }
    assert.equal(first, copies);
    assert.equal(total, prizeTotal);
    const odds = ticketOdds(kind, print);
    assert.equal(odds.hit, winners / copies);
    assert.equal(odds.breakEven, odds.hit);
    assert.equal(odds.maxPrize, highest);
    assert.equal(odds.topCopies, 1);
    assert.equal(odds.returnRate, prizeTotal / (copies * card.price));
    const expectedLoss = card.price * (1 - odds.returnRate);
    if (!print) {
      if (previous) {
        assert.ok(odds.breakEven < previous.breakEven && highest >= previous.maxPrize);
        assert.ok(expectedLoss > previous.expectedLoss);
      }
      previous = { ...odds, expectedLoss };
    }
  }
});

test('the only jackpot is removed from its issue when drawn, and stock resets on a new issue', () => {
  const card = TICKETS.tide;
  const sold = card.prizes.map(([, count], index) => count - Number(index === 0 || index === card.prizes.length - 1));
  const jackpot = drawTicket('tide', () => 0.99, sold);
  assert.equal(payoutFor(jackpot.ticket), 1_000_000);
  assert.equal(sold.at(-1), 0);
  assert.equal(jackpot.sold.at(-1), 1);
  const last = drawTicket('tide', () => 0.99, jackpot.sold);
  assert.equal(payoutFor(last.ticket), 0);
  assert.deepEqual(last.sold, card.prizes.map(([, count]) => count));
  const next = drawTicket('tide', () => 0, last.sold);
  assert.deepEqual(next.sold, card.prizes.map((_, index) => Number(index === 0)));
});

test('prints debit their own prize group and share counts with prints in the same group', () => {
  const first = revealAll(buyTicket(createGame(), 'alley-numbers', () => 0, 'marigold'));
  const second = revealAll(buyTicket(settleTicket(first, reference(first)), 'alley-numbers', () => 0, 'gold-seal'));
  assert.equal(second.sold['alley-numbers'][0], 1);
  assert.equal(second.sold['snow-twenty'][0], 1);
  const third = buyTicket(settleTicket(second, reference(second)), 'alley-numbers', () => 0, 'red-crackers');
  assert.equal(third.sold['alley-numbers'][0], 1);
  assert.equal(third.sold['snow-twenty'][0], 2);
  assert.equal(third.pending.print, 'red-crackers');
  assert.deepEqual(parseSave(JSON.stringify(third)), third);
});

test('partly scratched tickets from the preceding rules still settle at their original values', () => {
  const cards = [
    ['bird-slip', null, [2, 2, 2], 90, undefined],
    ['birds', null, [0, 0, 0, 1, 2, 1, 2, 2, 2], 100, undefined],
    ['alley-numbers', 12, [{ number: 12, prize: 10 }, ...Array(5).fill({ number: 1, prize: 100 })], 10, undefined],
    ['lantern', 12, Array(9).fill({ number: 12, prize: 20 }), 180, undefined],
    ['tide', null, [0, 1, 2, 0, 4, 5], 315, undefined],
    ['bird-slip', null, [0, 0, 0], 2, 2],
    ['birds', null, [1, 0, 0, 0, 1, 0, 0, 0, 1], 10, 2],
    ['alley-numbers', 8, [{ number: 8, prize: 8 }, ...Array(5).fill({ number: 1, prize: 220 })], 8, 2],
    ['lantern', null, Array(9).fill(1), 425, 2],
    ['tide', null, [5, 3, 0, 2, 2, 10], 1400, 2],
    ['lantern', null, Array(9).fill(1), 75, 3, 'lantern-alley'],
    ['bird-slip', null, [0, 5, 0], 5, 3, 'paper-kite'],
    ['alley-numbers', 8, [{ number: 8, prize: 20 }, ...Array(5).fill({ number: 1, prize: 100 })], 20, 3, 'snow-egret'],
  ];
  for (const [kind, target, cells, payout, rulesVersion, print] of cards) {
    const price = kind === 'lantern' ? 25 : TICKETS[kind].price;
    const pending = { kind, target, cells, number: 1, marks: cells.map((_, index) => index === 0 ? [49, 50] : []) };
    if (rulesVersion) pending.rulesVersion = rulesVersion;
    if (print) pending.print = print;
    if (kind === 'lantern' && rulesVersion === 3) pending.bonus = 75;
    const legacy = { ...createGame(), version: 1, turns: 1, spent: price, balance: 120 - price, pending };
    const restored = parseSave(JSON.stringify(legacy));
    assert.deepEqual(restored, legacy);
    assert.deepEqual(roundLimits(restored), { startBalance: 120, goal: 400 });
    assert.equal(rulesForTicket(restored.pending).price, price);
    const settled = settleTicket(revealAll(restored), reference(restored));
    assert.equal(settled.last.payout, payout);
    assert.equal(settled.balance, 120 - price + payout);
  }
});

test('5- and 20-point tickets charge their own price and save their shorter boards', () => {
  for (const [kind, price, cells, payout] of [
    ['bird-slip', 5, 3, 10],
    ['alley-numbers', 20, 6, 50],
  ]) {
    const bought = buyTicket(createGame(), kind, () => rollFor(kind, payout));
    assert.equal(bought.balance, START_BALANCE - price);
    assert.equal(bought.pending.cells.length, cells);
    const reloaded = parseSave(JSON.stringify(bought));
    assert.deepEqual(reloaded, bought);
    const settled = settleTicket(revealAll(reloaded), reference(reloaded));
    assert.equal(settled.last.payout, payout);
    assert.equal(settled.balance, START_BALANCE - price + payout);
  }
});

test('a saved ticket retains the original result and merged scratch marks', () => {
  const first = buyTicket(createGame(), 'birds', () => 0);
  const ref = reference(first);
  const marked = addScratchMarks(first, ref, [[0, [41, 42]], [1, null]]);
  const reloaded = parseSave(JSON.stringify(marked));
  assert.deepEqual(reloaded, marked);
  const continued = addScratchMarks(reloaded, ref, [[0, [42, 43]], [1, [55]]]);
  assert.deepEqual(continued.pending.marks.slice(0, 2), [[41, 42, 43], null]);
  assert.deepEqual(continued.pending.cells, first.pending.cells);
  assert.equal(settleTicket(continued, ref), continued);
});

test('settling twice or replaying an earlier ticket leaves the ledger intact', () => {
  const game = revealAll(buyTicket(createGame(), 'birds', () => rollFor('birds', 50)));
  const ref = reference(game);
  const settled = settleTicket(game, ref);
  assert.equal(settled.balance, START_BALANCE - 10 + 50);
  assert.equal(settled.earned, 50);
  assert.equal(settled.pending, null);
  assert.equal(settleTicket(settled, ref), settled);

  const next = revealAll(buyTicket(settled, 'tide', () => 0));
  assert.equal(settleTicket(next, ref), next);
  assert.equal(addScratchMarks(next, ref, [[0, null]]), next);
  assert.equal(settleTicket(next, { ...reference(next), gameId: createGame().id }), next);
});

test('the ledger carries known older settlements forward and records each purchase once', () => {
  const older = { ...createGame(), version: 1, balance: 130, turns: 1, spent: 10, earned: 20,
    last: { kind: 'birds', number: 1, payout: 20, rulesVersion: 2 } };
  assert.deepEqual(settledTickets(older), [older.last]);

  const bought = buyTicket(older, 'bird-slip', () => 0, 'paper-kite');
  const ready = revealAll(bought);
  const ref = reference(ready);
  const settled = settleTicket(ready, ref);
  assert.deepEqual(settledTickets(settled), [older.last,
    { kind: 'bird-slip', number: 2, payout: 0, rulesVersion: 4, print: 'paper-kite' }]);
  const reloaded = parseSave(JSON.stringify(settled));
  assert.deepEqual(reloaded, settled);
  assert.equal(settleTicket(reloaded, ref), reloaded);
  assert.equal(parseSave(JSON.stringify({ ...settled, history: [settled.last, settled.last] })), null);
});

test('the last affordable ticket can still be settled and the game can end or win', () => {
  let game = createGame();
  assert.deepEqual(roundLimits(game), { startBalance: 100, goal: 1_000_000 });
  for (const kind of ['tide', 'lantern']) {
    game = revealAll(buyTicket(game, kind, () => 0));
    game = settleTicket(game, reference(game));
  }
  assert.equal(game.balance, 20);
  assert.equal(buyTicket(game, 'lantern'), game);

  for (const [kind, balance] of [['birds', 10], ['bird-slip', 5], ['bird-slip', 0]]) {
    assert.equal(gameStatus(game), 'open');
    game = revealAll(buyTicket(game, kind, () => 0));
    assert.equal(gameStatus(game), 'pending');
    game = settleTicket(game, reference(game));
    assert.equal(game.balance, balance);
  }
  assert.equal(gameStatus(game), 'ended');
  assert.equal(buyTicket(game, 'birds'), game);

  const loss = revealAll(buyTicket(createGame(), 'tide', () => 0));
  const halfBalance = settleTicket(loss, reference(loss));
  const jackpot = revealAll(buyTicket(halfBalance, 'tide', () => 0.99999999));
  const winner = settleTicket(jackpot, reference(jackpot));
  assert.equal(winner.balance, GOAL);
  assert.equal(gameStatus(winner), 'won');
  assert.equal(buyTicket(winner, 'birds'), winner);
});

test('incompatible or damaged saves are rejected safely', () => {
  const game = buyTicket(createGame(), 'lantern', () => 0);
  assert.equal(parseSave('{'), null);
  assert.equal(parseSave(JSON.stringify({ ...game, version: 0 })), null);
  assert.equal(parseSave(JSON.stringify({ ...game, balance: 17 })), null);
  assert.equal(parseSave(JSON.stringify({ ...game, sold: { lantern: [9_000_000] } })), null);
  assert.equal(parseSave(JSON.stringify({ ...game, pending: { ...game.pending, rulesVersion: 99 } })), null);
  game.pending.marks[0] = [MARKS_PER_CELL];
  assert.equal(parseSave(JSON.stringify(game)), null);
  const tide = buyTicket(createGame(), 'tide', () => 0);
  tide.pending.cells = [5, 5, 5, 5, 5, 10];
  assert.equal(parseSave(JSON.stringify(tide)), null);
});
