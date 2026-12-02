import { SCRATCH } from './game.js';

const { width, height, step } = SCRATCH;
const columns = width / step;
const radius = 14;
const strokeSpacing = 7;

function paintFoil(context) {
  const foil = context.createLinearGradient(0, 0, width, height);
  foil.addColorStop(0, '#b6bfaf');
  foil.addColorStop(0.38, '#e0e3d7');
  foil.addColorStop(0.59, '#bcc6b9');
  foil.addColorStop(1, '#8c9e94');
  context.fillStyle = foil;
  context.fillRect(0, 0, width, height);

  context.strokeStyle = 'rgba(247, 248, 230, .31)';
  context.lineWidth = 1;
  context.beginPath();
  for (let stripe = -height; stripe < width; stripe += 7) {
    context.moveTo(stripe, height);
    context.lineTo(stripe + height, 0);
  }
  context.stroke();
  context.fillStyle = '#40564d';
  context.font = '600 14px "Microsoft YaHei", sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('刮开', width / 2, height / 2);
  context.globalCompositeOperation = 'destination-out';
}

function erasePoint(tile, point) {
  if (tile.points.has(point)) return false;
  tile.points.add(point);
  const x = (point % columns) * step + step / 2;
  const y = Math.floor(point / columns) * step + step / 2;
  tile.context.beginPath();
  tile.context.arc(x, y, radius, 0, Math.PI * 2);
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

export function attachScratchBoard(board, onChange) {
  const tiles = [...board.querySelectorAll('.scratch-cell')].map((element, index) => {
    const canvas = element.querySelector('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (context) paintFoil(context);
    return { index, canvas, context, face: element.querySelector('.cell-face'), points: new Set(), revealed: false };
  });
  let activePointer = null;
  let previous = null;

  function reveal(tile) {
    tile.revealed = true;
    tile.canvas.hidden = true;
    tile.face.removeAttribute('aria-hidden');
    tile.face.parentElement.classList.add('revealed');
  }

  function apply(marks) {
    tiles.forEach((tile, index) => {
      if (tile.revealed) return;
      const saved = marks[index];
      if (saved === null) reveal(tile);
      else if (tile.context) saved.forEach(point => erasePoint(tile, point));
    });
  }

  function revealNext() {
    const tile = tiles.find(item => !item.revealed);
    if (!tile) return;
    reveal(tile);
    onChange([[tile.index, null]]);
  }

  function draw(event) {
    const bounds = tiles.flatMap(tile => tile.revealed || !tile.context ? [] : [[tile, tile.canvas.getBoundingClientRect()]]);
    const changes = new Map();

    function dab(x, y) {
      for (const [tile, rect] of bounds) {
        if (x < rect.left || x >= rect.right || y < rect.top || y >= rect.bottom) continue;
        const column = Math.floor((x - rect.left) / rect.width * columns);
        const row = Math.floor((y - rect.top) / rect.height * (height / step));
        const point = row * columns + column;
        if (!erasePoint(tile, point)) return;
        if (!changes.has(tile.index)) changes.set(tile.index, []);
        changes.get(tile.index).push(point);
        return;
      }
    }

    const samples = event.getCoalescedEvents?.();
    for (const sample of samples?.length ? samples : [event]) {
      const next = { x: sample.clientX, y: sample.clientY };
      const start = previous ?? next;
      const dx = next.x - start.x;
      const dy = next.y - start.y;
      const count = Math.max(1, Math.ceil(Math.hypot(dx, dy) / strokeSpacing));
      for (let i = 1; i <= count; i += 1) dab(start.x + dx * i / count, start.y + dy * i / count);
      previous = next;
    }

    if (!changes.size) return;
    for (const index of changes.keys()) {
      const tile = tiles[index];
      if (foilMostlyCleared(tile)) {
        reveal(tile);
        changes.set(index, null);
      }
    }
    onChange(changes);
  }

  board.addEventListener('pointerdown', event => {
    if (event.button !== 0 || activePointer !== null) return;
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
    activePointer = null;
  });
  board.addEventListener('lostpointercapture', () => { activePointer = null; });

  return { apply, revealNext };
}
