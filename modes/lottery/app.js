import {
  createGame, roundLimits, gameStatus, buyTicket, addScratchMarks, settleTicket, settledTickets, parseSave,
} from './game.js';
import {
  LINE_CELLS, RULES_VERSION, birdRowPrize, lanternLines, matchingPair, payoutFor, rulesForTicket,
  sharedFactorBreakdown, ticketForPrint, ticketOdds, treasureCellPrize,
} from './tickets.js';
import { attachScratchBoard } from './scratch.js';
import { canPlaySound, playSound, primeSound, setSoundEnabled, soundEnabled } from './sound.js';

const byId = id => document.getElementById(id);
const format = new Intl.NumberFormat('zh-CN');
const percent = new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 2 });
const progressPercent = new Intl.NumberFormat('zh-CN', { style: 'percent', minimumFractionDigits: 4 });
const compact = new Intl.NumberFormat('zh-CN', { notation: 'compact', maximumFractionDigits: 1 });
const SAVE_KEY = 'mmo-life-sim.lottery.v4';
const PREVIOUS_SAVE_KEYS = ['mmo-life-sim.lottery.v3', 'mmo-life-sim.lottery.v2', 'mmo-life-sim.lottery.v1'];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const room = byId('shop-room');
const workbench = byId('ticket-workbench');
const benchSurface = workbench.querySelector('.bench-surface');
const benchPaper = workbench.querySelector('.bench-paper');
const rulesDialog = byId('rules-dialog');
const walletBook = document.querySelector('.wallet-book');
const walletHistory = byId('wallet-history');
const counterResult = byId('counter-result');
const ticketContent = byId('ticket-content');
const previewOdds = byId('preview-odds');
const backButton = byId('back-to-counter');
const confirmButton = byId('confirm-purchase');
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
    const current = localStorage.getItem(SAVE_KEY);
    if (current !== null) return parseSave(current);
    for (const key of PREVIOUS_SAVE_KEYS) {
      const previous = parseSave(localStorage.getItem(key));
      if (previous) return previous;
    }
    return null;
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
  { id: 'paper-lantern', kind: 'lantern', name: '灯笼连线', legacyName: '灯笼对号', art: 4, ink: '#833825', default: true },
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

const shelfRatios = { 5: 1, 10: 2 / 3, 20: 1 / 2, 30: 2 / 5, 50: 1 / 3 };
const shelfPrints = ticketPrints.filter(print => !print.archived);
const cardForPrint = ({ kind, id }) => ticketForPrint(kind, id);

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

const coveredCell = '<span class="cell-face" aria-hidden="true"></span><canvas aria-hidden="true" hidden></canvas>';

const crackerLayout = {
  name: 'crackers',
  zones: ({ cells }) => [{ id: 'cracker-zone', label: '爆竹区', stamp: '✴', count: cells, gold: true }],
};
const printedLayouts = {
  cash: {
    name: 'cash',
    zones: ({ cells, label }) => [{ id: 'award-zone', label, stamp: '✦', count: cells }],
  },
  pairs: {
    name: 'pairs',
    zones: ({ cells, label, consecutive }) => [{
      id: 'pair-zone', label, count: cells, stamp: consecutive ? '+' : '◆',
      columns: consecutive ? ['左号', '右号', '本排奖金'] : ['左图', '右图', '本排奖金'],
    }],
  },
  numbers: {
    name: 'numbers', mark: '幸运号',
    zones: ({ cells }) => [{ id: 'number-zone', label: '对号区', stamp: '◎', count: cells }],
  },
  'bonus-lines': {
    name: 'lines', mark: '连线奖',
    zones: ({ cells, symbols }) => {
      const stars = symbols[1].glyph === '✦';
      return [{ id: 'line-zone', label: stars ? '星阵区' : '灯阵区', stamp: symbols[1].glyph, count: cells }];
    },
  },
  'treasure-prizes': {
    name: 'treasure',
    zones: ({ cells }) => [{ id: 'treasure-zone', label: '寻宝区', stamp: '✿', count: cells, gold: true }],
  },
  festival: {
    name: 'festival', mark: '灯阵奖',
    zones: ({ cells }) => [
      { id: 'lights-zone', label: '灯阵区', stamp: '✺', count: LINE_CELLS },
      { id: 'cash-zone', label: '开盏区', stamp: '◇', count: cells - LINE_CELLS, gold: true },
    ],
  },
  'shared-factor': {
    name: 'river',
    zones: ({ cells }) => [
      { id: 'shell-zone', label: '拾贝区', stamp: '◇', count: cells - 1 },
      { id: 'factor-zone', label: '整票倍率', stamp: '×', count: 1, gold: true },
    ],
  },
};

function printedLayout(print, card) {
  return print.id === 'red-crackers' ? crackerLayout : printedLayouts[card.mechanic];
}

function printedFace(print, card, layout, onShelf) {
  const fields = layout.zones(card).map(({ id, label, stamp, count, gold, columns }) => {
    const headings = columns?.map(heading => `<span class="scratch-column">${heading}</span>`).join('') ?? '';
    const tiles = Array.from({ length: count }, (_, index) => {
      const rowPrize = columns && index % columns.length === columns.length - 1;
      const foil = `data-foil-stamp="${rowPrize ? '◇' : stamp}"${gold || rowPrize ? ' data-foil="gold"' : ''}`;
      return onShelf ? `<i class="print-window" ${foil}></i>`
        : `<span class="scratch-cell" ${foil}>${coveredCell}</span>`;
    }).join('');
    return `<span class="scratch-area"${onShelf ? '' : ` role="group" aria-labelledby="${id}"`}>
      <span class="scratch-zone"${onShelf ? '' : ` id="${id}"`}>${label}</span>${headings}${tiles}
    </span>`;
  }).join('');
  return `<span class="printed-sheet">
    <span class="printed-banner">
      <span class="printed-name">${print.name}</span>
      <span class="printed-price">${card.price}<small>分</small></span>
    </span>
    ${layout.mark ? `<span class="printed-mark">${layout.mark} <strong>—</strong></span>` : ''}
    <span class="printed-board ${layout.name}-board${onShelf ? '' : ' preview-board'}">${fields}
      ${onShelf ? '' : '<span class="scratch-coin" aria-hidden="true" hidden></span>'}
    </span>
    <span class="printed-rule">${card.rule}</span>
  </span>`;
}

function shelfPrint(print) {
  const { id, kind, name } = print;
  const card = cardForPrint(print);
  const { theme, price, rule } = card;
  const layout = printedLayout(print, card);
  return `
    <button class="counter-ticket theme-${theme}" data-ticket="${kind}" data-print="${id}" type="button"
      style="${printStyle(print)}" aria-label="${name} ${price} 分" aria-describedby="tip-${id}">
      <span class="ticket-print printed-cover ${layout.name}-cover" data-price-tier="${price}" aria-hidden="true">${printedFace(print, card, layout, true)}</span>
      <span class="sr-only" id="tip-${id}">${rule}</span>
    </button>`;
}

function shelfGroup(price) {
  const prints = shelfPrints.filter(print => cardForPrint(print).price === price);
  return `
    <div class="ticket-group" id="rack-${price}" role="group" aria-label="${price} 分的票"
      style="--group-size: ${prints.length}; --paper-ratio: ${shelfRatios[price]}">
      ${prints.map(shelfPrint).join('')}
      <span class="rack-price" aria-hidden="true">${price} 分</span>
    </div>`;
}

const birdCell = `<span class="scratch-cell">${coveredCell}</span>`;
const birdPrint = (name, { cells, price, summary }, symbols) => `
  <span class="bird-art">
    <span class="bird-name">${name}</span>
    <span class="bird-price">${price}<small> 分</small></span>
  </span>
  <span class="bird-board">
    ${`<span class="bird-row">${birdCell.repeat(3)}</span>`.repeat(cells / 3)}
    <span class="scratch-coin" aria-hidden="true" hidden></span>
  </span>
  <span class="bird-legend">
    <span>${summary}</span>
    <span class="bird-prizes" aria-label="${symbols.map(({ name, value }) => `${name} ${value} 分`).join('，')}">
      ${symbols.map(({ glyph, value }) => `<span aria-hidden="true">${glyph} <b>${value}</b></span>`).join('')}
    </span>
  </span>`;

function oddsMarkup(print) {
  const { breakEven, profit, maxPrize, topCopies } = ticketOdds(print.kind, print.id);
  const { copies } = cardForPrint(print);
  const values = [
    ['回本率', percent.format(breakEven)],
    ['净赚率', percent.format(profit)],
    ['最高奖', `${compact.format(maxPrize)}分`, `${format.format(maxPrize)} 分`],
    ['头奖比例', `${topCopies}/${compact.format(copies)}`, `${format.format(copies)} 张中有 ${topCopies} 张头奖`],
  ];
  return values.map(([label, value, exact]) =>
    `<div><dt>${label}</dt><dd${exact ? ` title="${exact}" aria-label="${exact}"` : ''}>${value}</dd></div>`).join('');
}

function prizeBands(card) {
  const labels = card.mechanic === 'match' ? card.symbols.map(symbol => symbol.name) : card.prizeLabels;
  if (!labels) return '';
  return labels.map((label, index) => `${label} ${format.format(card.prizes[index + 1][0])} 分`).join(' · ');
}

const shelfPrices = [...new Set(shelfPrints.map(print => cardForPrint(print).price))]
  .sort((left, right) => left - right);
const ticketList = byId('ticket-list');
const denominationNav = byId('denomination-nav');
ticketList.style.setProperty('--ticket-count', shelfPrints.length);
ticketList.innerHTML = shelfPrices.map(shelfGroup).join('');
denominationNav.innerHTML = shelfPrices.map(price => `
  <button type="button" data-price="${price}" aria-controls="rack-${price}" aria-label="查看 ${price} 分的票">${price} 分</button>`).join('');

const prizeGroups = new Map();
for (const print of shelfPrints) {
  const { group } = cardForPrint(print);
  if (!prizeGroups.has(group)) prizeGroups.set(group, []);
  prizeGroups.get(group).push(print);
}
byId('ticket-rules').innerHTML = [...prizeGroups.values()].map(prints => {
  const first = prints[0];
  const card = cardForPrint(first);
  const { source, price, copies, prizes } = card;
  const { returnRate } = ticketOdds(first.kind, first.id);
  const rows = prizes.slice().reverse().map(([points, count]) =>
    `<tr><td>${points ? `${format.format(points)} 分` : '未中奖'}</td><td>${format.format(count)}</td></tr>`).join('');
  const rules = prints.map(print => `<p><b>${print.name}</b> ${cardForPrint(print).rule}</p>`).join('');
  return `<section><h3>${price} 分 <span>${source.name}奖组</span></h3>
    ${rules}
    <dl class="ticket-odds">${oddsMarkup(first)}</dl>
    <details class="prize-table">
      <summary>奖级与张数</summary>
      <p>整组 ${format.format(copies)} 张 · 理论返奖率 ${percent.format(returnRate)}</p>
      <table>
        <thead><tr><th scope="col">单张总奖金</th><th scope="col">张数</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p>样本为 <a href="${source.url}" target="_blank" rel="noopener">江苏体彩「${source.name}」${source.price} 元票</a>。</p>
    </details>
  </section>`;
}).join('');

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

function netText(net) {
  return net === 0 ? '刚好回本' : `${net > 0 ? '净赚' : '净亏'} ${format.format(Math.abs(net))} 分`;
}

function renderWalletHistory() {
  const settled = settledTickets(state);
  const records = state.pending ? [...settled, state.pending] : settled;
  const wins = settled.filter(ticket => ticket.payout > 0).length;
  const note = records.length ? `已记录 ${records.length} 张 · 中奖 ${wins} 张` : '还没有购票记录。';
  setText('wallet-records', note);
  walletHistory.innerHTML = records.slice().reverse().map(ticket => {
    const card = rulesForTicket(ticket);
    const print = printFor(ticket.kind, ticket.print);
    const name = ticket.print ? (card.mechanic === 'numbers' && print.legacyName) || print.name : card.name;
    let result = '待兑奖';
    if (ticket.payout !== undefined) {
      const award = ticket.payout ? `兑 ${format.format(ticket.payout)} 分` : '未中奖';
      result = `${award} · ${netText(ticket.payout - card.price)}`;
    }
    return `<li><strong>第 ${format.format(ticket.number)} 张 · ${name}</strong>
      <span>买 ${format.format(card.price)} 分 · ${result}</span></li>`;
  }).join('');
  walletHistory.hidden = !records.length;
}

function renderCounter() {
  const phase = gameStatus(state);
  const { startBalance, goal } = roundLimits(state);
  setText('balance', format.format(state.balance));
  setText('turns', format.format(state.turns));
  setText('start-balance', format.format(startBalance));
  setText('rules-goal', compact.format(goal));
  setText('goal-target', compact.format(goal));
  setText('goal-percent', progressPercent.format(Math.min(state.balance / goal, 1)));
  setText('goal-label', `${format.format(state.balance)} / ${format.format(goal)}`);
  byId('goal-progress').max = goal;
  byId('goal-progress').value = state.balance;
  setText('spent', format.format(state.spent));
  setText('earned', format.format(state.earned));
  if (walletBook.open) renderWalletHistory();
  if (!workbench.open) {
    const { clerk, mood } = counterMessages[phase];
    setClerk(mood, clerk);
  }
  resumeButton.hidden = phase !== 'pending';
  newGameButton.hidden = phase !== 'won' && phase !== 'ended';

  for (const button of buyButtons) {
    const print = printFor(button.dataset.ticket, button.dataset.print);
    const { price } = cardForPrint(print);
    const unaffordable = state.balance < price;
    button.disabled = phase !== 'open' || unaffordable;
    button.setAttribute('aria-label', `拿起${print.name}，${price} 积分${unaffordable ? '，积分不足' : ''}`);
  }
}

function cellFace(card, value, index, print) {
  const { mechanic, symbols } = card;
  const amount = (points, label) => `
    <strong class="cell-amount">${format.format(points)} 分</strong>${label ? `<span>${label}</span>` : ''}`;
  if (mechanic === 'numbers') {
    return `<strong class="cell-number">${ticketNumber(value.number)}</strong><span>${format.format(value.prize)} 分</span>`;
  }
  if ((mechanic === 'multiplier' || mechanic === 'shared-factor') && index === card.cells - 1) {
    return `<strong class="cell-number">×${value}</strong>${mechanic === 'multiplier' ? '<span>整票倍率</span>' : ''}`;
  }
  if (mechanic === 'cash' || mechanic === 'shared-factor' || (mechanic === 'festival' && index >= LINE_CELLS)) {
    return value ? amount(value, '奖金') : '<span>空签</span>';
  }
  if (mechanic === 'pairs' && index % 3 === 2) return amount(value, print ? '' : '本排奖金');
  if (mechanic === 'pairs' && card.consecutive) return `<strong class="cell-number">${value + 1}</strong>`;
  if (mechanic === 'treasure-prizes') {
    const { prize, factor } = value;
    if (print) {
      if (!prize) return `<span>${print === 'red-crackers' ? '空签' : '空潮池'}</span>`;
      const equation = factor > 1 ? `<span class="cell-equation">${format.format(prize)} 分 × ${factor}</span>` : '';
      return `${equation}<strong class="cell-amount">${equation ? '= ' : ''}${format.format(treasureCellPrize(value))} 分</strong>`;
    }
    return prize ? amount(prize, factor > 1 ? `宝物 ×${factor}` : '宝物') : '<span>空潮池</span>';
  }
  const { name, glyph, value: points } = symbols[value];
  const label = mechanic === 'multiplier' && points ? `${name} · ${points} 分` : name;
  return `<strong class="cell-symbol" aria-hidden="true">${glyph}</strong><span>${label}</span>`;
}

function updateScratchControls() {
  const remaining = state.pending.marks.filter(mark => mark !== null).length;
  const payout = remaining ? 0 : payoutFor(state.pending);
  if (payout) highlightWin(state.pending);
  setText('scratch-status', remaining ? `还剩 ${remaining} 格` : payout ? `可兑 ${format.format(payout)} 分` : '这张未中奖');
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
  const { theme } = ticketForPrint(button.dataset.ticket, button.dataset.print);
  copy.classList.add('traveling-ticket', `theme-${theme}`);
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
  setText('counter-result', '');
  if (!workbench.open) workbench.showModal();
  focus.focus({ preventScroll: true });
}

function setWorkbenchActions(view) {
  workbench.dataset.view = view;
  byId('purchase-actions').hidden = view !== 'preview';
  byId('scratch-actions').hidden = view !== 'scratch';
  previewOdds.hidden = view !== 'preview';
  setText('back-to-counter', view === 'preview' ? '放回票架' : '回柜台');
}

function openPreview(print, button) {
  const { price } = cardForPrint(print);
  if (gameStatus(state) !== 'open' || state.balance < price) return;
  primeSound();
  const pickup = captureShelfPaper(button, true);
  holdShelfSlot(button);
  setClerk('look', '先看看票上的玩法。');
  activeTicket = { gameId: state.id, kind: print.kind, number: null, print: print.id };
  renderPaper(print);
  previewOdds.innerHTML = oddsMarkup(print);
  setText('bench-title', `查看${print.name}`);
  setText('confirm-purchase', `买这张 · ${price} 分`);
  setWorkbenchActions('preview');
  showWorkbench(confirmButton);
  if (pickup) void flyShelfPaper(pickup, ticketContent.firstElementChild);
  playSound('paper');
}

function prepareFoilBoard(board, ticket, card, print) {
  board.classList.remove('preview-board');
  board.classList.add('scratch-board');
  board.setAttribute('role', 'group');
  board.setAttribute('aria-label', '刮奖区，拖动或使用刮开一格按钮');
  board.querySelectorAll('.scratch-cell').forEach((cell, index) => {
    cell.querySelector('.cell-face').innerHTML = cellFace(card, ticket.cells[index], index, print);
    cell.querySelector('canvas').hidden = false;
  });
  board.querySelector('.scratch-coin').hidden = false;
}

function renderPaper(print, ticket = null) {
  const { kind } = print;
  const card = ticket ? rulesForTicket(ticket) : cardForPrint(print);
  const { mechanic, theme } = card;
  const name = (mechanic === 'numbers' && print.legacyName) || print.name;
  const layout = !ticket || (ticket.rulesVersion === RULES_VERSION && !print.archived)
    ? printedLayout(print, card) : null;
  if (layout) {
    let paper = ticket && ticketContent.querySelector(`.printed-paper[data-print="${print.id}"]`);
    if (!paper) {
      ticketContent.innerHTML = `<div class="scratch-paper printed-paper ${layout.name}-paper theme-${theme}"
        data-mechanic="${mechanic}" data-print="${print.id}" style="${printStyle(print)}">
        ${printedFace(print, card, layout, false)}
      </div>`;
      paper = ticketContent.firstElementChild;
    }
    if (ticket) {
      paper.getAnimations().forEach(animation => animation.cancel());
      const mark = paper.querySelector('.printed-mark strong');
      if (mark) mark.textContent = mechanic === 'numbers' ? ticketNumber(ticket.target) : `${format.format(ticket.bonus)} 分`;
      prepareFoilBoard(paper.querySelector('.printed-board'), ticket, card, print.id);
    }
    return name;
  }
  if (mechanic === 'match' || mechanic === 'birds') {
    const symbols = mechanic === 'match'
      ? card.symbols.map((symbol, index) => ({ ...symbol, value: card.prizes[index + 1][0] })) : card.symbols;
    ticketContent.innerHTML = `<div class="scratch-paper bird-paper theme-${theme}" data-kind="${kind}" style="${printStyle(print)}">${birdPrint(name, card, symbols)}</div>`;
    if (ticket) prepareFoilBoard(ticketContent.querySelector('.bird-board'), ticket, card);
    return name;
  }

  const target = ticket && mechanic === 'numbers'
    ? `<div class="lucky-number">幸运号 <strong>${ticketNumber(ticket.target)}</strong></div>` : '';
  const bonus = ticket && mechanic === 'bonus-lines'
    ? `<div class="lucky-number line-award">连线奖 <strong>${format.format(ticket.bonus)}</strong> 分</div>` : '';
  const cells = Array.from({ length: card.cells }, (_, index) => {
    let label = '';
    if ((mechanic === 'multiplier' || mechanic === 'shared-factor') && index === card.cells - 1) label = '倍率';
    if (mechanic === 'pairs' && index % 3 === 2) label = '本排奖';
    return `<div class="scratch-cell">
      ${ticket ? `<div class="cell-face" aria-hidden="true">${cellFace(card, ticket.cells[index], index)}</div>
        <canvas aria-hidden="true"></canvas>` : ''}
      ${label ? `<span class="cell-label" aria-hidden="true">${label}</span>` : ''}
    </div>`;
  }).join('');
  const bands = prizeBands(card);
  ticketContent.innerHTML = `
    <div class="scratch-paper theme-${theme}" data-mechanic="${mechanic}" style="${printStyle(print)}">
      <div class="paper-heading">
        <span class="paper-name">${name}</span>
        ${target || bonus || `<span class="paper-price">${card.price} 分</span>`}
      </div>
      <p class="paper-rule">${card.rule}${bands ? `<span class="prize-bands">${bands}</span>` : ''}</p>
      <div class="${ticket ? 'scratch-board' : 'preview-board'}" role="group" aria-label="刮奖区">
        ${cells}
        ${ticket ? '<div class="scratch-coin" aria-hidden="true"></div>' : ''}
      </div>
    </div>`;
  return name;
}

function highlightWin(ticket) {
  const { cells, target } = ticket;
  const card = rulesForTicket(ticket);
  const { mechanic, symbols } = card;
  if (mechanic === 'match' || mechanic === 'birds') {
    ticketContent.querySelectorAll('.bird-row').forEach((row, index) => {
      const hasPrize = mechanic === 'match' || birdRowPrize(cells.slice(index * 3, index * 3 + 3)) > 0;
      row.classList.toggle('is-match', hasPrize);
    });
    return;
  }

  const lines = ['lines', 'bonus-lines', 'festival'].includes(mechanic) ? new Set(lanternLines(cells).flat()) : null;
  ticketContent.querySelectorAll('.scratch-cell').forEach((cell, index) => {
    const value = cells[index];
    const rowStart = index - index % 3;
    const hasPrize = lines?.has(index)
      || (mechanic === 'cash' && value > 0)
      || (mechanic === 'festival' && index >= LINE_CELLS && value > 0)
      || (mechanic === 'shared-factor' && value > 0)
      || (mechanic === 'pairs' && matchingPair(card, cells[rowStart], cells[rowStart + 1]))
      || (mechanic === 'numbers' && value.number === target)
      || (mechanic === 'treasure-prizes' && value.prize > 0)
      || (mechanic === 'stars' && value === 1)
      || (mechanic === 'tide' && symbols[value].value > 0)
      || (mechanic === 'multiplier' && (index === cells.length - 1 || symbols[value].value > 0));
    cell.classList.toggle('is-match', hasPrize);
  });
}

function openTicket(inPlace = false) {
  const ticket = state.pending;
  if (!ticket) return;
  const previousRect = workbench.open && !reducedMotion.matches
    ? ticketContent.firstElementChild?.getBoundingClientRect() : null;
  const print = printFor(ticket.kind, ticket.print);
  const reference = { ...ticket, gameId: state.id, print: print.id };
  activeTicket = reference;
  setClerk('look', '这张归你了。慢慢刮。');
  clearFlight();
  holdShelfSlot(buyButtons.find(button => button.dataset.print === print.id));
  const name = renderPaper(print, ticket);
  setText('bench-title', `第 ${ticket.number} 张 · ${name}`);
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

function settleAtCounter(last) {
  const { price, mechanic } = rulesForTicket(last);
  const net = netText(last.payout - price);
  const phase = gameStatus(state);
  const breakdown = mechanic === 'shared-factor' ? sharedFactorBreakdown(activeTicket.cells) : null;
  returnToCounter();
  if (breakdown) {
    counterResult.innerHTML = `<span class="receipt-math">
      <span class="receipt-step">奖金小计 <strong>${format.format(breakdown.subtotal)} 分</strong></span>
      <span class="receipt-sign" aria-hidden="true">×</span>
      <span class="receipt-step">整票倍率 <strong>${breakdown.factor}</strong></span>
      <span class="receipt-sign" aria-hidden="true">=</span>
      <span class="receipt-step">到账 <strong>${format.format(last.payout)} 分</strong></span>
    </span>
    <span class="receipt-net">${net}</span>`;
  } else {
    const award = last.payout ? `+${format.format(last.payout)} 分入账` : '未中奖';
    setText('counter-result', `${award} · ${net}`);
  }
  counterResult.classList.toggle('is-win', last.payout > 0);
  if (!reducedMotion.matches) {
    counterResult.animate([
      { opacity: 0, transform: 'translateY(8px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ], { duration: 230, easing: 'ease-out' });
  }
  if (phase === 'open') setClerk(last.payout ? 'win' : 'miss', last.payout ? '兑好了。' : '这张空了。');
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
  previewOdds.hidden = true;
  ticketContent.replaceChildren();
  renderCounter();
  const nextTicket = previousButton?.disabled ? buyButtons.findLast(button => !button.disabled) : previousButton;
  const nextFocus = !resumeButton.hidden ? resumeButton : !newGameButton.hidden ? newGameButton
    : nextTicket ?? byId('counter-title');
  if (nextFocus === nextTicket) {
    const slot = nextTicket === previousButton ? nextTicket : nextTicket.closest('.ticket-group');
    slot.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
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
  if (next.id !== state.id) setText('counter-result', '');
  state = next;
  renderCounter();
  if (!activeTicket || !workbench.open || workbench.hasAttribute('data-returning')) return;
  if (state.id !== activeTicket.gameId) {
    returnToCounter();
  } else if (activeTicket.number === null) {
    const { price } = cardForPrint(printFor(activeTicket.kind, activeTicket.print));
    if (!confirmButton.disabled && (gameStatus(state) !== 'open' || state.balance < price)) returnToCounter();
  } else if (scratchBoard && state.pending?.number === activeTicket.number) {
    scratchBoard.apply(state.pending.marks);
    updateScratchControls();
  } else if (scratchBoard && state.last?.number === activeTicket.number) {
    settleAtCounter(state.last);
  } else {
    returnToCounter();
  }
}

async function takeTicket(print, preview = null) {
  primeSound();
  const gameId = state.id;
  let bought;
  await changeGame(current => {
    if (current.id !== gameId) return current;
    const next = buyTicket(current, print.kind, Math.random, print.id);
    if (next === current) return current;
    bought = next.pending.number;
    return next;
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
  button.addEventListener('click', () => openPreview(printFor(button.dataset.ticket, button.dataset.print), button));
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
walletBook.addEventListener('toggle', () => {
  if (walletBook.open) renderWalletHistory();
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
  if (state.id !== gameId && state.turns === 0) {
    ticketList.scrollLeft = 0;
    buyButtons[0].focus({ preventScroll: true });
  }
}
newGameButton.addEventListener('click', startNewGame);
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

updateSoundButton();
renderCounter();
