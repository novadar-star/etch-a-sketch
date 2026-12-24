const BACKGROUND = "#ffffff";
const GRID_LINE = "#d8d3d8";
const COLORS = { red: "#e3201b", blue: "#3a30d6", yellow: "#ffe600" };

const pad = document.querySelector("#pad");
const context = pad.getContext("2d");
const sizeInput = document.querySelector("#size");
const sizeLabel = document.querySelector("#size-label");
const toolButtons = document.querySelectorAll("[data-tool]");

let size = Number(sizeInput.value);
let squares = []; // one color per square, row by row
let tool = "blue";
let fillColor = COLORS.blue; // what the fill bucket pours: the last color picked
let lastSquare = null;

function randomColor() {
    return `#${Math.floor(Math.random() * 0x1000000).toString(16).padStart(6, "0")}`;
}

function currentColor() {
    if (tool === "eraser") return BACKGROUND;
    if (tool === "random") return randomColor();
    return COLORS[tool];
}

function drawSquare(row, column) {
    // Round the edges so there are never gaps between squares.
    const left = Math.round((column * pad.width) / size);
    const top = Math.round((row * pad.height) / size);
    const right = Math.round(((column + 1) * pad.width) / size);
    const bottom = Math.round(((row + 1) * pad.height) / size);
    context.fillStyle = GRID_LINE;
    context.fillRect(left, top, right - left, bottom - top);
    context.fillStyle = squares[row * size + column];
    context.fillRect(left, top, right - left - 1, bottom - top - 1);
}

function drawAll() {
    for (let row = 0; row < size; row++) {
        for (let column = 0; column < size; column++) drawSquare(row, column);
    }
}

function newGrid() {
    size = Number(sizeInput.value);
    sizeLabel.textContent = `${size} × ${size}`;
    squares = Array(size * size).fill(BACKGROUND);
    drawAll();
}

function paint(row, column) {
    if (row < 0 || column < 0 || row >= size || column >= size) return;
    squares[row * size + column] = currentColor();
    drawSquare(row, column);
}

// Fills the touching squares that share the clicked square's color.
function fill(row, column) {
    const from = squares[row * size + column];
    if (from === fillColor) return;
    const waiting = [[row, column]];
    while (waiting.length) {
        const [r, c] = waiting.pop();
        if (r < 0 || c < 0 || r >= size || c >= size || squares[r * size + c] !== from) continue;
        squares[r * size + c] = fillColor;
        waiting.push([r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]);
    }
    drawAll();
}

function squareAt(event) {
    const box = pad.getBoundingClientRect();
    const border = pad.clientLeft;
    return {
        row: Math.floor(((event.clientY - box.top - border) / pad.clientHeight) * size),
        column: Math.floor(((event.clientX - box.left - border) / pad.clientWidth) * size),
    };
}

// Paints every square between two points, so fast strokes have no holes.
function paintLine(from, to) {
    const steps = Math.max(Math.abs(to.row - from.row), Math.abs(to.column - from.column));
    for (let step = 1; step <= steps; step++) {
        paint(
            Math.round(from.row + ((to.row - from.row) * step) / steps),
            Math.round(from.column + ((to.column - from.column) * step) / steps),
        );
    }
}

pad.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    const square = squareAt(event);
    if (square.row < 0 || square.column < 0 || square.row >= size || square.column >= size) return;
    if (tool === "bucket") {
        fill(square.row, square.column);
        return;
    }
    pad.setPointerCapture(event.pointerId);
    paint(square.row, square.column);
    lastSquare = square;
});

pad.addEventListener("pointermove", (event) => {
    if (!lastSquare) return;
    const square = squareAt(event);
    if (square.row === lastSquare.row && square.column === lastSquare.column) return;
    paintLine(lastSquare, square);
    lastSquare = square;
});

for (const name of ["pointerup", "pointercancel"]) {
    pad.addEventListener(name, () => (lastSquare = null));
}

toolButtons.forEach((button) =>
    button.addEventListener("click", () => {
        tool = button.dataset.tool;
        if (COLORS[tool]) fillColor = COLORS[tool];
        if (tool === "random") fillColor = randomColor();
        toolButtons.forEach((other) => other.setAttribute("aria-pressed", String(other === button)));
    }),
);

// Matches the canvas to the screen's real pixels, so the grid stays sharp.
function sharpen() {
    const pixels = Math.round(pad.clientWidth * window.devicePixelRatio);
    if (pixels === pad.width) return;
    pad.width = pixels;
    pad.height = pixels;
    drawAll();
}

window.addEventListener("resize", sharpen);
sizeInput.addEventListener("input", newGrid);
document.querySelector("#clear").addEventListener("click", newGrid);

newGrid();
sharpen();
