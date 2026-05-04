const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const COLORS = {
  I: "#44d9e6",
  O: "#f4e04d",
  T: "#b45cff",
  S: "#57e389",
  Z: "#ff5d73",
  J: "#4d77ff",
  L: "#ffa94d",
};

const SHAPES = {
  I: [[1, 1, 1, 1]],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
  ],
};

const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
ctx.scale(BLOCK, BLOCK);

const scoreEl = document.getElementById("score");
const levelEl = document.getElementById("level");
const linesEl = document.getElementById("lines");
const statusEl = document.getElementById("status");
const restartBtn = document.getElementById("restart");

function makeBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

let board = makeBoard();
let score = 0;
let level = 1;
let lines = 0;
let dropCounter = 0;
let dropInterval = 700;
let lastTime = 0;
let gameOver = false;
let paused = false;

function randomType() {
  const keys = Object.keys(SHAPES);
  return keys[Math.floor(Math.random() * keys.length)];
}

function createPiece(type = randomType()) {
  return {
    type,
    matrix: SHAPES[type].map((row) => [...row]),
    pos: { x: Math.floor(COLS / 2) - 1, y: 0 },
  };
}

let piece = createPiece();

function drawCell(x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, 1, 1);
  ctx.strokeStyle = "#111";
  ctx.lineWidth = 0.04;
  ctx.strokeRect(x, y, 1, 1);
}

function drawBoard() {
  ctx.fillStyle = "#101010";
  ctx.fillRect(0, 0, COLS, ROWS);

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const cell = board[y][x];
      if (cell) drawCell(x, y, cell);
      else {
        ctx.strokeStyle = "#1f1f1f";
        ctx.lineWidth = 0.02;
        ctx.strokeRect(x, y, 1, 1);
      }
    }
  }
}

function drawPiece(current) {
  current.matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value) {
        drawCell(current.pos.x + x, current.pos.y + y, COLORS[current.type]);
      }
    });
  });
}

function collide(b, p) {
  for (let y = 0; y < p.matrix.length; y++) {
    for (let x = 0; x < p.matrix[y].length; x++) {
      if (
        p.matrix[y][x] &&
        (b[y + p.pos.y]?.[x + p.pos.x] === undefined || b[y + p.pos.y][x + p.pos.x])
      ) {
        return true;
      }
    }
  }
  return false;
}

function merge(b, p) {
  p.matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value) {
        b[y + p.pos.y][x + p.pos.x] = COLORS[p.type];
      }
    });
  });
}

function clearLines() {
  let cleared = 0;

  for (let y = ROWS - 1; y >= 0; y--) {
    if (board[y].every((cell) => cell)) {
      board.splice(y, 1);
      board.unshift(Array(COLS).fill(0));
      cleared++;
      y++;
    }
  }

  if (cleared > 0) {
    const scoreTable = [0, 100, 300, 500, 800];
    score += scoreTable[cleared] * level;
    lines += cleared;
    level = Math.floor(lines / 10) + 1;
    dropInterval = Math.max(120, 700 - (level - 1) * 60);
    updateHud();
  }
}

function rotate(matrix) {
  return matrix[0].map((_, i) => matrix.map((row) => row[i]).reverse());
}

function tryRotate() {
  const rotated = rotate(piece.matrix);
  const oldX = piece.pos.x;
  const offsets = [0, -1, 1, -2, 2];

  for (const offset of offsets) {
    piece.matrix = rotated;
    piece.pos.x = oldX + offset;
    if (!collide(board, piece)) return;
  }

  piece.matrix = rotate(rotate(rotate(rotated)));
  piece.pos.x = oldX;
}

function drop() {
  piece.pos.y++;
  if (collide(board, piece)) {
    piece.pos.y--;
    merge(board, piece);
    clearLines();
    piece = createPiece();
    piece.pos.x = Math.floor(COLS / 2) - Math.ceil(piece.matrix[0].length / 2);

    if (collide(board, piece)) {
      gameOver = true;
      statusEl.textContent = "게임 오버! 다시 시작 버튼을 눌러주세요.";
    }
  }
  dropCounter = 0;
}

function hardDrop() {
  while (!collide(board, piece)) {
    piece.pos.y++;
  }
  piece.pos.y--;
  drop();
}

function updateHud() {
  scoreEl.textContent = score;
  levelEl.textContent = level;
  linesEl.textContent = lines;
}

function update(time = 0) {
  const delta = time - lastTime;
  lastTime = time;

  if (!paused && !gameOver) {
    dropCounter += delta;
    if (dropCounter > dropInterval) drop();
  }

  drawBoard();
  if (!gameOver) drawPiece(piece);

  requestAnimationFrame(update);
}

document.addEventListener("keydown", (event) => {
  if (gameOver) return;

  if (event.key.toLowerCase() === "p") {
    paused = !paused;
    statusEl.textContent = paused ? "일시정지" : "재개";
    return;
  }

  if (paused) return;

  if (event.key === "ArrowLeft") {
    piece.pos.x--;
    if (collide(board, piece)) piece.pos.x++;
  } else if (event.key === "ArrowRight") {
    piece.pos.x++;
    if (collide(board, piece)) piece.pos.x--;
  } else if (event.key === "ArrowDown") {
    drop();
  } else if (event.key === "ArrowUp") {
    tryRotate();
  } else if (event.key === " ") {
    hardDrop();
  }
});

restartBtn.addEventListener("click", () => {
  board = makeBoard();
  piece = createPiece();
  piece.pos.x = Math.floor(COLS / 2) - 1;
  score = 0;
  level = 1;
  lines = 0;
  dropInterval = 700;
  dropCounter = 0;
  gameOver = false;
  paused = false;
  statusEl.textContent = "게임 시작!";
  updateHud();
});

updateHud();
update();
