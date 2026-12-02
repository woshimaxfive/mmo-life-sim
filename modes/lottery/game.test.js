import test from 'node:test';
import assert from 'node:assert/strict';
import {
  START_BALANCE, GOAL, MARKS_PER_CELL, createGame, gameStatus,
  buyTicket, addScratchMarks, payoutFor, settleTicket, parseSave,
} from './game.js';

const reference = game => ({ gameId: game.id, number: game.pending.number });

function revealAll(game) {
  const changes = game.pending.marks.map((_, index) => [index, null]);
  return addScratchMarks(game, reference(game), changes);
}

test('a pending ticket charges once and blocks other purchases', () => {
  const game = buyTicket(createGame(), 'lantern', () => 0);
  assert.equal(game.balance, START_BALANCE - 25);
  assert.equal(game.spent, 25);
  assert.equal(gameStatus(game), 'pending');
  assert.equal(buyTicket(game, 'birds'), game);
  assert.equal(settleTicket(game, reference(game)), game);
});

test('each ticket uses its own additive payout rule', () => {
  assert.equal(payoutFor({ kind: 'birds', cells: [0, 0, 0, 1, 2, 1, 2, 2, 2] }), 100);
  assert.equal(payoutFor({
    kind: 'lantern',
    target: 12,
    cells: [{ number: 12, prize: 10 }, { number: 7, prize: 100 }, { number: 12, prize: 50 }],
  }), 60);
  assert.equal(payoutFor({ kind: 'tide', cells: [0, 1, 2, 0, 4, 5] }), 315);
});

test('5- and 20-point tickets charge their own price and save their shorter boards', () => {
  for (const [kind, price, cells, payout] of [
    ['bird-slip', 5, 3, 10],
    ['alley-numbers', 20, 6, 60],
  ]) {
    const bought = buyTicket(createGame(), kind, () => 0);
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
  const game = revealAll(buyTicket(createGame(), 'birds', () => 0));
  const ref = reference(game);
  const settled = settleTicket(game, ref);
  assert.equal(settled.balance, START_BALANCE - 10 + 30);
  assert.equal(settled.earned, 30);
  assert.equal(settled.pending, null);
  assert.equal(settleTicket(settled, ref), settled);

  const next = revealAll(buyTicket(settled, 'tide', () => 0));
  assert.equal(settleTicket(next, ref), next);
  assert.equal(addScratchMarks(next, ref, [[0, null]]), next);
  assert.equal(settleTicket(next, { ...reference(next), gameId: createGame().id }), next);
});

test('the last affordable ticket can still be settled and the game can end or win', () => {
  let game = createGame();
  for (let turn = 0; turn < 2; turn += 1) {
    game = revealAll(buyTicket(game, 'tide', () => 0));
    game = settleTicket(game, reference(game));
  }
  assert.equal(game.balance, 20);
  assert.equal(buyTicket(game, 'lantern'), game);

  const nonmatching = [0, 0.6, 0.9];
  for (const [kind, balance] of [['birds', 10], ['bird-slip', 5], ['bird-slip', 0]]) {
    let index = 0;
    assert.equal(gameStatus(game), 'open');
    game = revealAll(buyTicket(game, kind, () => nonmatching[index++ % nonmatching.length]));
    assert.equal(gameStatus(game), 'pending');
    game = settleTicket(game, reference(game));
    assert.equal(game.balance, balance);
  }
  assert.equal(gameStatus(game), 'ended');
  assert.equal(buyTicket(game, 'birds'), game);

  const jackpot = revealAll(buyTicket(createGame(), 'tide', () => 0.995));
  const winner = settleTicket(jackpot, reference(jackpot));
  assert.ok(winner.balance >= GOAL);
  assert.equal(gameStatus(winner), 'won');
  assert.equal(buyTicket(winner, 'birds'), winner);
});

test('incompatible or damaged saves are rejected safely', () => {
  const game = buyTicket(createGame(), 'lantern', () => 0);
  assert.equal(parseSave('{'), null);
  assert.equal(parseSave(JSON.stringify({ ...game, version: 0 })), null);
  assert.equal(parseSave(JSON.stringify({ ...game, balance: 17 })), null);
  game.pending.marks[0] = [MARKS_PER_CELL];
  assert.equal(parseSave(JSON.stringify(game)), null);
});
