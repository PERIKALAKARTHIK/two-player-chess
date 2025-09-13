(() => {
  const boardElement = document.getElementById('board');
  const statusElement = document.getElementById('status');
  const resetButton = document.getElementById('resetBtn');

  const BOARD_SIZE = 8;
  const COLOR_WHITE = 'white';
  const COLOR_BLACK = 'black';

  const PIECE_TYPE = {
    PAWN: 'pawn',
    KNIGHT: 'knight',
    BISHOP: 'bishop',
    ROOK: 'rook',
    QUEEN: 'queen',
    KING: 'king'
  };

  const UNICODE = {
    [COLOR_WHITE]: {
      [PIECE_TYPE.PAWN]: '♙',
      [PIECE_TYPE.KNIGHT]: '♘',
      [PIECE_TYPE.BISHOP]: '♗',
      [PIECE_TYPE.ROOK]: '♖',
      [PIECE_TYPE.QUEEN]: '♕',
      [PIECE_TYPE.KING]: '♔'
    },
    [COLOR_BLACK]: {
      [PIECE_TYPE.PAWN]: '♟',
      [PIECE_TYPE.KNIGHT]: '♞',
      [PIECE_TYPE.BISHOP]: '♝',
      [PIECE_TYPE.ROOK]: '♜',
      [PIECE_TYPE.QUEEN]: '♛',
      [PIECE_TYPE.KING]: '♚'
    }
  };

  let gameState = createInitialState();
  renderBoardSquares();
  renderPosition();
  updateStatus();

  resetButton.addEventListener('click', () => {
    gameState = createInitialState();
    renderPosition();
    clearHighlights();
    updateStatus();
  });

  function createInitialState() {
    const board = createEmptyBoard();
    // Place pawns
    for (let file = 0; file < BOARD_SIZE; file += 1) {
      board[6][file] = makePiece(PIECE_TYPE.PAWN, COLOR_WHITE);
      board[1][file] = makePiece(PIECE_TYPE.PAWN, COLOR_BLACK);
    }
    // Rooks
    board[7][0] = makePiece(PIECE_TYPE.ROOK, COLOR_WHITE);
    board[7][7] = makePiece(PIECE_TYPE.ROOK, COLOR_WHITE);
    board[0][0] = makePiece(PIECE_TYPE.ROOK, COLOR_BLACK);
    board[0][7] = makePiece(PIECE_TYPE.ROOK, COLOR_BLACK);
    // Knights
    board[7][1] = makePiece(PIECE_TYPE.KNIGHT, COLOR_WHITE);
    board[7][6] = makePiece(PIECE_TYPE.KNIGHT, COLOR_WHITE);
    board[0][1] = makePiece(PIECE_TYPE.KNIGHT, COLOR_BLACK);
    board[0][6] = makePiece(PIECE_TYPE.KNIGHT, COLOR_BLACK);
    // Bishops
    board[7][2] = makePiece(PIECE_TYPE.BISHOP, COLOR_WHITE);
    board[7][5] = makePiece(PIECE_TYPE.BISHOP, COLOR_WHITE);
    board[0][2] = makePiece(PIECE_TYPE.BISHOP, COLOR_BLACK);
    board[0][5] = makePiece(PIECE_TYPE.BISHOP, COLOR_BLACK);
    // Queens
    board[7][3] = makePiece(PIECE_TYPE.QUEEN, COLOR_WHITE);
    board[0][3] = makePiece(PIECE_TYPE.QUEEN, COLOR_BLACK);
    // Kings
    board[7][4] = makePiece(PIECE_TYPE.KING, COLOR_WHITE);
    board[0][4] = makePiece(PIECE_TYPE.KING, COLOR_BLACK);

    return {
      board,
      selectedSquare: null, // {rank, file}
      legalTargets: [], // [{rank, file}]
      turn: COLOR_WHITE,
      isGameOver: false,
      winner: null,
      checkStatus: { whiteInCheck: false, blackInCheck: false }
    };
  }

  function createEmptyBoard() {
    return Array.from({ length: BOARD_SIZE }, () => Array.from({ length: BOARD_SIZE }, () => null));
  }

  function makePiece(type, color) {
    return { type, color, hasMoved: false };
  }

  function renderBoardSquares() {
    boardElement.innerHTML = '';
    for (let rank = 0; rank < BOARD_SIZE; rank += 1) {
      for (let file = 0; file < BOARD_SIZE; file += 1) {
        const square = document.createElement('button');
        square.type = 'button';
        square.className = `square ${((rank + file) % 2 === 0) ? 'light' : 'dark'}`;
        square.setAttribute('role', 'gridcell');
        square.dataset.rank = String(rank);
        square.dataset.file = String(file);
        square.addEventListener('click', onSquareClick);
        boardElement.appendChild(square);
      }
    }
  }

  function renderPosition() {
    const squares = boardElement.querySelectorAll('.square');
    squares.forEach((sq) => {
      const rank = Number(sq.dataset.rank);
      const file = Number(sq.dataset.file);
      const piece = gameState.board[rank][file];
      sq.innerHTML = '';
      if (piece) {
        const span = document.createElement('span');
        span.className = `piece ${piece.color === COLOR_WHITE ? 'whitePiece' : 'blackPiece'}`;
        span.textContent = UNICODE[piece.color][piece.type];
        sq.appendChild(span);
      }
    });
  }

  function onSquareClick(event) {
    if (gameState.isGameOver) return;

    const squareElement = event.currentTarget;
    const rank = Number(squareElement.dataset.rank);
    const file = Number(squareElement.dataset.file);
    const clickedPiece = gameState.board[rank][file];

    if (gameState.selectedSquare) {
      const isLegalTarget = gameState.legalTargets.some((t) => t.rank === rank && t.file === file);
      if (isLegalTarget) {
        executeMove(gameState.selectedSquare, { rank, file });
        return;
      }
    }

    if (clickedPiece && clickedPiece.color === gameState.turn) {
      gameState.selectedSquare = { rank, file };
      gameState.legalTargets = generateLegalMoves(rank, file, gameState.board, gameState.turn);
      highlightSelectionAndTargets();
    } else {
      gameState.selectedSquare = null;
      gameState.legalTargets = [];
      clearHighlights();
    }
  }

  function executeMove(from, to) {
    const movingPiece = gameState.board[from.rank][from.file];
    const targetPiece = gameState.board[to.rank][to.file];
    const newBoard = cloneBoard(gameState.board);
    newBoard[to.rank][to.file] = { ...movingPiece, hasMoved: true };
    newBoard[from.rank][from.file] = null;

    // Pawn promotion to queen
    if (movingPiece.type === PIECE_TYPE.PAWN) {
      if (movingPiece.color === COLOR_WHITE && to.rank === 0) {
        newBoard[to.rank][to.file] = { type: PIECE_TYPE.QUEEN, color: COLOR_WHITE, hasMoved: true };
      }
      if (movingPiece.color === COLOR_BLACK && to.rank === 7) {
        newBoard[to.rank][to.file] = { type: PIECE_TYPE.QUEEN, color: COLOR_BLACK, hasMoved: true };
      }
    }

    gameState.board = newBoard;
    gameState.selectedSquare = null;
    gameState.legalTargets = [];
    clearHighlights();
    renderPosition();

    const nextTurn = gameState.turn === COLOR_WHITE ? COLOR_BLACK : COLOR_WHITE;
    gameState.turn = nextTurn;

    const { whiteInCheck, blackInCheck } = getCheckStatus(gameState.board);
    gameState.checkStatus = { whiteInCheck, blackInCheck };

    const { isCheckmate, isStalemate } = evaluateEndConditions(nextTurn, gameState.board);
    if (isCheckmate) {
      gameState.isGameOver = true;
      gameState.winner = movingPiece.color; // side that just moved
    } else if (isStalemate) {
      gameState.isGameOver = true;
      gameState.winner = null;
    }

    updateStatus(targetPiece);
  }

  function updateStatus(capturedPiece = null) {
    if (gameState.isGameOver) {
      if (gameState.winner) {
        statusElement.textContent = `${capitalize(gameState.winner)} wins by checkmate.`;
      } else {
        statusElement.textContent = 'Draw by stalemate.';
      }
      return;
    }

    const inCheck = (gameState.turn === COLOR_WHITE) ? gameState.checkStatus.whiteInCheck : gameState.checkStatus.blackInCheck;
    const side = capitalize(gameState.turn);
    const base = `${side} to move`;
    const extra = inCheck ? ' — Check!' : '';
    statusElement.textContent = base + extra;

    // Highlight king in check
    clearCheckHighlights();
    if (inCheck) {
      const kingSquare = findKingSquare(gameState.board, gameState.turn);
      if (kingSquare) {
        const squareElement = getSquareElement(kingSquare.rank, kingSquare.file);
        squareElement.classList.add('highlight-check');
      }
    }
  }

  function capitalize(str) { return str.charAt(0).toUpperCase() + str.slice(1); }

  function getSquareElement(rank, file) {
    return boardElement.querySelector(`.square[data-rank="${rank}"][data-file="${file}"]`);
  }

  function clearHighlights() {
    const squares = boardElement.querySelectorAll('.square');
    squares.forEach((sq) => {
      sq.classList.remove('highlight-selected', 'highlight-move', 'highlight-capture');
    });
  }

  function clearCheckHighlights() {
    const squares = boardElement.querySelectorAll('.square');
    squares.forEach((sq) => sq.classList.remove('highlight-check'));
  }

  function highlightSelectionAndTargets() {
    clearHighlights();
    if (!gameState.selectedSquare) return;
    const { rank, file } = gameState.selectedSquare;
    const selectedEl = getSquareElement(rank, file);
    selectedEl.classList.add('highlight-selected');
    for (const t of gameState.legalTargets) {
      const el = getSquareElement(t.rank, t.file);
      const hasEnemy = Boolean(gameState.board[t.rank][t.file]);
      el.classList.add(hasEnemy ? 'highlight-capture' : 'highlight-move');
    }
  }

  function cloneBoard(board) {
    return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
  }

  function isInsideBoard(rank, file) {
    return rank >= 0 && rank < BOARD_SIZE && file >= 0 && file < BOARD_SIZE;
  }

  function generatePseudoMoves(rank, file, board, color) {
    const piece = board[rank][file];
    if (!piece || piece.color !== color) return [];
    switch (piece.type) {
      case PIECE_TYPE.PAWN:
        return generatePawnMoves(rank, file, board, color);
      case PIECE_TYPE.KNIGHT:
        return generateKnightMoves(rank, file, board, color);
      case PIECE_TYPE.BISHOP:
        return generateSlidingMoves(rank, file, board, color, [[1,1],[1,-1],[-1,1],[-1,-1]]);
      case PIECE_TYPE.ROOK:
        return generateSlidingMoves(rank, file, board, color, [[1,0],[-1,0],[0,1],[0,-1]]);
      case PIECE_TYPE.QUEEN:
        return generateSlidingMoves(rank, file, board, color, [[1,1],[1,-1],[-1,1],[-1,-1],[1,0],[-1,0],[0,1],[0,-1]]);
      case PIECE_TYPE.KING:
        return generateKingMoves(rank, file, board, color);
      default:
        return [];
    }
  }

  function generateLegalMoves(rank, file, board, color) {
    const pseudo = generatePseudoMoves(rank, file, board, color);
    const legal = [];
    for (const move of pseudo) {
      const temp = cloneBoard(board);
      const moving = temp[rank][file];
      const captured = temp[move.rank][move.file];
      temp[move.rank][move.file] = { ...moving, hasMoved: true };
      temp[rank][file] = null;
      // promotion handling for legality check doesn't matter for checks; skip
      const colorInCheckAfter = isColorInCheck(temp, color);
      if (!colorInCheckAfter) {
        legal.push(move);
      }
    }
    return legal;
  }

  function generatePawnMoves(rank, file, board, color) {
    const direction = color === COLOR_WHITE ? -1 : 1;
    const startRank = color === COLOR_WHITE ? 6 : 1;
    const moves = [];
    const oneForward = { rank: rank + direction, file };
    if (isInsideBoard(oneForward.rank, oneForward.file) && board[oneForward.rank][oneForward.file] === null) {
      moves.push(oneForward);
      const twoForward = { rank: rank + 2 * direction, file };
      if (rank === startRank && board[twoForward.rank][twoForward.file] === null) {
        moves.push(twoForward);
      }
    }
    const captures = [file - 1, file + 1].map((f) => ({ rank: rank + direction, file: f }));
    for (const target of captures) {
      if (!isInsideBoard(target.rank, target.file)) continue;
      const occupant = board[target.rank][target.file];
      if (occupant && occupant.color !== color) moves.push(target);
    }
    return moves;
  }

  function generateKnightMoves(rank, file, board, color) {
    const deltas = [
      [2, 1], [2, -1], [-2, 1], [-2, -1],
      [1, 2], [1, -2], [-1, 2], [-1, -2]
    ];
    const moves = [];
    for (const [dr, df] of deltas) {
      const r = rank + dr; const f = file + df;
      if (!isInsideBoard(r, f)) continue;
      const occupant = board[r][f];
      if (!occupant || occupant.color !== color) moves.push({ rank: r, file: f });
    }
    return moves;
  }

  function generateSlidingMoves(rank, file, board, color, directions) {
    const moves = [];
    for (const [dr, df] of directions) {
      let r = rank + dr;
      let f = file + df;
      while (isInsideBoard(r, f)) {
        const occupant = board[r][f];
        if (occupant) {
          if (occupant.color !== color) moves.push({ rank: r, file: f });
          break;
        }
        moves.push({ rank: r, file: f });
        r += dr; f += df;
      }
    }
    return moves;
  }

  function generateKingMoves(rank, file, board, color) {
    const moves = [];
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let df = -1; df <= 1; df += 1) {
        if (dr === 0 && df === 0) continue;
        const r = rank + dr; const f = file + df;
        if (!isInsideBoard(r, f)) continue;
        const occupant = board[r][f];
        if (!occupant || occupant.color !== color) moves.push({ rank: r, file: f });
      }
    }
    // No castling in this simplified version
    return moves;
  }

  function getCheckStatus(board) {
    return {
      whiteInCheck: isColorInCheck(board, COLOR_WHITE),
      blackInCheck: isColorInCheck(board, COLOR_BLACK)
    };
  }

  function findKingSquare(board, color) {
    for (let r = 0; r < BOARD_SIZE; r += 1) {
      for (let f = 0; f < BOARD_SIZE; f += 1) {
        const p = board[r][f];
        if (p && p.type === PIECE_TYPE.KING && p.color === color) {
          return { rank: r, file: f };
        }
      }
    }
    return null;
  }

  function isColorInCheck(board, color) {
    const kingSq = findKingSquare(board, color);
    if (!kingSq) return false; // Should not happen in normal play
    const enemy = color === COLOR_WHITE ? COLOR_BLACK : COLOR_WHITE;
    // If any enemy pseudo move targets king square, it's check
    for (let r = 0; r < BOARD_SIZE; r += 1) {
      for (let f = 0; f < BOARD_SIZE; f += 1) {
        const piece = board[r][f];
        if (piece && piece.color === enemy) {
          const pseudo = generatePseudoMoves(r, f, board, enemy);
          if (pseudo.some((m) => m.rank === kingSq.rank && m.file === kingSq.file)) {
            return true;
          }
        }
      }
    }
    return false;
  }

  function evaluateEndConditions(sideToMove, board) {
    const inCheck = isColorInCheck(board, sideToMove);
    const hasAnyLegal = playerHasAnyLegalMove(sideToMove, board);
    return {
      isCheckmate: inCheck && !hasAnyLegal,
      isStalemate: !inCheck && !hasAnyLegal
    };
  }

  function playerHasAnyLegalMove(color, board) {
    for (let r = 0; r < BOARD_SIZE; r += 1) {
      for (let f = 0; f < BOARD_SIZE; f += 1) {
        const piece = board[r][f];
        if (piece && piece.color === color) {
          const legal = generateLegalMoves(r, f, board, color);
          if (legal.length > 0) return true;
        }
      }
    }
    return false;
  }
})();


