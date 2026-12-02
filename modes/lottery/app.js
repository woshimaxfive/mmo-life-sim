import {
  START_BALANCE, GOAL, TICKETS, BIRD_SYMBOLS, TREASURES,
  createGame, gameStatus, buyTicket, addScratchMarks, settleTicket, parseSave, birdRowPrize,
} from './game.js';
import { attachScratchBoard } from './scratch.js';
import { canPlaySound, playSound, primeSound, setSoundEnabled, soundEnabled } from './sound.js';

const byId = id => document.getElementById(id);
const format = new Intl.NumberFormat('zh-CN');
const SAVE_KEY = 'mmo-life-sim.lottery.v1';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const room = byId('shop-room');
const workbench = byId('ticket-workbench');
const benchSurface = workbench.querySelector('.bench-surface');
const benchPaper = workbench.querySelector('.bench-paper');
const rulesDialog = byId('rules-dialog');
const walletBook = document.querySelector('.wallet-book');
const ticketContent = byId('ticket-content');
const receiptPaper = byId('receipt-paper');
const backButton = byId('back-to-counter');
const confirmButton = byId('confirm-purchase');
const repeatButton = byId('repeat-ticket');
const restartButton = byId('restart-ticket');
const soundButton = byId('sound-toggle');
const settleButton = byId('settle-ticket');
const revealButton = byId('reveal-cell');
const scratchTools = byId('scratch-tools');
const resumeButton = byId('resume-ticket');
const newGameButton = byId('new-game');
let saving = true;
let state = readSave() ?? createGame();
let activeTicket = null;
let scratchBoard = null;
let heldButton;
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

const ticketPrints = [
  { id: 'kingfisher', kind: 'bird-slip', name: '翠鸟小签', art: 0, extraArt: true, ink: '#214851', default: true },
  { id: 'paper-kite', kind: 'bird-slip', name: '巷尾纸鸢', art: 1, extraArt: true, ink: '#65513a' },
  { id: 'green-crane', kind: 'birds', name: '青鸟连星', art: 0, ink: '#174439', default: true },
  { id: 'bamboo-wings', kind: 'birds', name: '竹窗飞羽', art: 1, ink: '#23444a' },
  { id: 'night-birds', kind: 'birds', name: '夜燕归巢', art: 2, ink: '#713528' },
  { id: 'snow-egret', kind: 'alley-numbers', name: '雪羽对号', art: 3, ink: '#594128' },
  { id: 'marigold', kind: 'alley-numbers', name: '巷口对号', art: 2, extraArt: true, ink: '#28394d', default: true },
  { id: 'violet-lamps', kind: 'alley-numbers', name: '花灯夜色', art: 6, ink: '#342946' },
  { id: 'gold-seal', kind: 'alley-numbers', name: '金灯福签', art: 7, ink: '#644425' },
  { id: 'red-crackers', kind: 'alley-numbers', name: '满街红', art: 3, extraArt: true, ink: '#663326' },
  { id: 'paper-lantern', kind: 'lantern', name: '灯笼对号', art: 4, ink: '#833825', default: true },
  { id: 'lantern-alley', kind: 'lantern', name: '纸灯街', art: 5, ink: '#594034' },
  { id: 'river-dusk', kind: 'tide', name: '江湾拾贝', art: 8, ink: '#24504b' },
  { id: 'blue-tide', kind: 'tide', name: '潮汐寻宝', art: 9, ink: '#223f5d', default: true },
  { id: 'coral-bay', kind: 'tide', name: '珊瑚湾', art: 10, ink: '#51404b' },
  // Previous prints can still be resumed at their original denomination.
  { id: 'snow-crane', kind: 'birds', name: '雪羽', art: 3, ink: '#594128', archived: true },
  { id: 'night-market', kind: 'lantern', name: '夜市花灯', art: 6, ink: '#342946', archived: true },
  { id: 'gold-lantern', kind: 'lantern', name: '金灯猜号', art: 7, ink: '#644425', archived: true },
  { id: 'violet-tide', kind: 'tide', name: '紫潮', art: 11, ink: '#473641', archived: true },
];

const printLabels = { birds: '横排对图', lantern: '对幸运号', tide: '刮潮池' };
const shelfRatios = { 5: 1, 10: 2 / 3, 20: 1 / 2, 25: 2 / 5, 50: 1 / 3 };
const shelfPrints = ticketPrints.filter(print => !print.archived);

function printFor(kind, id) {
  return ticketPrints.find(print => print.kind === kind && print.id === id)
    ?? ticketPrints.find(print => print.kind === kind && print.default);
}

function printStyle({ art, extraArt, ink }) {
  const [columns, rows] = extraArt ? [2, 2] : [4, 3];
  const atlas = extraArt ? '--ticket-atlas-extra' : '--ticket-atlas';
  const x = (art % columns) * 100 / (columns - 1);
  const y = Math.floor(art / columns) * 100 / (rows - 1);
  return `--print-atlas: var(${atlas}); --print-size: ${columns * 100}% ${rows * 100}%; --print-x: ${x}%; --print-y: ${y}%; --print-ink: ${ink}`;
}

function shelfPrint(print) {
  const { id, kind, name } = print;
  const { mechanic, cells, price, summary } = TICKETS[kind];
  return `
    <button class="counter-ticket theme-${mechanic}" data-ticket="${kind}" data-print="${id}" type="button"
      style="${printStyle(print)}" aria-describedby="tip-${id}">
      <span class="ticket-print" aria-hidden="true">
        <span class="print-art"><span>${name}</span></span>
        <span class="print-foil">${'<i></i>'.repeat(cells)}</span>
        <span class="print-imprint"><span>${printLabels[mechanic]}</span><b>${price}<small> 分</small></b></span>
      </span>
      <span class="sr-only" id="tip-${id}">${summary}</span>
    </button>`;
}

function shelfGroup(price) {
  const prints = shelfPrints.filter(print => TICKETS[print.kind].price === price);
  return `
    <div class="ticket-group" id="rack-${price}" role="group" aria-label="${price} 分的票"
      style="--group-size: ${prints.length}; --paper-ratio: ${shelfRatios[price]}">
      ${prints.map(shelfPrint).join('')}
      <span class="rack-price" aria-hidden="true">${price} 分</span>
    </div>`;
}

const birdCell = `<span class="scratch-cell">
  <span class="cell-face" aria-hidden="true"></span>
  <canvas aria-hidden="true" hidden></canvas>
</span>`;
const birdPrint = (name, { cells, price, summary }) => `
  <span class="bird-art">
    <span class="bird-name">${name}</span>
    <span class="bird-price">${price}<small> 分</small></span>
  </span>
  <span class="bird-board">
    ${`<span class="bird-row">${birdCell.repeat(3)}</span>`.repeat(cells / 3)}
    <span class="scratch-coin" aria-hidden="true" hidden></span>
  </span>
  <span class="bird-legend">
    <span>${summary}即中</span>
    <span class="bird-prizes" aria-label="${BIRD_SYMBOLS.map(({ name, value }) => `${name} ${value} 分`).join('，')}">
      ${BIRD_SYMBOLS.map(({ glyph, value }) => `<span aria-hidden="true">${glyph} <b>${value}</b></span>`).join('')}
    </span>
  </span>`;

const shelfPrices = [...new Set(shelfPrints.map(print => TICKETS[print.kind].price))]
  .sort((left, right) => left - right);
const ticketList = byId('ticket-list');
const denominationNav = byId('denomination-nav');
ticketList.style.setProperty('--ticket-count', shelfPrints.length);
ticketList.innerHTML = shelfPrices.map(shelfGroup).join('');
denominationNav.innerHTML = shelfPrices.map(price => `
  <button type="button" data-price="${price}" aria-controls="rack-${price}" aria-label="查看 ${price} 分的票">${price} 分</button>`).join('');

byId('ticket-rules').innerHTML = Object.values(TICKETS).map(card => `
  <section><h3>${card.name} <span>${card.price} 分</span></h3><p>${card.rule}</p></section>`).join('');

const buyButtons = [...document.querySelectorAll('[data-ticket]')];

function setText(id, text) {
  const element = byId(id);
  if (element.textContent !== text) element.textContent = text;
}

const counterMessages = {
  open: { clerk: '挑张票拿起来看看。', mood: 'welcome' },
  pending: { clerk: '上次那张还在这儿，接着刮。', mood: 'look' },
  won: { clerk: '攒够了。今天手气可以啊。', mood: 'win' },
  ended: { clerk: '积分不够了。想再玩就开一局。', mood: 'close' },
};

function setClerk(mood, line) {
  if (room.dataset.mood !== mood) room.dataset.mood = mood;
  setText('clerk-line', line);
}

function renderCounter() {
  const phase = gameStatus(state);
  setText('balance', format.format(state.balance));
  setText('turns', format.format(state.turns));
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
  if (!workbench.open) {
    const { clerk, mood } = counterMessages[phase];
    setClerk(mood, clerk);
  }
  resumeButton.hidden = phase !== 'pending';
  newGameButton.hidden = phase !== 'won' && phase !== 'ended';

  for (const button of buyButtons) {
    const print = printFor(button.dataset.ticket, button.dataset.print);
    const { price } = TICKETS[print.kind];
    const unaffordable = state.balance < price;
    button.disabled = phase !== 'open' || unaffordable;
    button.setAttribute('aria-label', `拿起${print.name}，${price} 积分${unaffordable ? '，积分不足' : ''}`);
  }
}

function cellFace(ticket, value) {
  const { mechanic } = TICKETS[ticket.kind];
  if (mechanic === 'lantern') {
    return `<strong class="cell-number">${ticketNumber(value.number)}</strong><span>${value.prize} 分</span>`;
  }
  const symbol = (mechanic === 'birds' ? BIRD_SYMBOLS : TREASURES)[value];
  return `<strong class="cell-symbol" aria-hidden="true">${symbol.glyph}</strong><span>${symbol.name}</span>`;
}

function updateScratchControls() {
  const remaining = state.pending.marks.filter(mark => mark !== null).length;
  setText('scratch-status', remaining ? `还剩 ${remaining} 格` : '可以兑奖了');
  settleButton.disabled = remaining !== 0;
  const focus = document.activeElement;
  if (!remaining && (focus === revealButton || scratchTools.contains(focus))) {
    settleButton.focus({ preventScroll: true });
  }
  revealButton.disabled = remaining === 0;
  scratchTools.disabled = remaining === 0;
}

function updateScratchBrush() {
  scratchBoard?.setBrush(scratchTools.querySelector('input:checked').value);
}

function holdShelfSlot(button) {
  if (heldButton === button) return;
  heldButton?.classList.remove('is-held');
  heldButton = button;
  heldButton?.classList.add('is-held');
}

function clearFlight() {
  travelingPaper?.getAnimations().forEach(animation => animation.cancel());
  travelingPaper?.remove();
  travelingPaper = null;
}

function captureShelfPaper(button, lifting = false) {
  if (!button || reducedMotion.matches) return null;
  const cover = button.querySelector('.ticket-print');
  const rect = (lifting ? cover : button).getBoundingClientRect();
  const { width, height } = rect;
  if (!width || !height) return null;
  const copy = cover.cloneNode(true);
  copy.classList.add('traveling-ticket', `theme-${TICKETS[button.dataset.ticket].mechanic}`);
  copy.style.cssText = button.style.cssText;
  copy.style.width = `${width}px`;
  copy.style.height = `${height}px`;
  return { copy, rect };
}

function flyShelfPaper(pickup, paper, returning = false) {
  const { copy, rect: { left, top, width, height } } = pickup;
  const paperOpacity = returning ? Number(getComputedStyle(paper).opacity) : 0;
  const movingBackEarly = returning && travelingPaper && paperOpacity < 0.35;
  const target = (movingBackEarly ? travelingPaper : paper).getBoundingClientRect();
  const inHand = `translate(${target.left}px, ${target.top}px) scale(${target.width / width}, ${target.height / height})`;
  const liftedX = left + (target.left - left) * 0.18;
  const liftedY = top + (target.top - top) * 0.18 - 17;
  const duration = returning ? 280 : 350;
  clearFlight();
  paper.getAnimations().forEach(animation => animation.cancel());
  travelingPaper = copy;
  workbench.append(copy);
  const flight = copy.animate([
    { transform: `translate(${left}px, ${top}px)`, opacity: 1 },
    { transform: `translate(${liftedX}px, ${liftedY}px) rotate(-4deg) scale(1.08)`, opacity: 1, offset: 0.23 },
    { transform: inHand, opacity: 1, offset: 0.73 },
    { transform: inHand, opacity: movingBackEarly ? 1 : 0 },
  ], {
    duration, easing: 'cubic-bezier(.28,.58,.36,1)', fill: 'both',
    direction: returning ? 'reverse' : 'normal',
  });
  const fade = returning
    ? [{ opacity: paperOpacity }, { opacity: 0, offset: 0.38 }, { opacity: 0 }]
    : [{ opacity: 0 }, { opacity: 0, offset: 0.62 }, { opacity: 1 }];
  paper.animate(fade, {
    duration, fill: returning ? 'both' : 'backwards',
  });
  return flight.finished.catch(() => {}).then(() => {
    copy.remove();
    if (travelingPaper === copy) travelingPaper = null;
  });
}

function bringPaperIntoFocus(paper, previousRect) {
  if (reducedMotion.matches) return;
  let from = { transform: 'translate(8px, 24px) rotate(2deg) scale(.96)', opacity: 0.4 };
  if (previousRect?.width && previousRect.height) {
    const rect = paper.getBoundingClientRect();
    const x = previousRect.left - rect.left;
    const y = previousRect.top - rect.top;
    from = { transform: `translate(${x}px, ${y}px) scale(${previousRect.width / rect.width}, ${previousRect.height / rect.height})` };
  }
  paper.animate([from, { transform: 'none', opacity: 1 }], {
    duration: 260, easing: 'cubic-bezier(.22,.65,.34,1)', fill: 'backwards',
  });
}

function showWorkbench(focus) {
  walletBook.open = false;
  if (!workbench.open) workbench.showModal();
  focus.focus({ preventScroll: true });
}

function setWorkbenchActions(view) {
  workbench.dataset.view = view;
  byId('purchase-actions').hidden = view !== 'preview';
  byId('scratch-actions').hidden = view !== 'scratch';
  byId('receipt-actions').hidden = view !== 'receipt';
  receiptPaper.hidden = view !== 'receipt';
  backButton.classList.toggle('primary-button', view === 'receipt');
  setText('back-to-counter', { preview: '放回票架', scratch: '回柜台', receipt: '收票回柜台' }[view]);
}

function openPreview(button) {
  const print = printFor(button.dataset.ticket, button.dataset.print);
  const { price } = TICKETS[print.kind];
  if (gameStatus(state) !== 'open' || state.balance < price) return;
  primeSound();
  const pickup = captureShelfPaper(button, true);
  holdShelfSlot(button);
  activeTicket = { gameId: state.id, kind: print.kind, number: null, print: print.id };
  renderPaper(print);
  setText('bench-title', `查看${print.name}`);
  setText('confirm-purchase', `买这张 · ${price} 分`);
  setWorkbenchActions('preview');
  showWorkbench(confirmButton);
  if (pickup) void flyShelfPaper(pickup, ticketContent.firstElementChild);
  playSound('paper');
}

function prepareBirdBoard(ticket) {
  const board = ticketContent.querySelector('.bird-board');
  board.classList.add('scratch-board');
  board.setAttribute('role', 'group');
  board.setAttribute('aria-label', '刮奖区，拖动或使用刮开一格按钮');
  board.querySelectorAll('.scratch-cell').forEach((cell, index) => {
    cell.querySelector('.cell-face').innerHTML = cellFace(ticket, ticket.cells[index]);
    cell.querySelector('canvas').hidden = false;
  });
  board.querySelector('.scratch-coin').hidden = false;
}

function renderPaper(print, ticket = null) {
  const { kind, name } = print;
  const card = TICKETS[kind];
  if (card.mechanic === 'birds') {
    ticketContent.innerHTML = `<div class="scratch-paper bird-paper theme-birds" data-kind="${kind}" style="${printStyle(print)}">${birdPrint(name, card)}</div>`;
    if (ticket) prepareBirdBoard(ticket);
    return;
  }

  const target = ticket && card.mechanic === 'lantern'
    ? `<div class="lucky-number">幸运号 <strong>${ticketNumber(ticket.target)}</strong></div>` : '';
  const cells = Array.from({ length: card.cells }, (_, index) => `
    <div class="scratch-cell">${ticket ? `
      <div class="cell-face" aria-hidden="true">${cellFace(ticket, ticket.cells[index])}</div>
      <canvas aria-hidden="true"></canvas>` : ''}</div>`).join('');
  ticketContent.innerHTML = `
    <div class="scratch-paper theme-${card.mechanic}" style="${printStyle(print)}">
      <div class="paper-heading">
        <span class="paper-name">${name}</span>
        ${target || `<span class="paper-price">${card.price} 分</span>`}
      </div>
      <p class="paper-rule">${card.rule}</p>
      <div class="${ticket ? 'scratch-board' : 'preview-board'}" role="group" aria-label="刮奖区">
        ${cells}
        ${ticket ? '<div class="scratch-coin" aria-hidden="true"></div>' : ''}
      </div>
    </div>`;
}

function openTicket(inPlace = false) {
  const ticket = state.pending;
  if (!ticket) return;
  const previousRect = workbench.open && !reducedMotion.matches
    ? ticketContent.firstElementChild?.getBoundingClientRect() : null;
  const print = printFor(ticket.kind, ticket.print);
  const reference = { gameId: state.id, number: ticket.number, kind: ticket.kind, cells: ticket.cells, print: print.id };
  activeTicket = reference;
  setText('bench-title', `第 ${ticket.number} 张 · ${print.name}`);
  setClerk('look', '这张归你了。慢慢刮。');
  clearFlight();
  holdShelfSlot(buyButtons.find(button => button.dataset.print === print.id));
  renderPaper(print, ticket);
  scratchBoard = attachScratchBoard(
    ticketContent.querySelector('.scratch-board'),
    changes => changeGame(current => addScratchMarks(current, reference, changes)),
    (strength, brush) => playSound('scrape', strength, brush),
  );
  updateScratchBrush();
  scratchBoard.apply(ticket.marks);
  updateScratchControls();
  setWorkbenchActions('scratch');
  showWorkbench(settleButton.disabled ? revealButton : settleButton);
  bringPaperIntoFocus(ticketContent.firstElementChild, previousRect);
  playSound(inPlace ? 'buy' : 'paper');
}

function showReceipt(last) {
  const { cells, mechanic, price } = TICKETS[last.kind];
  const phase = gameStatus(state);
  const closing = phase === 'won' || phase === 'ended';
  const mood = closing ? counterMessages[phase].mood : last.payout ? 'win' : 'miss';
  const endMessage = phase === 'won' ? '攒到了本局目标。' : phase === 'ended' ? '本局结束' : '';
  const resultLine = mechanic === 'birds' && last.payout === price
    ? '中了！刚好把票钱挣回来。'
    : last.payout ? '哎，中了。分给你加上了。' : '这张空了。还想拿票就招呼我。';
  const coin = ticketContent.querySelector('.scratch-coin');
  setText('bench-title', '这张已经兑完');
  setText('receipt-prize', last.payout ? `中奖 +${format.format(last.payout)} 分` : '这张没中');
  setText('receipt-note', endMessage);
  byId('receipt-note').hidden = !endMessage;
  setClerk(mood, closing ? counterMessages[phase].clerk : resultLine);
  scratchBoard.apply(Array(cells).fill(null));
  scratchBoard = null;
  coin.hidden = true;
  if (mechanic === 'birds' && last.payout) {
    ticketContent.querySelectorAll('.bird-row').forEach((row, index) => {
      const prize = birdRowPrize(activeTicket.cells.slice(index * 3, index * 3 + 3));
      row.classList.toggle('is-match', prize > 0);
    });
  }
  receiptPaper.classList.toggle('is-win', last.payout > 0);
  receiptPaper.classList.toggle('is-closing', phase === 'ended');
  setText('receipt-stamp', last.payout ? '入账' : '已兑');
  setText('repeat-ticket', `再拿一张 · ${price} 分`);
  setWorkbenchActions('receipt');
  updateReceiptButtons();
  (restartButton.hidden ? backButton : restartButton).focus({ preventScroll: true });
}

function updateReceiptButtons() {
  const phase = gameStatus(state);
  restartButton.hidden = phase !== 'won' && phase !== 'ended';
  repeatButton.hidden = phase !== 'open' || state.balance < TICKETS[activeTicket.kind].price;
}

function returnToCounter() {
  clearFlight();
  scratchBoard?.stopScraping();
  const previousButton = heldButton;
  workbench.close();
  delete workbench.dataset.returning;
  benchSurface.inert = false;
  holdShelfSlot(null);
  activeTicket = null;
  scratchBoard = null;
  receiptPaper.hidden = true;
  ticketContent.replaceChildren();
  renderCounter();
  const nextFocus = !resumeButton.hidden ? resumeButton : !newGameButton.hidden ? newGameButton
    : previousButton && !previousButton.disabled ? previousButton : byId('counter-title');
  if (nextFocus === previousButton) previousButton.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  nextFocus.focus({ preventScroll: true });
}

async function leaveWorkbench() {
  const leaving = activeTicket;
  const isPreview = leaving?.number === null;
  if (workbench.hasAttribute('data-returning') || (isPreview && confirmButton.disabled)) return;
  scratchBoard?.stopScraping();
  primeSound();
  playSound('paper');
  const paper = ticketContent.firstElementChild;
  if (!paper || reducedMotion.matches) {
    returnToCounter();
    return;
  }

  workbench.dataset.returning = '';
  benchSurface.inert = true;
  const slot = isPreview ? captureShelfPaper(heldButton) : null;
  if (slot) {
    await flyShelfPaper(slot, paper, true);
  } else {
    const slide = benchPaper.animate([
      { transform: 'none', opacity: 1 },
      { transform: 'translate(16px, 82px) rotate(3deg) scale(.94)', opacity: 0 },
    ], { duration: 275, easing: 'cubic-bezier(.38,.06,.66,1)' });
    await slide.finished.catch(() => {});
  }
  if (activeTicket === leaving && workbench.open) returnToCounter();
}

function updateScreen(next) {
  state = next;
  renderCounter();
  if (!activeTicket || !workbench.open || workbench.hasAttribute('data-returning')) return;
  if (state.id !== activeTicket.gameId) {
    returnToCounter();
  } else if (activeTicket.number === null) {
    if (!confirmButton.disabled && (gameStatus(state) !== 'open' || state.balance < TICKETS[activeTicket.kind].price)) returnToCounter();
  } else if (scratchBoard && state.pending?.number === activeTicket.number) {
    scratchBoard.apply(state.pending.marks);
    updateScratchControls();
  } else if (scratchBoard && state.last?.number === activeTicket.number) {
    showReceipt(state.last);
  } else if (scratchBoard) {
    returnToCounter();
  } else {
    updateReceiptButtons();
  }
}

async function takeTicket(print, preview = null) {
  primeSound();
  const gameId = state.id;
  let bought;
  await changeGame(current => {
    if (current.id !== gameId) return current;
    const next = buyTicket(current, print.kind);
    if (next === current) return current;
    bought = next.pending.number;
    return { ...next, pending: { ...next.pending, print: print.id } };
  });
  if (bought && state.id === gameId && state.pending?.number === bought && (!preview || activeTicket === preview)
    && !workbench.hasAttribute('data-returning')) {
    openTicket(Boolean(preview));
  }
}

function updateSoundButton() {
  soundButton.hidden = !canPlaySound;
  soundButton.setAttribute('aria-label', '游戏音效');
  soundButton.setAttribute('aria-pressed', String(soundEnabled()));
  setText('sound-toggle', soundEnabled() ? '音效开' : '音效关');
}

for (const button of buyButtons) {
  button.addEventListener('click', () => openPreview(button));
}

ticketList.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const available = buyButtons.filter(button => !button.disabled);
  const index = available.indexOf(event.target);
  if (index < 0) return;
  const targets = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: available.length - 1 };
  if (!Object.hasOwn(targets, event.key)) return;

  event.preventDefault();
  const next = available[targets[event.key]];
  if (!next) return;
  next.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  next.focus({ preventScroll: true });
});

denominationNav.addEventListener('click', event => {
  const button = event.target.closest('[data-price]');
  if (!button) return;
  const group = byId(button.getAttribute('aria-controls'));
  const left = ticketList.getBoundingClientRect().left;
  const inset = Number.parseFloat(getComputedStyle(ticketList).paddingInlineStart);
  const fromKeyboard = event.detail === 0;
  ticketList.scrollBy({
    left: group.getBoundingClientRect().left - left - inset,
    behavior: fromKeyboard || reducedMotion.matches ? 'auto' : 'smooth',
  });
  if (fromKeyboard) group.querySelector('.counter-ticket:enabled')?.focus({ preventScroll: true });
});

confirmButton.addEventListener('click', async () => {
  const preview = activeTicket;
  if (preview?.number !== null || confirmButton.disabled) return;
  confirmButton.disabled = true;
  try {
    await takeTicket(printFor(preview.kind, preview.print), preview);
  } finally {
    confirmButton.disabled = false;
    updateScreen(state);
  }
});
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
  if (activeTicket) takeTicket(printFor(activeTicket.kind, activeTicket.print));
});
backButton.addEventListener('click', leaveWorkbench);
scratchTools.addEventListener('change', updateScratchBrush);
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
    if (next !== current) effect = gameStatus(next) === 'ended' ? 'close' : next.last.payout ? 'win' : 'miss';
    return next;
  });
  if (effect) playSound(effect);
});
async function startNewGame() {
  const gameId = state.id;
  await changeGame(current => current.id === gameId
    && (gameStatus(current) === 'won' || gameStatus(current) === 'ended') ? createGame() : current);
  byId('counter-title').focus();
}
newGameButton.addEventListener('click', startNewGame);
restartButton.addEventListener('click', startNewGame);
workbench.addEventListener('cancel', event => {
  event.preventDefault();
  leaveWorkbench();
});
window.addEventListener('resize', () => scratchBoard?.stopScraping());
window.addEventListener('storage', event => {
  if (event.key !== SAVE_KEY) return;
  const saved = readSave();
  if (saved) updateScreen(saved);
});

setText('start-balance', String(START_BALANCE));
setText('goal-target', format.format(GOAL));
updateSoundButton();
renderCounter();
