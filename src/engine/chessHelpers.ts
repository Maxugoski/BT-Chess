import { Chess, Square } from 'chess.js';
import {
  CapturedPieces,
  GameResult,
  MoveRecord,
  PieceColor,
  PieceType,
} from '../types/chess';

const MATERIAL_VALUE: Record<PieceType, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

const PIECE_SORT_ORDER: Record<PieceType, number> = {
  q: 1,
  r: 2,
  b: 3,
  n: 4,
  p: 5,
  k: 6,
};

export function computeCapturedPieces(moves: MoveRecord[]): CapturedPieces {
  const byWhite: PieceType[] = [];
  const byBlack: PieceType[] = [];
  let whiteMat = 0;
  let blackMat = 0;

  for (const m of moves) {
    if (m.captured) {
      if (m.color === 'w') {
        byWhite.push(m.captured);
        whiteMat += MATERIAL_VALUE[m.captured];
      } else {
        byBlack.push(m.captured);
        blackMat += MATERIAL_VALUE[m.captured];
      }
    }
  }

  byWhite.sort((a, b) => PIECE_SORT_ORDER[a] - PIECE_SORT_ORDER[b]);
  byBlack.sort((a, b) => PIECE_SORT_ORDER[a] - PIECE_SORT_ORDER[b]);

  return {
    byWhite,
    byBlack,
    materialDiff: whiteMat - blackMat,
  };
}

export function evaluateGameResult(chess: Chess): GameResult | null {
  if (!chess.isGameOver()) return null;

  if (chess.isCheckmate()) {
    const winner: PieceColor = chess.turn() === 'w' ? 'b' : 'w';
    return {
      status: 'checkmate',
      winner,
      reason: `Checkmate! ${winner === 'w' ? 'White' : 'Black'} wins.`,
    };
  }
  if (chess.isStalemate()) {
    return {
      status: 'stalemate',
      winner: 'draw',
      reason: 'Draw by stalemate.',
    };
  }
  if (chess.isThreefoldRepetition()) {
    return {
      status: 'draw_repetition',
      winner: 'draw',
      reason: 'Draw by threefold repetition.',
    };
  }
  if (chess.isInsufficientMaterial()) {
    return {
      status: 'draw_insufficient',
      winner: 'draw',
      reason: 'Draw by insufficient material.',
    };
  }
  if (chess.isDraw()) {
    return {
      status: 'draw_fifty_move',
      winner: 'draw',
      reason: 'Draw by 50-move rule.',
    };
  }

  return {
    status: 'stalemate',
    winner: 'draw',
    reason: 'Game drawn.',
  };
}

export function isPromotionMove(
  chess: Chess,
  from: string,
  to: string
): boolean {
  const piece = chess.get(from as Square);
  if (!piece || piece.type !== 'p') return false;
  const targetRank = to[1];
  return (
    (piece.color === 'w' && targetRank === '8') ||
    (piece.color === 'b' && targetRank === '1')
  );
}

export function findKingSquare(chess: Chess, color: PieceColor): string | null {
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c];
      if (cell && cell.type === 'k' && cell.color === color) {
        return cell.square;
      }
    }
  }
  return null;
}

export function buildPGN(
  moves: MoveRecord[],
  options: {
    whiteName: string;
    blackName: string;
    result?: GameResult | null;
    event?: string;
    timeControlLabel?: string;
  }
): string {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '.');
  let pgnResult = '*';
  if (options.result) {
    if (options.result.winner === 'w') pgnResult = '1-0';
    else if (options.result.winner === 'b') pgnResult = '0-1';
    else if (options.result.winner === 'draw') pgnResult = '1/2-1/2';
  }

  const headers = [
    `[Event "${options.event ?? 'BT-Chess Match'}"]`,
    `[Site "Bluetooth / Mobile"]`,
    `[Date "${dateStr}"]`,
    `[White "${options.whiteName}"]`,
    `[Black "${options.blackName}"]`,
    `[Result "${pgnResult}"]`,
  ];
  if (options.timeControlLabel) {
    headers.push(`[TimeControl "${options.timeControlLabel}"]`);
  }

  const moveTokens: string[] = [];
  for (let i = 0; i < moves.length; i += 2) {
    const moveNumber = Math.floor(i / 2) + 1;
    const whiteMove = moves[i]?.san ?? '';
    const blackMove = moves[i + 1]?.san;
    if (blackMove) {
      moveTokens.push(`${moveNumber}. ${whiteMove} ${blackMove}`);
    } else {
      moveTokens.push(`${moveNumber}. ${whiteMove}`);
    }
  }
  moveTokens.push(pgnResult);

  return `${headers.join('\n')}\n\n${moveTokens.join(' ')}`;
}
