(() => {
  'use strict';

  const WIDTH = 10;
  const HEIGHT = 20;
  const SHAPES = {
    I: [[1, 1, 1, 1]],
    O: [[1, 1], [1, 1]],
    T: [[0, 1, 0], [1, 1, 1]],
    S: [[0, 1, 1], [1, 1, 0]],
    Z: [[1, 1, 0], [0, 1, 1]],
    J: [[1, 0, 0], [1, 1, 1]],
    L: [[0, 0, 1], [1, 1, 1]],
  };
  const boardEl = document.querySelector('#game-board');
  const nextEl = document.querySelector('#next-piece');
  const overlay = document.querySelector('#game-overlay');
  const cells = [];
  let board;
  let current;
  let nextType;
  let score = 0;
  let lines = 0;
  let best = Number(localStorage.getItem('tetris-best') || 0);
  let state = 'ready';
  let lastTime = 0;
  let fallTime = 0;

  for (let i = 0; i < WIDTH * HEIGHT; i += 1) {
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.setAttribute('role', 'gridcell');
    boardEl.append(cell);
    cells.push(cell);
  }
  const previewCells = [];
  for (let i = 0; i < 16; i += 1) {
    const cell = document.createElement('div');
    cell.className = 'next-cell';
    nextEl.append(cell);
    previewCells.push(cell);
  }

  const level = () => Math.floor(lines / 10) + 1;
  const cloneShape = (shape) => shape.map((row) => [...row]);
  const randomType = () => Object.keys(SHAPES)[Math.floor(Math.random() * 7)];
  const makePiece = (type) => {
    const shape = cloneShape(SHAPES[type]);
    return { type, shape, x: Math.floor((WIDTH - shape[0].length) / 2), y: 0 };
  };

  function updateStats() {
    document.querySelector('#score').textContent = String(score).padStart(6, '0');
    document.querySelector('#best-score').textContent = String(best).padStart(6, '0');
    document.querySelector('#level').textContent = String(level()).padStart(2, '0');
    document.querySelector('#level-progress').style.width = `${(lines % 10) * 10}%`;
    document.querySelector('#lines-left').textContent = `${10 - (lines % 10)}줄`;
  }

  function drawPreview() {
    previewCells.forEach((cell) => { cell.className = 'next-cell'; });
    if (!nextType) return;
    const shape = SHAPES[nextType];
    const xOffset = Math.floor((4 - shape[0].length) / 2);
    const yOffset = Math.floor((4 - shape.length) / 2);
    shape.forEach((row, y) => row.forEach((value, x) => {
      if (value) previewCells[(y + yOffset) * 4 + x + xOffset].className = `next-cell filled block-${nextType}`;
    }));
  }

  function collides(piece, dx = 0, dy = 0, shape = piece.shape) {
    return shape.some((row, y) => row.some((value, x) => {
      if (!value) return false;
      const nx = piece.x + x + dx;
      const ny = piece.y + y + dy;
      return nx < 0 || nx >= WIDTH || ny >= HEIGHT || (ny >= 0 && board[ny][nx]);
    }));
  }

  function draw() {
    const view = board.map((row) => row.slice());
    if (current && state !== 'over') {
      let ghostY = current.y;
      while (!collides({ ...current, y: ghostY }, 0, 1)) ghostY += 1;
      current.shape.forEach((row, y) => row.forEach((value, x) => {
        const gx = current.x + x;
        const gy = ghostY + y;
        if (value && gy >= 0 && gy < HEIGHT && !view[gy][gx]) view[gy][gx] = `ghost:${current.type}`;
      }));
      current.shape.forEach((row, y) => row.forEach((value, x) => {
        const px = current.x + x;
        const py = current.y + y;
        if (value && py >= 0 && py < HEIGHT) view[py][px] = current.type;
      }));
    }
    view.forEach((row, y) => row.forEach((value, x) => {
      const cell = cells[y * WIDTH + x];
      cell.className = 'cell';
      if (value) cell.className += value.startsWith('ghost:') ? ` ghost block-${value.slice(6)}` : ` filled block-${value}`;
    }));
  }

  function setOverlay(kicker, title, copy, symbol = '▶') {
    document.querySelector('#overlay-kicker').textContent = kicker;
    document.querySelector('#overlay-title').textContent = title;
    document.querySelector('#overlay-copy').textContent = copy;
    document.querySelector('#overlay-symbol').textContent = symbol;
    overlay.classList.remove('hidden');
  }

  function hideOverlay() { overlay.classList.add('hidden'); }

  function spawn() {
    const type = nextType || randomType();
    nextType = randomType();
    current = makePiece(type);
    drawPreview();
    if (collides(current)) {
      state = 'over';
      document.querySelector('#start-label').textContent = '게임 시작';
      setOverlay('GAME OVER', '게임 오버', `최종 점수 ${String(score).padStart(6, '0')}점 · 다시 도전해 보세요.`, '×');
    }
  }

  function lockPiece() {
    current.shape.forEach((row, y) => row.forEach((value, x) => {
      const py = current.y + y;
      if (value && py >= 0) board[py][current.x + x] = current.type;
    }));
    let cleared = 0;
    board = board.filter((row) => {
      if (row.every(Boolean)) { cleared += 1; return false; }
      return true;
    });
    while (board.length < HEIGHT) board.unshift(Array(WIDTH).fill(0));
    if (cleared) {
      lines += cleared;
      score += [0, 100, 300, 500, 800][cleared] * level();
      if (score > best) {
        best = score;
        localStorage.setItem('tetris-best', String(best));
      }
      updateStats();
    }
    spawn();
    draw();
  }

  function stepDown() {
    if (!collides(current, 0, 1)) current.y += 1;
    else lockPiece();
    draw();
  }

  function rotate(direction = 1) {
    const rotated = current.shape[0].map((_, index) => current.shape.map((row) => row[index]));
    const result = direction > 0 ? rotated.map((row) => row.reverse()) : rotated.reverse();
    for (const offset of [0, -1, 1, -2, 2]) {
      if (!collides(current, offset, 0, result)) {
        current.x += offset;
        current.shape = result;
        draw();
        return;
      }
    }
  }

  function startGame() {
    if (state === 'paused') {
      state = 'playing';
      hideOverlay();
      document.querySelector('#start-label').textContent = '일시정지';
      return;
    }
    board = Array.from({ length: HEIGHT }, () => Array(WIDTH).fill(0));
    score = 0;
    lines = 0;
    current = null;
    nextType = randomType();
    state = 'playing';
    fallTime = 0;
    document.querySelector('#start-label').textContent = '일시정지';
    updateStats();
    spawn();
    hideOverlay();
    draw();
  }

  function togglePause() {
    if (state === 'playing') {
      state = 'paused';
      document.querySelector('#start-label').textContent = '계속하기';
      setOverlay('PAUSED', '잠깐 쉬어가요', '준비되면 계속해서 블록을 쌓아 보세요.', 'Ⅱ');
    } else if (state === 'paused') startGame();
    draw();
  }

  function hardDrop() {
    let distance = 0;
    while (!collides(current, 0, 1)) { current.y += 1; distance += 1; }
    score += distance * 2;
    if (score > best) { best = score; localStorage.setItem('tetris-best', String(best)); }
    updateStats();
    lockPiece();
  }

  document.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowleft', 'arrowright', 'arrowdown', 'arrowup', ' '].includes(key)) event.preventDefault();
    if (key === 'p' || key === 'escape') { togglePause(); return; }
    if (state !== 'playing') {
      if (key === 'enter' && state !== 'paused') startGame();
      return;
    }
    if (key === 'arrowleft' && !collides(current, -1, 0)) current.x -= 1;
    else if (key === 'arrowright' && !collides(current, 1, 0)) current.x += 1;
    else if (key === 'arrowdown') { stepDown(); score += 1; updateStats(); }
    else if (key === 'arrowup' || key === 'x') rotate(1);
    else if (key === 'z') rotate(-1);
    else if (key === ' ') hardDrop();
    draw();
  });

  document.querySelector('#start-button').addEventListener('click', () => {
    if (state === 'playing') togglePause();
    else startGame();
  });
  document.querySelector('#restart-button').addEventListener('click', startGame);
  document.querySelector('#overlay-start').addEventListener('click', startGame);

  function frame(time) {
    const delta = Math.min(time - (lastTime || time), 100);
    lastTime = time;
    if (state === 'playing') {
      fallTime += delta;
      const interval = Math.max(90, 800 * Math.pow(0.82, level() - 1));
      if (fallTime >= interval) { fallTime = 0; stepDown(); }
    }
    requestAnimationFrame(frame);
  }

  board = Array.from({ length: HEIGHT }, () => Array(WIDTH).fill(0));
  updateStats();
  draw();
  requestAnimationFrame(frame);
})();
