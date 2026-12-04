import React from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { Chess } from 'chess.js';
import { BoardTheme, PieceColor, PieceType } from '../types/chess';
import { ChessPiece } from './ChessPiece';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

interface ChessBoardProps {
  fen: string;
  theme: BoardTheme;
  flipped?: boolean;
  selectedSquare: string | null;
  legalTargets: Set<string>;
  lastMove?: { from: string; to: string } | null;
  checkKingSquare?: string | null;
  disabled?: boolean;
  onSquarePress: (square: string) => void;
}

export const ChessBoard: React.FC<ChessBoardProps> = ({
  fen,
  theme,
  flipped = false,
  selectedSquare,
  legalTargets,
  lastMove,
  checkKingSquare,
  disabled = false,
  onSquarePress,
}) => {
  const { width, height } = useWindowDimensions();
  const maxBoardSize = Math.min(width - 16, height * 0.56, 460);
  const squareSize = Math.floor(maxBoardSize / 8);
  const boardSize = squareSize * 8;

  const chess = new Chess(fen);
  const board = chess.board();

  const displayRanks = flipped ? [...RANKS].reverse() : RANKS;
  const displayFiles = flipped ? [...FILES].reverse() : FILES;

  return (
    <View style={[styles.boardWrapper, { width: boardSize, height: boardSize }]}>
      {displayRanks.map((rank, visualRow) => (
        <View key={rank} style={styles.row}>
          {displayFiles.map((file, visualCol) => {
            const square = `${file}${rank}`;
            const boardRow = 8 - parseInt(rank, 10);
            const boardCol = FILES.indexOf(file);
            const isLight = (boardRow + boardCol) % 2 === 0;
            const piece = board[boardRow][boardCol];

            const isSelected = selectedSquare === square;
            const isLastMove =
              lastMove?.from === square || lastMove?.to === square;
            const isCheck = checkKingSquare === square;
            const isLegalTarget = legalTargets.has(square);

            let bg = isLight ? theme.lightSquare : theme.darkSquare;
            if (isLastMove) {
              bg = isLight ? theme.lastMoveLight : theme.lastMoveDark;
            }
            if (isSelected) {
              bg = theme.selectedSquare;
            }
            if (isCheck) {
              bg = theme.checkHighlight;
            }

            const coordColor = isLight ? theme.darkSquare : theme.lightSquare;

            return (
              <Pressable
                key={square}
                disabled={disabled}
                onPress={() => onSquarePress(square)}
                style={[
                  styles.square,
                  {
                    width: squareSize,
                    height: squareSize,
                    backgroundColor: bg,
                  },
                ]}
              >
                {visualCol === 0 && (
                  <Text
                    style={[
                      styles.rankLabel,
                      { color: coordColor, fontSize: Math.max(9, squareSize * 0.2) },
                    ]}
                  >
                    {rank}
                  </Text>
                )}

                {visualRow === 7 && (
                  <Text
                    style={[
                      styles.fileLabel,
                      { color: coordColor, fontSize: Math.max(9, squareSize * 0.2) },
                    ]}
                  >
                    {file}
                  </Text>
                )}

                {piece && (
                  <ChessPiece
                    type={piece.type as PieceType}
                    color={piece.color as PieceColor}
                    size={squareSize * 0.84}
                  />
                )}

                {isLegalTarget && !piece && (
                  <View
                    style={[
                      styles.legalDot,
                      {
                        width: squareSize * 0.28,
                        height: squareSize * 0.28,
                        borderRadius: squareSize * 0.14,
                      },
                    ]}
                  />
                )}

                {isLegalTarget && piece && (
                  <View
                    style={[
                      styles.captureRing,
                      {
                        width: squareSize * 0.88,
                        height: squareSize * 0.88,
                        borderRadius: squareSize * 0.44,
                        borderWidth: Math.max(3, squareSize * 0.08),
                      },
                    ]}
                  />
                )}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  boardWrapper: {
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#2B313B',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },
  row: {
    flexDirection: 'row',
  },
  square: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  rankLabel: {
    position: 'absolute',
    top: 2,
    left: 3,
    fontWeight: '700',
  },
  fileLabel: {
    position: 'absolute',
    bottom: 1,
    right: 3,
    fontWeight: '700',
  },
  legalDot: {
    position: 'absolute',
    backgroundColor: 'rgba(15, 23, 42, 0.26)',
  },
  captureRing: {
    position: 'absolute',
    borderColor: 'rgba(15, 23, 42, 0.28)',
  },
});
