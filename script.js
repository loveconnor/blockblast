const SHAPES = [
    // 1x1
    { shape: [[1]], color: '#000000', id: 0 },
    // 1x2, 2x1
    { shape: [[1, 1]], color: '#000000', id: 1 },
    { shape: [[1], [1]], color: '#000000', id: 2 },
    // 1x3, 3x1
    { shape: [[1, 1, 1]], color: '#000000', id: 3 },
    { shape: [[1], [1], [1]], color: '#000000', id: 4 },
    // 1x4, 4x1
    { shape: [[1, 1, 1, 1]], color: '#000000', id: 5 },
    { shape: [[1], [1], [1], [1]], color: '#000000', id: 6 },
    // 1x5, 5x1
    { shape: [[1, 1, 1, 1, 1]], color: '#000000', id: 7 },
    { shape: [[1], [1], [1], [1], [1]], color: '#000000', id: 8 },
    // 2x2
    { shape: [[1, 1], [1, 1]], color: '#000000', id: 9 },
    // 3x3
    { shape: [[1, 1, 1], [1, 1, 1], [1, 1, 1]], color: '#000000', id: 10 },
    // L-Shapes (small)
    { shape: [[1, 0], [1, 1]], color: '#000000', id: 11 },
    { shape: [[0, 1], [1, 1]], color: '#000000', id: 12 },
    { shape: [[1, 1], [1, 0]], color: '#000000', id: 13 },
    { shape: [[1, 1], [0, 1]], color: '#000000', id: 14 },
    // L-Shapes (large)
    { shape: [[1, 0, 0], [1, 0, 0], [1, 1, 1]], color: '#000000', id: 15 },
    { shape: [[0, 0, 1], [0, 0, 1], [1, 1, 1]], color: '#000000', id: 16 },
    { shape: [[1, 1, 1], [1, 0, 0], [1, 0, 0]], color: '#000000', id: 17 },
    { shape: [[1, 1, 1], [0, 0, 1], [0, 0, 1]], color: '#000000', id: 18 }
];

const BOARD_SIZE = 8;
let board = [];
let score = 0;
let highScore = parseInt(localStorage.getItem('blockBlastHighScore')) || 0;
let combo = 0;
let currentPieces = [];
let draggingPiece = null;
let currentGhostCoords = null; // {r, c}

// DOM Elements
const boardEl = document.getElementById('board');
const piecesTrayEl = document.getElementById('pieces-tray');
const scoreEl = document.getElementById('score');
const highScoreEl = document.getElementById('high-score');
const comboContainer = document.getElementById('combo-container');
const comboEl = document.getElementById('combo');
const gameOverOverlay = document.getElementById('game-over');
const finalScoreEl = document.getElementById('final-score');
const restartBtn = document.getElementById('restart-btn');
const startScreen = document.getElementById('start-screen');
const startBtn = document.getElementById('start-btn');

function initGame() {
    board = Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(null));
    score = 0;
    combo = 0;
    updateScoreDisplay();
    renderBoard();
    generatePieces();
    gameOverOverlay.classList.add('hidden');
}

function renderBoard() {
    boardEl.innerHTML = '';
    for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
            const cell = document.createElement('div');
            cell.classList.add('cell');
            cell.dataset.r = r;
            cell.dataset.c = c;
            if (board[r][c]) {
                cell.classList.add('filled');
                cell.style.backgroundColor = board[r][c];
            }
            boardEl.appendChild(cell);
        }
    }
}

function generatePieces() {
    currentPieces = [];
    for (let i = 0; i < 3; i++) {
        const randShape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
        currentPieces.push({ ...randShape, available: true, slotIndex: i });
    }
    renderPieces();
    checkGameOver();
}

function renderPieces() {
    piecesTrayEl.innerHTML = '';
    currentPieces.forEach((pieceData) => {
        const slotEl = document.createElement('div');
        slotEl.classList.add('piece-slot');
        
        if (pieceData.available) {
            const pieceEl = createPieceDOM(pieceData);
            
            // Interaction events
            pieceEl.addEventListener('pointerdown', (e) => startDrag(e, pieceData, pieceEl, slotEl));
            
            slotEl.appendChild(pieceEl);
        }
        piecesTrayEl.appendChild(slotEl);
    });
}

function createPieceDOM(pieceData) {
    const pieceEl = document.createElement('div');
    pieceEl.classList.add('piece');
    
    pieceData.shape.forEach(row => {
        const rowEl = document.createElement('div');
        rowEl.classList.add('piece-row');
        row.forEach(val => {
            const cellEl = document.createElement('div');
            cellEl.classList.add('piece-cell');
            if (val === 1) {
                cellEl.style.backgroundColor = pieceData.color;
            } else {
                cellEl.classList.add('empty');
            }
            rowEl.appendChild(cellEl);
        });
        pieceEl.appendChild(rowEl);
    });
    return pieceEl;
}

// Drag & Drop logic
function startDrag(e, pieceData, originalEl, slotEl) {
    e.preventDefault();
    draggingPiece = {
        data: pieceData,
        element: originalEl.cloneNode(true),
        slotIndex: pieceData.slotIndex,
        offsetX: 0,
        offsetY: 0
    };

    // Calculate unscaled piece dimensions to offset correctly from cursor
    const cellEl = boardEl.querySelector('.cell');
    const cellSize = cellEl ? cellEl.getBoundingClientRect().width : 30;
    const gap = 2; // from css

    const cols = pieceData.shape[0].length;
    const rows = pieceData.shape.length;
    const actualWidth = cols * cellSize + (cols - 1) * gap;
    const actualHeight = rows * cellSize + (rows - 1) * gap;

    // Center horizontally, offset vertically so piece is above the finger/mouse
    draggingPiece.offsetX = actualWidth / 2;
    draggingPiece.offsetY = actualHeight + 30; 

    draggingPiece.element.classList.add('dragging');
    document.body.appendChild(draggingPiece.element);
    
    // Hide original visually but keep bounds
    originalEl.style.opacity = '0'; 

    moveDrag(e);

    document.addEventListener('pointermove', onDragMove);
    document.addEventListener('pointerup', onDragEnd);
}

function onDragMove(e) {
    if (!draggingPiece) return;
    moveDrag(e);

    // Get cell size
    const cellEl = boardEl.querySelector('.cell');
    if(!cellEl) return;
    const cellSize = cellEl.getBoundingClientRect().width;
    const gap = 2;
    
    const boardRect = boardEl.getBoundingClientRect();
    
    // Calculate the top-left viewport coordinates of the dragged piece
    const pieceLeft = e.clientX - draggingPiece.offsetX;
    const pieceTop = e.clientY - draggingPiece.offsetY;
    
    // Snap to closest grid coordinates based on top-left
    let c = Math.round((pieceLeft - boardRect.left) / (cellSize + gap));
    let r = Math.round((pieceTop - boardRect.top) / (cellSize + gap));

    // To make edge/corner placements much easier, we'll clamp the coordinates
    // if the piece is generally considered "on the board"
    const rows = draggingPiece.data.shape.length;
    const cols = draggingPiece.data.shape[0].length;
    const pieceCenterX = pieceLeft + (cols * (cellSize + gap)) / 2;
    const pieceCenterY = pieceTop + (rows * (cellSize + gap)) / 2;

    const boardPadding = cellSize; // Forgive slightly outside the board
    if (pieceCenterX >= boardRect.left - boardPadding && pieceCenterX <= boardRect.right + boardPadding &&
        pieceCenterY >= boardRect.top - boardPadding && pieceCenterY <= boardRect.bottom + boardPadding) {
        
        // Clamp to prevent overshooting corners
        if (r < 0) r = 0;
        if (c < 0) c = 0;
        if (r + rows > BOARD_SIZE) r = BOARD_SIZE - rows;
        if (c + cols > BOARD_SIZE) c = BOARD_SIZE - cols;
    }

    let canPlace = false;
    
    if (r >= 0 && r <= BOARD_SIZE && c >= 0 && c <= BOARD_SIZE) {
        // Precise bounds check inside checking func
        canPlace = checkCanPlace(draggingPiece.data.shape, r, c);
    }

    if (canPlace) {
        if (!currentGhostCoords || currentGhostCoords.r !== r || currentGhostCoords.c !== c) {
            currentGhostCoords = { r, c };
            renderGhost(draggingPiece.data, r, c);
        }
    } else {
        currentGhostCoords = null;
        clearGhost();
    }
}

function moveDrag(e) {
    draggingPiece.element.style.left = `${e.clientX - draggingPiece.offsetX}px`;
    draggingPiece.element.style.top = `${e.clientY - draggingPiece.offsetY}px`;
}

function onDragEnd(e) {
    if (!draggingPiece) return;

    document.removeEventListener('pointermove', onDragMove);
    document.removeEventListener('pointerup', onDragEnd);

    draggingPiece.element.remove();
    clearGhost();

    if (currentGhostCoords) {
        // Place piece
        placePiece(draggingPiece.data, currentGhostCoords.r, currentGhostCoords.c);
        draggingPiece.data.available = false;
        
        // Count placed blocks for basic score
        const blockCount = draggingPiece.data.shape.flat().filter(v => v===1).length;
        score += blockCount;
        
        processBoardState();
        
        // Regenerate if all used
        if (currentPieces.every(p => !p.available)) {
            generatePieces();
        } else {
            renderPieces(); // Update visually
            checkGameOver(); // Board changed, check if remaining pieces can fit
        }
    } else {
        // Return to tray
        renderPieces();
    }

    draggingPiece = null;
    currentGhostCoords = null;
}

// Validation & State Update
function checkCanPlace(shape, startR, startC) {
    for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
            if (shape[r][c] === 1) {
                const br = startR + r;
                const bc = startC + c;
                // Out of bounds
                if (br < 0 || br >= BOARD_SIZE || bc < 0 || bc >= BOARD_SIZE) return false;
                // Overlap
                if (board[br][bc] !== null) return false;
            }
        }
    }
    return true;
}

function renderGhost(pieceData, startR, startC) {
    clearGhost();

    // Determine which lines will be cleared
    let rowsToClear = new Set();
    let colsToClear = new Set();

    // Create a temporary board state
    let tempBoard = board.map(row => [...row]);
    
    // Apply shape to temp board
    for (let r = 0; r < pieceData.shape.length; r++) {
        for (let c = 0; c < pieceData.shape[r].length; c++) {
            if (pieceData.shape[r][c] === 1) {
                const br = startR + r;
                const bc = startC + c;
                if (br >= 0 && br < BOARD_SIZE && bc >= 0 && bc < BOARD_SIZE) {
                    tempBoard[br][bc] = pieceData.color;
                    
                    // Render the ghost visually
                    const index = br * BOARD_SIZE + bc;
                    const cell = boardEl.children[index];
                    cell.classList.add('ghost');
                    cell.style.backgroundColor = pieceData.color; 
                    cell.style.opacity = "0.5";
                }
            }
        }
    }

    // Check temp board for clears
    for (let r = 0; r < BOARD_SIZE; r++) {
        if (tempBoard[r].every(cell => cell !== null)) {
            rowsToClear.add(r);
        }
    }
    for (let c = 0; c < BOARD_SIZE; c++) {
        let isFull = true;
        for (let r = 0; r < BOARD_SIZE; r++) {
            if (tempBoard[r][c] === null) {
                isFull = false;
                break;
            }
        }
        if (isFull) colsToClear.add(c);
    }

    // Highlight cells that would be cleared
    if (rowsToClear.size > 0 || colsToClear.size > 0) {
        for (let r = 0; r < BOARD_SIZE; r++) {
            for (let c = 0; c < BOARD_SIZE; c++) {
                if (rowsToClear.has(r) || colsToClear.has(c)) {
                    const index = r * BOARD_SIZE + c;
                    const cell = boardEl.children[index];
                    cell.classList.add('will-clear');
                }
            }
        }
    }
}

function clearGhost() {
    Array.from(boardEl.children).forEach(cell => {
        cell.classList.remove('will-clear');
        if(cell.classList.contains('ghost')) {
            cell.classList.remove('ghost');
            // reset logic: if filled, keep color, else clear
            const r = cell.dataset.r;
            const c = cell.dataset.c;
            if (board[r][c]) {
                cell.style.backgroundColor = board[r][c];
                cell.style.opacity = "1";
            } else {
                cell.style.backgroundColor = "";
                cell.style.opacity = "";
            }
        }
    });
}

function placePiece(pieceData, startR, startC) {
    for (let r = 0; r < pieceData.shape.length; r++) {
        for (let c = 0; c < pieceData.shape[r].length; c++) {
            if (pieceData.shape[r][c] === 1) {
                board[startR + r][startC + c] = pieceData.color;
            }
        }
    }
    renderBoard();
}

function processBoardState() {
    let rowsToClear = [];
    let colsToClear = [];

    // Find full rows
    for (let r = 0; r < BOARD_SIZE; r++) {
        if (board[r].every(cell => cell !== null)) {
            rowsToClear.push(r);
        }
    }

    // Find full columns
    for (let c = 0; c < BOARD_SIZE; c++) {
        let isFull = true;
        for (let r = 0; r < BOARD_SIZE; r++) {
            if (board[r][c] === null) {
                isFull = false;
                break;
            }
        }
        if (isFull) colsToClear.push(c);
    }

    const totalLines = rowsToClear.length + colsToClear.length;

    if (totalLines > 0) {
        combo++;
        
        // Calculate score
        // Base line score * lines cleared * combo multiplier
        const lineScore = (totalLines * 10) * combo;
        score += lineScore;
        
        showCombo(combo);

        // Animate and clear data
        animateClears(rowsToClear, colsToClear, () => {
            // Apply clear to data model
            rowsToClear.forEach(r => {
                for(let c=0; c<BOARD_SIZE; c++) board[r][c] = null;
            });
            colsToClear.forEach(c => {
                for(let r=0; r<BOARD_SIZE; r++) board[r][c] = null;
            });
            renderBoard();
            updateScoreDisplay();
            checkGameOver(); // Board opened up, check again
        });
    } else {
        combo = 0; // Reset combo if placed without clearing
        updateScoreDisplay();
    }
}

function animateClears(rows, cols, callback) {
    const cellsToAnimate = new Set();
    
    rows.forEach(r => {
        for(let c=0; c<BOARD_SIZE; c++) cellsToAnimate.add(r * BOARD_SIZE + c);
    });
    cols.forEach(c => {
        for(let r=0; r<BOARD_SIZE; r++) cellsToAnimate.add(r * BOARD_SIZE + c);
    });

    cellsToAnimate.forEach(index => {
        boardEl.children[index].classList.add('clearing');
    });

    setTimeout(() => {
        callback();
    }, 300); // match css transition
}

function showCombo(comboValue) {
    if (comboValue > 1) {
        comboEl.textContent = `Combo x${comboValue}!`;
        comboContainer.classList.add('active');
        setTimeout(() => {
            comboContainer.classList.remove('active');
        }, 1000);
    }
}

    if (score > highScore) {
        highScore = score;
        localStorage.setItem('blockBlastHighScore', highScore);
    }
    if (highScoreEl) {
        highScoreEl.textContent = highScore;
    }
function updateScoreDisplay() {
    scoreEl.textContent = score;
}

function checkGameOver() {
    // If all pieces used, wait for next gen (not game over yet)
    if (currentPieces.every(p => !p.available)) return;

    let hasValidMove = false;

    // Check every available piece
    for (let piece of currentPieces) {
        if (!piece.available) continue;

        // Try placing it everywhere
        for (let r = 0; r < BOARD_SIZE; r++) {
            for (let c = 0; c < BOARD_SIZE; c++) {
                if (checkCanPlace(piece.shape, r, c)) {
                    hasValidMove = true;
                    break;
                }
            }
            if (hasValidMove) break;
        }
        if (hasValidMove) break;
    }

    if (!hasValidMove) {
        setTimeout(showGameOver, 500); // small delay to let visuals finish
    }
}

function showGameOver() {
    finalScoreEl.textContent = score;
    gameOverOverlay.classList.remove('hidden');
}

restartBtn.addEventListener('click', initGame);
startBtn.addEventListener('click', () => {
    startScreen.classList.add('hidden');
    initGame();
});

// Setup blank state behind menu
board = Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(null));
renderBoard();
updateScoreDisplay();
