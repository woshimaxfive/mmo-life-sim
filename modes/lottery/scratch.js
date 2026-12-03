import { SCRATCH } from './game.js';

const { width, height, step } = SCRATCH;
const columns = width / step;
const rows = height / step;
const radius = 14;
const strokeSpacing = 5;
// A wide scrape uses several existing dabs, so the same saved points replay either tool.
const brushOffsets = {
  fine: [[0, 0]],
  wide: [[0, 0], [-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, -2], [-2, 2], [2, 2]],
};
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function grain(x, y) {
  return ((x * 53 + y * 19) ^ (x * y * 29)) & 63;
}

function paintFoil(context, stamp = '✦', coating) {
  const foil = context.createLinearGradient(0, 0, width, height);
  const colors = coating === 'gold'
    ? ['#b19b73', '#cab88d', '#e2d2a5', '#ceb992', '#b1a183']
    : ['#aaa89d', '#c4c1b6', '#e2dfd6', '#c0beb3', '#9e9e93'];
  [0, 0.27, 0.49, 0.68, 1].forEach((stop, index) => foil.addColorStop(stop, colors[index]));
  context.fillStyle = foil;
  context.fillRect(0, 0, width, height);

  const pixels = context.getImageData(0, 0, width, height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4;
      const shade = (grain(x, y) - 32) / 3 + Number((x + y) % 7 === 0) * 9;
      pixels.data[offset] += shade;
      pixels.data[offset + 1] += shade;
      pixels.data[offset + 2] += shade;
    }
  }
  context.putImageData(pixels, 0, 0);
  context.fillStyle = '#56575142';
  context.font = '700 20px Georgia, serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(stamp, width / 2, height / 2);
  context.fillStyle = '#000';
  context.globalCompositeOperation = 'destination-out';
}

function erasePoint(tile, point) {
  if (tile.points.has(point)) return false;
  tile.points.add(point);
  const x = (point % columns) * step + step / 2;
  const y = Math.floor(point / columns) * step + step / 2;
  tile.context.beginPath();
  tile.context.ellipse(x, y, radius + (point % 4), radius - (point % 3), (point % 7) * 0.21, 0, Math.PI * 2);
  tile.context.fill();
  return true;
}

function foilMostlyCleared(tile) {
  const { data } = tile.context.getImageData(0, 0, width, height);
  let clear = 0;
  let total = 0;
  for (let y = 3; y < height; y += 6) {
    for (let x = 3; x < width; x += 6) {
      clear += Number(data[(y * width + x) * 4 + 3] < 32);
      total += 1;
    }
  }
  return clear >= total * 0.52;
}

export function attachScratchBoard(board, onChange, onStroke) {
  const tiles = [...board.querySelectorAll('.scratch-cell')].map((element, index) => {
    const canvas = element.querySelector('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (context) paintFoil(context, element.dataset.foilStamp, element.dataset.foil);
    return { index, canvas, context, face: element.querySelector('.cell-face'), points: new Set(), revealed: false };
  });
  let activePointer = null;
  let previous = null;
  let lastDust = -Infinity;
  let brush = 'fine';
  let strokeDirection = 0;
  let toolTilt = -15;

  function setBrush(next) {
    brush = next;
    board.dataset.brush = next;
  }

  function scatter(point, rect, strength) {
    const now = performance.now();
    const wide = brush === 'wide';
    if (reducedMotion.matches || now - lastDust < (wide ? 34 : 49)) return;
    lastDust = now;
    const dust = document.createElement('span');
    dust.className = 'foil-dust';
    dust.dataset.brush = brush;
    dust.setAttribute('aria-hidden', 'true');
    dust.style.left = (point.x - rect.left) + 'px';
    dust.style.top = (point.y - rect.top) + 'px';
    board.append(dust);
    const travel = strokeDirection * ((wide ? 13 : 6) + 12 * strength);
    const drop = (wide ? 14 : 8) + 10 * strength;
    const fall = dust.animate(
      [{ transform: 'translate(-2px, -3px)', opacity: 0.9 },
        { transform: `translate(${travel}px, ${drop}px) scale(.74)`, opacity: 0 }],
      { duration: 235 + strength * 80, easing: 'cubic-bezier(.21,.57,.7,1)' },
    );
    fall.finished.then(() => dust.remove(), () => dust.remove());
  }

  function reveal(tile) {
    tile.revealed = true;
    tile.canvas.hidden = true;
    tile.face.removeAttribute('aria-hidden');
    tile.face.parentElement.classList.add('revealed');
    if (tiles.every(item => item.revealed)) board.classList.add('is-cleared');
  }

  function apply(marks) {
    const completed = [];
    tiles.forEach(tile => {
      if (tile.revealed) return;
      const saved = marks[tile.index];
      if (saved === null) {
        reveal(tile);
        return;
      }
      if (!tile.context) return;
      let changed = false;
      for (const point of saved) {
        if (erasePoint(tile, point)) changed = true;
      }
      // Restored and merged strokes can clear a cell without another local drag.
      if (changed && foilMostlyCleared(tile)) {
        reveal(tile);
        completed.push([tile.index, null]);
      }
    });
    if (completed.length) onChange(completed);
  }

  function revealNext() {
    const tile = tiles.find(item => !item.revealed);
    if (!tile) return;
    reveal(tile);
    onStroke(0.36, brush);
    onChange([[tile.index, null]]);
  }

  function draw(event) {
    const bounds = tiles.flatMap(tile => tile.revealed || !tile.context ? [] : [[tile, tile.canvas.getBoundingClientRect()]]);
    const changes = new Map();
    let touched;
    let strength = 0.14;

    function dab(x, y) {
      for (const [tile, rect] of bounds) {
        if (x < rect.left || x >= rect.right || y < rect.top || y >= rect.bottom) continue;
        const column = Math.floor((x - rect.left) / rect.width * columns);
        const row = Math.floor((y - rect.top) / rect.height * rows);
        const marks = changes.get(tile.index) ?? [];
        const before = marks.length;
        for (const [dx, dy] of brushOffsets[brush]) {
          const px = column + dx;
          const py = row + dy;
          if (px < 0 || px >= columns || py < 0 || py >= rows) continue;
          const point = py * columns + px;
          if (erasePoint(tile, point)) marks.push(point);
        }
        if (marks.length > before) {
          touched = { x, y };
          changes.set(tile.index, marks);
        }
        return;
      }
    }

    const samples = event.getCoalescedEvents?.();
    for (const sample of samples?.length ? samples : [event]) {
      const next = { x: sample.clientX, y: sample.clientY, time: sample.timeStamp };
      const start = previous ?? next;
      const dx = next.x - start.x;
      const dy = next.y - start.y;
      const distance = Math.hypot(dx, dy);
      strength = Math.min(1, Math.max(strength, distance / Math.max(8, next.time - start.time) / 1.4));
      if (Math.abs(dx) >= 1) strokeDirection = Math.sign(dx);
      const count = Math.max(1, Math.ceil(distance / strokeSpacing));
      for (let i = 1; i <= count; i += 1) dab(start.x + dx * i / count, start.y + dy * i / count);
      previous = next;
    }

    const rect = board.getBoundingClientRect();
    const x = previous.x - rect.left;
    const y = previous.y - rect.top;
    const toolOnBoard = bounds.length > 0 && x >= 0 && y >= 0 && x < rect.width && y < rect.height;
    if (toolOnBoard) {
      board.style.setProperty('--tool-x', x + 'px');
      board.style.setProperty('--tool-y', y + 'px');
      if (!reducedMotion.matches) {
        const wide = brush === 'wide';
        const target = -15 + strokeDirection * strength * (wide ? 12 : 25);
        toolTilt += (target - toolTilt) * 0.45;
        board.style.setProperty('--tool-angle', toolTilt + 'deg');
        board.style.setProperty('--tool-press', 0.84 - strength * (wide ? 0.14 : 0.09));
      }
    }
    board.classList.toggle('is-scraping', toolOnBoard);

    if (!changes.size) return;
    onStroke(strength, brush);
    scatter(touched, rect, strength);
    for (const index of changes.keys()) {
      const tile = tiles[index];
      if (foilMostlyCleared(tile)) {
        reveal(tile);
        changes.set(index, null);
      }
    }
    onChange(changes);
  }

  function stopScraping() {
    const pointer = activePointer;
    activePointer = null;
    previous = null;
    strokeDirection = 0;
    toolTilt = -15;
    board.classList.remove('is-scraping');
    if (pointer !== null && board.hasPointerCapture(pointer)) board.releasePointerCapture(pointer);
  }

  // Consume touch gestures on the foil so they cannot spill into the next tap.
  board.addEventListener('touchstart', event => {
    if (!board.classList.contains('is-cleared')) event.preventDefault();
  }, { passive: false });
  board.addEventListener('pointerdown', event => {
    if (event.button !== 0 || activePointer !== null || board.classList.contains('is-cleared')) return;
    activePointer = event.pointerId;
    previous = null;
    board.setPointerCapture(event.pointerId);
    draw(event);
  });
  board.addEventListener('pointermove', event => {
    if (event.pointerId === activePointer) draw(event);
  });
  board.addEventListener('pointerup', event => {
    if (event.pointerId !== activePointer) return;
    draw(event);
    stopScraping();
  });
  function cancelPointer(event) {
    if (event.pointerId === activePointer) stopScraping();
  }
  board.addEventListener('pointercancel', cancelPointer);
  board.addEventListener('lostpointercapture', cancelPointer);

  return { apply, revealNext, setBrush, stopScraping };
}
