import {
  START_BALANCE, GOAL, TICKETS, BIRD_SYMBOLS, TREASURES,
  createGame, gameStatus, buyTicket, addScratchMarks, settleTicket, parseSave,
} from './game.js';
import { attachScratchBoard } from './scratch.js';

const byId = id => document.getElementById(id);
const format = new Intl.NumberFormat('zh-CN');
const SAVE_KEY = 'mmo-life-sim.lottery.v1';
const ticketDialog = byId('ticket-dialog');
const rulesDialog = byId('rules-dialog');
const ticketContent = byId('ticket-content');
const settleButton = byId('settle-ticket');
const revealButton = byId('reveal-cell');
const resumeButton = byId('resume-ticket');
const newGameButton = byId('new-game');
let saving = true;
let state = readSave() ?? createGame();
let activeTicket = null;
let scratchBoard = null;

function storageFailed() {
  saving = false;
  byId('storage-warning').hidden = false;
  byId('save-note').hidden = true;
}

function readSave() {
  if (!saving) return null;
  try {
    return parseSave(localStorage.getItem(SAVE_KEY));
  } catch {
    storageFailed();
    return null;
  }
}

function writeSave(game) {
  if (!saving) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(game));
  } catch {
    storageFailed();
  }
}

function changeGame(update) {
  const commit = () => {
    const current = readSave() ?? state;
    const next = update(current);
    if (next !== current) writeSave(next);
    updateScreen(next);
  };

  if (saving && navigator.locks) return navigator.locks.request(SAVE_KEY, commit);
  commit();
}

function ticketNumber(number) {
  return String(number).padStart(2, '0');
}

const designs = {
  birds: { foil: ['〰', '✦', '♛'], print: '同排集图' },
  lantern: { foil: ['07', '11', '04'], print: '幸运号码' },
  tide: { foil: ['◎', '≈', '◈'], print: '潮池宝物' },
};

byId('ticket-list').innerHTML = Object.entries(TICKETS).map(([kind, card]) => `
  <article class="sale-ticket theme-${kind}">
    <div class="ticket-print" aria-hidden="true">
      <span class="ticket-seal">${card.art}</span>
      <span class="printed-name">${card.name}</span>
      <span class="printed-rule">${designs[kind].print}</span>
      <div class="print-cells">${designs[kind].foil.map(symbol => `<span>${symbol}</span>`).join('')}</div>
    </div>
    <div class="sale-details">
      <div class="sale-title">
        <h3>${card.name}</h3>
        <span class="price"><strong>${card.price}</strong> 分</span>
      </div>
      <p>${card.summary}</p>
      <button class="buy-button" data-ticket="${kind}" type="button" aria-label="买一张${card.name}，${card.price} 积分">买一张 <span aria-hidden="true">↗</span></button>
    </div>
  </article>`).join('');

byId('ticket-rules').innerHTML = Object.values(TICKETS).map(card => `
  <section><h3>${card.name} <span>${card.price} 分</span></h3><p>${card.rule}</p></section>`).join('');

const buyButtons = [...document.querySelectorAll('[data-ticket]')];

function setText(id, text) {
  const element = byId(id);
  if (element.textContent !== text) element.textContent = text;
}

function renderCounter() {
  const phase = gameStatus(state);
  setText('balance', format.format(state.balance));
  setText('goal-label', `${format.format(state.balance)} / ${GOAL}`);
  byId('goal-progress').max = GOAL;
  byId('goal-progress').value = state.balance;
  setText('spent', format.format(state.spent));
  setText('earned', format.format(state.earned));
  if (state.last) {
    const card = TICKETS[state.last.kind];
    setText('last-result', `上次兑奖 · ${card.name} ${state.last.payout ? '+' + format.format(state.last.payout) + ' 分' : '未中奖'}`);
  } else {
    setText('last-result', '柜台还没有兑奖记录。');
  }
  const messages = {
    pending: '你手里还有一张票，兑奖后就能再买。',
    won: '达成目标了！可以再开一局。',
    ended: '余额不足以再买一张票。这局结束了。',
  };
  setText('shop-message', messages[phase] ?? '');
  byId('shop-message').hidden = phase === 'open';
  resumeButton.hidden = phase !== 'pending';
  newGameButton.hidden = phase !== 'won' && phase !== 'ended';

  for (const button of buyButtons) {
    const card = TICKETS[button.dataset.ticket];
    button.disabled = phase !== 'open' || state.balance < card.price;
    const label = phase === 'open' && button.disabled ? '积分不足' : '买一张';
    if (button.firstChild.nodeValue.trim() !== label) button.firstChild.nodeValue = label + ' ';
  }
}

function cellFace(ticket, value) {
  if (ticket.kind === 'lantern') {
    return `<strong class="cell-number">${ticketNumber(value.number)}</strong><span>${value.prize} 分</span>`;
  }
  const symbol = (ticket.kind === 'birds' ? BIRD_SYMBOLS : TREASURES)[value];
  return `<strong class="cell-symbol" aria-hidden="true">${symbol.glyph}</strong><span>${symbol.name}</span>`;
}

function updateScratchControls() {
  const remaining = state.pending.marks.filter(mark => mark !== null).length;
  setText('scratch-status', remaining ? `还剩 ${remaining} 格` : '已全部刮开');
  settleButton.disabled = remaining !== 0;
  revealButton.disabled = remaining === 0;
}

function openTicket() {
  const ticket = state.pending;
  if (!ticket) return;
  const card = TICKETS[ticket.kind];
  const reference = { gameId: state.id, number: ticket.number, kind: ticket.kind };
  activeTicket = reference;
  setText('dialog-title', '刮开彩票');
  const target = ticket.kind === 'lantern'
    ? `<div class="lucky-number">幸运号 <strong>${ticketNumber(ticket.target)}</strong></div>` : '';
  ticketContent.innerHTML = `
    <div class="scratch-paper theme-${ticket.kind}">
      <div class="paper-heading">
        <div><span class="paper-name">${card.name}</span><span class="paper-price">${card.price} 分 / 张</span></div>
        ${target}
      </div>
      <p class="paper-rule">${card.rule}</p>
      <div class="scratch-board" role="group" aria-label="刮奖区，拖动或使用刮开一格按钮">
        ${ticket.cells.map(value => `<div class="scratch-cell">
          <div class="cell-face" aria-hidden="true">${cellFace(ticket, value)}</div>
          <canvas aria-hidden="true"></canvas>
        </div>`).join('')}
      </div>
    </div>`;
  scratchBoard = attachScratchBoard(ticketContent.querySelector('.scratch-board'), changes => {
    changeGame(current => addScratchMarks(current, reference, changes));
  });
  scratchBoard.apply(ticket.marks);
  updateScratchControls();
  byId('scratch-actions').hidden = false;
  byId('receipt-actions').hidden = true;
  ticketDialog.showModal();
}

function showReceipt(last) {
  const phase = gameStatus(state);
  const endMessage = phase === 'won' ? '你达成了本局目标。'
    : phase === 'ended' ? '余额不足以再买一张票。' : '';
  setText('dialog-title', '兑奖结果');
  const card = TICKETS[last.kind];
  ticketContent.innerHTML = `
    <div class="receipt theme-${last.kind}" role="status">
      <p class="receipt-ticket">${card.name}</p>
      <p class="receipt-prize">${last.payout ? '中奖 +' + format.format(last.payout) + ' 分' : '这张未中奖'}</p>
      <p>钱包余额 ${format.format(state.balance)} 分。${endMessage}</p>
    </div>`;
  scratchBoard = null;
  byId('scratch-actions').hidden = true;
  byId('receipt-actions').hidden = false;
  byId('back-to-counter').focus();
}

function updateScreen(next) {
  state = next;
  renderCounter();
  if (!activeTicket || !ticketDialog.open) return;
  if (state.id !== activeTicket.gameId) {
    ticketDialog.close();
  } else if (scratchBoard && state.pending?.number === activeTicket.number) {
    scratchBoard.apply(state.pending.marks);
    updateScratchControls();
  } else if (scratchBoard && state.last?.number === activeTicket.number) {
    showReceipt(state.last);
  } else if (scratchBoard) {
    ticketDialog.close();
  }
}

for (const button of buyButtons) {
  button.addEventListener('click', async () => {
    const gameId = state.id;
    let bought;
    await changeGame(current => {
      if (current.id !== gameId) return current;
      const next = buyTicket(current, button.dataset.ticket);
      if (next !== current) bought = next.pending.number;
      return next;
    });
    if (bought && state.id === gameId && state.pending?.number === bought && !ticketDialog.open) openTicket();
  });
}

byId('open-rules').addEventListener('click', () => rulesDialog.showModal());
resumeButton.addEventListener('click', openTicket);
revealButton.addEventListener('click', () => scratchBoard?.revealNext());
settleButton.addEventListener('click', () => {
  const reference = activeTicket;
  changeGame(current => reference ? settleTicket(current, reference) : current);
});
newGameButton.addEventListener('click', async () => {
  const gameId = state.id;
  await changeGame(current => current.id === gameId
    && (gameStatus(current) === 'won' || gameStatus(current) === 'ended') ? createGame() : current);
  byId('counter-title').focus();
});
ticketDialog.addEventListener('close', () => {
  if (ticketDialog.open) return;
  const button = buyButtons.find(item => item.dataset.ticket === activeTicket?.kind);
  activeTicket = null;
  scratchBoard = null;
  if (!resumeButton.hidden) resumeButton.focus();
  else if (!newGameButton.hidden) newGameButton.focus();
  else if (button && !button.disabled) button.focus();
  else byId('counter-title').focus();
});
window.addEventListener('storage', event => {
  if (event.key !== SAVE_KEY) return;
  const saved = readSave();
  if (saved) updateScreen(saved);
});

setText('start-balance', String(START_BALANCE));
renderCounter();
