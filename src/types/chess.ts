export type PieceColor = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type PromotionPiece = 'q' | 'r' | 'b' | 'n';

export type GameMode = 'bluetooth' | 'local' | 'ai';

export type AIDifficulty = 'easy' | 'medium' | 'hard';

export interface TimeControl {
  id: string;
  label: string;
  category: 'Bullet' | 'Blitz' | 'Rapid' | 'Classical' | 'Untimed';
  initialMs: number;
  incrementMs: number;
}

export interface MoveRecord {
  san: string;
  from: string;
  to: string;
  color: PieceColor;
  piece: PieceType;
  captured?: PieceType;
  promotion?: PromotionPiece;
  flags: string;
  fenAfter: string;
  timestamp: number;
}

export interface CapturedPieces {
  /** Pieces captured by White (black pieces) */
  byWhite: PieceType[];
  /** Pieces captured by Black (white pieces) */
  byBlack: PieceType[];
  /** Positive means White is ahead in material */
  materialDiff: number;
}

export type GameStatus =
  | 'idle'
  | 'playing'
  | 'checkmate'
  | 'stalemate'
  | 'draw_repetition'
  | 'draw_insufficient'
  | 'draw_fifty_move'
  | 'draw_agreement'
  | 'resigned'
  | 'timeout';

export interface GameResult {
  status: GameStatus;
  winner: PieceColor | 'draw' | null;
  reason: string;
}

export interface BoardTheme {
  id: string;
  name: string;
  lightSquare: string;
  darkSquare: string;
  selectedSquare: string;
  lastMoveLight: string;
  lastMoveDark: string;
  checkHighlight: string;
}
