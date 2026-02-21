(function () {
  'use strict';

  // Constants
  const COLS = 10;
  const ROWS = 20;
  const CELL_SIZE = 30;
  const DROP_INTERVAL_MS = 800;
  const POINTS_PER_LINE = 100;

  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const gameOverEl = document.getElementById('game-over');

  // Piece shapes (4x4, 1 = block). Standard tetromino definitions.
  const SHAPES = [
    [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]], // I
    [[1, 1], [1, 1]],                                           // O
    [[0, 1, 0], [1, 1, 1], [0, 0, 0]],                         // T
    [[0, 1, 1], [1, 1, 0], [0, 0, 0]],                         // S
    [[1, 1, 0], [0, 1, 1], [0, 0, 0]],                         // Z
    [[1, 0, 0], [1, 1, 1], [0, 0, 0]],                         // J
    [[0, 0, 1], [1, 1, 1], [0, 0, 0]]                          // L
  ];

  const COLORS = [
    '#00f0f0', // I - cyan
    '#f0f000', // O - yellow
    '#a000f0', // T - purple
    '#00f000', // S - green
    '#f00000', // Z - red
    '#0000f0', // J - blue
    '#f0a000'  // L - orange
  ];

  // State
  let board = [];
  let currentPiece = null;
  let score = 0;
  let gameOver = false;
  let lastDrop = 0;
  let dropTimerId = null;

  function createBoard() {
    return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
  }

  function rotateShape(shape) {
    const rows = shape.length;
    const cols = shape[0].length;
    const rotated = Array.from({ length: cols }, () => Array(rows).fill(0));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        rotated[c][rows - 1 - r] = shape[r][c];
      }
    }
    return rotated;
  }

  function randomPiece() {
    const i = Math.floor(Math.random() * SHAPES.length);
    return {
      shape: SHAPES[i].map(row => [...row]),
      color: COLORS[i],
      row: 0,
      col: Math.floor((COLS - SHAPES[i][0].length) / 2)
    };
  }

  function spawnPiece() {
    currentPiece = randomPiece();
    if (collides(currentPiece)) {
      gameOver = true;
      gameOverEl.classList.remove('hidden');
      stopGameLoop();
    }
  }

  function collides(piece) {
    const { shape, row, col } = piece;
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (!shape[r][c]) continue;
        const nr = row + r;
        const nc = col + c;
        if (nc < 0 || nc >= COLS || nr >= ROWS) return true;
        if (nr >= 0 && board[nr][nc]) return true;
      }
    }
    return false;
  }

  function mergePiece() {
    const { shape, row, col, color } = currentPiece;
    const colorIndex = COLORS.indexOf(color) + 1;
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (shape[r][c]) {
          const nr = row + r;
          const nc = col + c;
          if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
            board[nr][nc] = colorIndex;
          }
        }
      }
    }
  }

  function clearLines() {
    let linesCleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (board[r].every(cell => cell !== 0)) {
        board.splice(r, 1);
        board.unshift(Array(COLS).fill(0));
        linesCleared++;
        r++;
      }
    }
    if (linesCleared > 0) {
      score += linesCleared * POINTS_PER_LINE;
      scoreEl.textContent = 'Score: ' + score;
    }
  }

  function lockPiece() {
    mergePiece();
    clearLines();
    spawnPiece();
  }

  function moveDown() {
    if (gameOver || !currentPiece) return;
    currentPiece.row++;
    if (collides(currentPiece)) {
      currentPiece.row--;
      lockPiece();
    }
  }

  function moveLeft() {
    if (gameOver || !currentPiece) return;
    currentPiece.col--;
    if (collides(currentPiece)) currentPiece.col++;
  }

  function moveRight() {
    if (gameOver || !currentPiece) return;
    currentPiece.col++;
    if (collides(currentPiece)) currentPiece.col--;
  }

  function rotate() {
    if (gameOver || !currentPiece) return;
    const rotated = rotateShape(currentPiece.shape);
    const prev = currentPiece.shape;
    currentPiece.shape = rotated;
    if (collides(currentPiece)) currentPiece.shape = prev;
  }

  function drawCell(col, row, colorIndex, isPiece) {
    const x = col * CELL_SIZE;
    const y = row * CELL_SIZE;
    const color = isPiece ? colorIndex : COLORS[colorIndex - 1];
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, y + 1, CELL_SIZE - 2, CELL_SIZE - 2);
    ctx.strokeStyle = isPiece ? '#fff' : '#333';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, CELL_SIZE, CELL_SIZE);
  }

  function draw() {
    ctx.fillStyle = '#0f0f1a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (board[r][c]) {
          drawCell(c, r, board[r][c], false);
        }
      }
    }

    if (currentPiece) {
      const { shape, row, col, color } = currentPiece;
      const colorIndex = COLORS.indexOf(color) + 1;
      for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
          if (shape[r][c]) {
            const nr = row + r;
            const nc = col + c;
            if (nr >= 0) drawCell(nc, nr, color, true);
          }
        }
      }
    }
  }

  function gameTick(timestamp) {
    if (gameOver) return;
    if (timestamp - lastDrop >= DROP_INTERVAL_MS) {
      lastDrop = timestamp;
      moveDown();
    }
    draw();
    dropTimerId = requestAnimationFrame(gameTick);
  }

  function startGameLoop() {
    lastDrop = performance.now();
    dropTimerId = requestAnimationFrame(gameTick);
  }

  function stopGameLoop() {
    if (dropTimerId !== null) {
      cancelAnimationFrame(dropTimerId);
      dropTimerId = null;
    }
  }

  function init() {
    board = createBoard();
    score = 0;
    gameOver = false;
    scoreEl.textContent = 'Score: 0';
    gameOverEl.classList.add('hidden');
    spawnPiece();
    startGameLoop();
  }

  document.addEventListener('keydown', function (e) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault();
    }
    if (gameOver) return;
    switch (e.key) {
      case 'ArrowLeft':
        moveLeft();
        break;
      case 'ArrowRight':
        moveRight();
        break;
      case 'ArrowDown':
        moveDown();
        break;
      case 'ArrowUp':
        rotate();
        break;
    }
  });

  init();
})();
