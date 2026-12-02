import {
  START_BALANCE, GOAL, TICKETS, BIRD_SYMBOLS, TREASURES,
  createGame, gameStatus, buyTicket, addScratchMarks, settleTicket, parseSave,
} from './game.js';
import { attachScratchBoard } from './scratch.js';
import { canPlaySound, playSound, primeSound, setSoundEnabled, soundEnabled } from './sound.js';

const byId = id => document.getElementById(id);
const format = new Intl.NumberFormat('zh-CN');
const SAVE_KEY = 'mmo-life-sim.lottery.v1';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const room = byId('shop-room');
const counter = byId('counter');
const workbench = byId('ticket-workbench');
const counterEdge = document.querySelector('.counter-edge');
const rulesDialog = byId('rules-dialog');
const walletBook = document.querySelector('.wallet-book');
const ticketContent = byId('ticket-content');
const backButton = byId('back-to-counter');
const repeatButton = byId('repeat-ticket');
const soundButton = byId('sound-toggle');
const settleButton = byId('settle-ticket');
const revealButton = byId('reveal-cell');
const resumeButton = byId('resume-ticket');
const newGameButton = byId('new-game');
let saving = true;
let state = readSave() ?? createGame();
let activeTicket = null;
let scratchBoard = null;
let roomMotion;
let travelingPaper;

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

const coverMarks = {
  birds: '〰　✦　♛',
  lantern: '03　07　11',
  tide: '◈　◎　⚓︎',
};

byId('ticket-list').innerHTML = Object.entries(TICKETS).map(([kind, card]) => `
  <button class="counter-ticket theme-${kind}" data-ticket="${kind}" type="button"
    aria-label="拿一张${card.name}，${card.price} 积分" aria-describedby="tip-${kind}">
    <span class="ticket-print" aria-hidden="true">
      <span class="printed-name">${card.name}</span>
      <span class="print-cells">${coverMarks[kind]}</span>
    </span>
    <span class="price-tag" aria-hidden="true"><strong>${card.price}</strong> 分<span class="price-state"></span></span>
    <span class="sr-only" id="tip-${kind}">${card.summary}</span>
  </button>`).join('');

byId('ticket-rules').innerHTML = Object.values(TICKETS).map(card => `
  <section><h3>${card.name} <span>${card.price} 分</span></h3><p>${card.rule}</p></section>`).join('');

const buyButtons = [...document.querySelectorAll('[data-ticket]')];

function setText(id, text) {
  const element = byId(id);
  if (element.textContent !== text) element.textContent = text;
}

const counterMessages = {
  open: { note: '轻点架上的纸票', clerk: '票都在架上，挑张顺眼的。' },
  pending: { note: '上次那张还没刮完', clerk: '你的票还在这儿，接着刮吧。' },
  won: { note: '这局已经达到目标', clerk: '到你要攒的数了。再来一局？' },
  ended: { note: '手里的积分买不起下一张', clerk: '这局到这儿了。想再试随时来。' },
};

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
  if (workbench.hidden) {
    setText('shop-message', counterMessages[phase].note);
    setText('clerk-line', counterMessages[phase].clerk);
  }
  resumeButton.hidden = phase !== 'pending';
  newGameButton.hidden = phase !== 'won' && phase !== 'ended';

  for (const button of buyButtons) {
    const card = TICKETS[button.dataset.ticket];
    button.disabled = phase !== 'open' || state.balance < card.price;
    const note = phase === 'open' && button.disabled ? ' · 不够' : '';
    button.querySelector('.price-state').textContent = note;
    button.setAttribute('aria-label', `拿一张${card.name}，${card.price} 积分${note}`);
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
  setText('scratch-status', remaining ? `还剩 ${remaining} 格` : '可以兑奖了');
  setText('shop-message', remaining ? '按住拖动刮银膜' : '银膜刮完了');
  settleButton.disabled = remaining !== 0;
  revealButton.disabled = remaining === 0;
}

function captureShelfPaper(button) {
  if (reducedMotion.matches) return null;
  const cover = button.querySelector('.ticket-print');
  const rect = cover.getBoundingClientRect();
  const { width, height, transform, boxShadow } = getComputedStyle(cover);
  const w = parseFloat(width);
  const h = parseFloat(height);
  if (!w || !h) return null;
  const { a, b, c, d } = new DOMMatrixReadOnly(transform === 'none' ? undefined : transform);
  // Convert the rotated cover's viewport bounds back to its top-left corner.
  const x = rect.left - Math.min(0, a * w, c * h, a * w + c * h);
  const y = rect.top - Math.min(0, b * w, d * h, b * w + d * h);
  const copy = cover.cloneNode(true);
  copy.classList.add('traveling-ticket', `theme-${button.dataset.ticket}`);
  Object.assign(copy.style, { width, height, boxShadow });
  return { copy, w, h, x, y, transform: `matrix(${a}, ${b}, ${c}, ${d}, ${x}, ${y})` };
}

function animateCamera(from, to) {
  if (reducedMotion.matches || Math.abs(to - from) < 1) return;
  roomMotion = room.animate({ height: [from + 'px', to + 'px'] }, {
    duration: 290, easing: 'cubic-bezier(.22,.69,.35,1)',
  });
}

function slidePaper(paper, pickup, target) {
  if (reducedMotion.matches) return;
  if (!pickup) {
    paper.animate([
      { transform: 'translate(10px, -18px) rotate(2deg)', opacity: 0.35 },
      { transform: 'none', opacity: 1 },
    ], { duration: 220, easing: 'ease-out' });
    return;
  }

  const { copy, w, h, x, y, transform } = pickup;
  const liftedX = x + (target.left - x) * 0.22;
  const liftedY = y + (target.top - y) * 0.22 - 20;
  const landing = `translate(${target.left}px, ${target.top}px) scale(${target.width / w}, ${target.height / h})`;
  travelingPaper?.remove();
  travelingPaper = copy;
  document.body.append(copy);
  const flight = copy.animate([
    { transform, opacity: 1 },
    { transform: `translate(${liftedX}px, ${liftedY}px) rotate(-3deg) scale(1.07)`, opacity: 1, offset: 0.24 },
    { transform: landing, opacity: 0.84, offset: 0.81 },
    { transform: landing, opacity: 0 },
  ], { duration: 420, easing: 'cubic-bezier(.25,.57,.32,1)', fill: 'both' });
  paper.animate([{ opacity: 0 }, { opacity: 0, offset: 0.58 }, { opacity: 1 }], {
    duration: 420, easing: 'ease-out', fill: 'backwards',
  });
  function removeCopy() {
    copy.remove();
    if (travelingPaper === copy) travelingPaper = null;
  }
  flight.finished.then(removeCopy, removeCopy);
}

function openTicket(pickup) {
  const ticket = state.pending;
  if (!ticket) return;
  const previousHeight = room.getBoundingClientRect().height;
  roomMotion?.cancel();
  const card = TICKETS[ticket.kind];
  const reference = { gameId: state.id, number: ticket.number, kind: ticket.kind };
  activeTicket = reference;
  setText('bench-title', '手边的彩票');
  setText('clerk-line', '拿好了，刮开看看。');
  const target = ticket.kind === 'lantern'
    ? `<div class="lucky-number">幸运号 <strong>${ticketNumber(ticket.target)}</strong></div>` : '';
  ticketContent.innerHTML = `
    <div class="scratch-paper theme-${ticket.kind}">
      <div class="paper-heading">
        <span class="paper-name">${card.name}</span>
        ${target || `<span class="paper-price">${card.price} 分</span>`}
      </div>
      <p class="paper-rule">${card.rule}</p>
      <div class="scratch-board" role="group" aria-label="刮奖区，拖动或使用刮开一格按钮">
        ${ticket.cells.map(value => `<div class="scratch-cell">
          <div class="cell-face" aria-hidden="true">${cellFace(ticket, value)}</div>
          <canvas aria-hidden="true"></canvas>
        </div>`).join('')}
        <div class="scratch-coin" aria-hidden="true"></div>
      </div>
    </div>`;
  scratchBoard = attachScratchBoard(
    ticketContent.querySelector('.scratch-board'),
    changes => changeGame(current => addScratchMarks(current, reference, changes)),
    strength => playSound('scrape', strength),
  );
  scratchBoard.apply(ticket.marks);
  updateScratchControls();
  byId('scratch-actions').hidden = false;
  byId('receipt-actions').hidden = true;
  counter.hidden = true;
  workbench.hidden = false;
  walletBook.open = false;
  document.body.dataset.view = 'bench';
  backButton.focus({ preventScroll: true });
  window.scrollTo(0, 0);
  const paper = ticketContent.firstElementChild;
  const landing = paper.getBoundingClientRect();
  animateCamera(previousHeight, room.getBoundingClientRect().height);
  slidePaper(paper, pickup, landing);
  playSound('paper');
}

function showReceipt(last) {
  const phase = gameStatus(state);
  const receipt = byId('receipt-actions');
  const endMessage = phase === 'won' ? '你达成了本局目标。'
    : phase === 'ended' ? '余额不足以再买一张票。' : '';
  setText('bench-title', '这张已经兑完');
  setText('receipt-prize', last.payout ? `中奖 +${format.format(last.payout)} 分` : '这张没中');
  setText('receipt-note', endMessage);
  byId('receipt-note').hidden = !endMessage;
  setText('shop-message', '这张票已兑');
  setText('clerk-line', phase === 'open'
    ? last.payout ? '中了，分给你加上了。' : '这张空了。还想拿票就告诉我。'
    : counterMessages[phase].clerk);
  scratchBoard.apply(Array(TICKETS[last.kind].cells).fill(null));
  scratchBoard = null;
  byId('scratch-actions').hidden = true;
  receipt.hidden = false;
  receipt.classList.toggle('is-win', last.payout > 0);
  setText('repeat-ticket', `再拿一张 · ${TICKETS[last.kind].price} 分`);
  updateRepeatButton();
  (repeatButton.hidden ? backButton : repeatButton).focus({ preventScroll: true });
  const overflow = receipt.getBoundingClientRect().bottom + 14 - counterEdge.getBoundingClientRect().top;
  if (overflow > 0) window.scrollBy({ top: overflow, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
}

function updateRepeatButton() {
  repeatButton.hidden = gameStatus(state) !== 'open' || state.balance < TICKETS[activeTicket.kind].price;
}

function returnToCounter() {
  const previousHeight = room.getBoundingClientRect().height;
  roomMotion?.cancel();
  travelingPaper?.remove();
  travelingPaper = null;
  const previousButton = buyButtons.find(button => button.dataset.ticket === activeTicket?.kind);
  activeTicket = null;
  scratchBoard = null;
  ticketContent.replaceChildren();
  workbench.hidden = true;
  counter.hidden = false;
  delete document.body.dataset.view;
  renderCounter();
  const nextFocus = !resumeButton.hidden ? resumeButton : !newGameButton.hidden ? newGameButton
    : previousButton && !previousButton.disabled ? previousButton : byId('counter-title');
  nextFocus.focus({ preventScroll: true });
  window.scrollTo(0, 0);
  animateCamera(previousHeight, room.getBoundingClientRect().height);
}

function updateScreen(next) {
  state = next;
  renderCounter();
  if (!activeTicket || workbench.hidden) return;
  if (state.id !== activeTicket.gameId) {
    returnToCounter();
  } else if (scratchBoard && state.pending?.number === activeTicket.number) {
    scratchBoard.apply(state.pending.marks);
    updateScratchControls();
  } else if (scratchBoard && state.last?.number === activeTicket.number) {
    showReceipt(state.last);
  } else if (scratchBoard) {
    returnToCounter();
  } else {
    updateRepeatButton();
  }
}

async function takeTicket(kind, sourceButton) {
  primeSound();
  const pickup = sourceButton ? captureShelfPaper(sourceButton) : null;
  const gameId = state.id;
  let bought;
  await changeGame(current => {
    if (current.id !== gameId) return current;
    const next = buyTicket(current, kind);
    if (next !== current) bought = next.pending.number;
    return next;
  });
  if (bought && state.id === gameId && state.pending?.number === bought) openTicket(pickup);
}

function updateSoundButton() {
  soundButton.hidden = !canPlaySound;
  soundButton.setAttribute('aria-label', '游戏音效');
  soundButton.setAttribute('aria-pressed', String(soundEnabled()));
  setText('sound-toggle', soundEnabled() ? '音效开' : '音效关');
}

for (const button of buyButtons) {
  button.addEventListener('click', () => takeTicket(button.dataset.ticket, button));
}

byId('open-rules').addEventListener('click', () => rulesDialog.showModal());
soundButton.addEventListener('click', () => {
  setSoundEnabled(!soundEnabled());
  primeSound();
  updateSoundButton();
});
resumeButton.addEventListener('click', () => {
  primeSound();
  openTicket();
});
repeatButton.addEventListener('click', () => {
  if (activeTicket) takeTicket(activeTicket.kind);
});
backButton.addEventListener('click', returnToCounter);
revealButton.addEventListener('click', () => {
  primeSound();
  scratchBoard?.revealNext();
});
settleButton.addEventListener('click', async () => {
  primeSound();
  const reference = activeTicket;
  if (!reference) return;
  let effect;
  await changeGame(current => {
    const next = settleTicket(current, reference);
    if (next !== current) effect = next.last.payout ? 'win' : 'stamp';
    return next;
  });
  if (effect) playSound(effect);
});
newGameButton.addEventListener('click', async () => {
  const gameId = state.id;
  await changeGame(current => current.id === gameId
    && (gameStatus(current) === 'won' || gameStatus(current) === 'ended') ? createGame() : current);
  byId('counter-title').focus();
});
window.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !rulesDialog.open && !workbench.hidden) returnToCounter();
});
window.addEventListener('storage', event => {
  if (event.key !== SAVE_KEY) return;
  const saved = readSave();
  if (saved) updateScreen(saved);
});

setText('start-balance', String(START_BALANCE));
updateSoundButton();
renderCounter();
