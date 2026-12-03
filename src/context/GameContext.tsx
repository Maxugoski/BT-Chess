import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform } from 'react-native';
import { Chess, Square } from 'chess.js';
import * as Haptics from 'expo-haptics';
import {
  AIDifficulty,
  BoardTheme,
  CapturedPieces,
  GameMode,
  GameResult,
  MoveRecord,
  PieceColor,
  PromotionPiece,
  TimeControl,
} from '../types/chess';
import { BOARD_THEMES, TIME_CONTROLS } from '../utils/timeControl';
import {
  buildPGN,
  computeCapturedPieces,
  evaluateGameResult,
  findKingSquare,
  isPromotionMove,
} from '../engine/chessHelpers';
import { chooseAIMove } from '../engine/chessAI';
import { btService, BTConnectionState } from '../bluetooth/bleService';
import { BTMessage } from '../bluetooth/protocol';

interface StartGameOptions {
  mode: GameMode;
  timeControl?: TimeControl;
  aiDifficulty?: AIDifficulty;
  playerColor?: PieceColor;
  opponentName?: string;
}

interface PendingPromotion {
  from: string;
  to: string;
}

interface GameContextValue {
  fen: string;
  turn: PieceColor;
  mode: GameMode;
  aiDifficulty: AIDifficulty;
  timeControl: TimeControl;
  boardTheme: BoardTheme;
  setBoardTheme: (theme: BoardTheme) => void;
  localColor: PieceColor;
  flipped: boolean;
  toggleFlip: () => void;
  autoFlipLocal: boolean;
  setAutoFlipLocal: (val: boolean) => void;
  moves: MoveRecord[];
  captured: CapturedPieces;
  lastMove: { from: string; to: string } | null;
  checkKingSquare: string | null;
  selectedSquare: string | null;
  legalTargets: Set<string>;
  pendingPromotion: PendingPromotion | null;
  whiteClockMs: number;
  blackClockMs: number;
  gameResult: GameResult | null;
  isAIThinking: boolean;
  whiteName: string;
  blackName: string;
  btState: BTConnectionState;
  btOpponentName: string;
  incomingDrawOffer: boolean;
  incomingRematchOffer: boolean;
  pgn: string;

  startGame: (options: StartGameOptions) => void;
  pressSquare: (square: string) => void;
  confirmPromotion: (piece: PromotionPiece) => void;
  cancelPromotion: () => void;
  undoMove: () => void;
  resignGame: () => void;
  offerDraw: () => void;
  respondToDraw: (accept: boolean) => void;
  requestRematch: () => void;
  respondToRematch: (accept: boolean) => void;
}

const GameContext = createContext<GameContextValue | null>(null);

function triggerHaptic(type: 'move' | 'capture' | 'check' | 'end') {
  if (Platform.OS === 'web') return;
  try {
    if (type === 'move') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } else if (type === 'capture') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } else if (type === 'check') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  } catch {
    // ignore on unsupported devices
  }
}

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const chessRef = useRef(new Chess());

  const [fen, setFen] = useState(() => new Chess().fen());
  const [mode, setMode] = useState<GameMode>('local');
  const [aiDifficulty, setAiDifficulty] = useState<AIDifficulty>('medium');
  const [timeControl, setTimeControl] = useState<TimeControl>(TIME_CONTROLS[3]); // 5+0 default
  const [boardTheme, setBoardTheme] = useState<BoardTheme>(BOARD_THEMES[0]);
  const [localColor, setLocalColor] = useState<PieceColor>('w');
  const [flipped, setFlipped] = useState(false);
  const [autoFlipLocal, setAutoFlipLocal] = useState(false);

  const [moves, setMoves] = useState<MoveRecord[]>([]);
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [pendingPromotion, setPendingPromotion] =
    useState<PendingPromotion | null>(null);
  const [whiteClockMs, setWhiteClockMs] = useState(TIME_CONTROLS[3].initialMs);
  const [blackClockMs, setBlackClockMs] = useState(TIME_CONTROLS[3].initialMs);
  const [gameResult, setGameResult] = useState<GameResult | null>(null);
  const [isAIThinking, setIsAIThinking] = useState(false);

  const [btState, setBtState] = useState<BTConnectionState>(btService.getState());
  const [btOpponentName, setBtOpponentName] = useState('BT Opponent');
  const [incomingDrawOffer, setIncomingDrawOffer] = useState(false);
  const [incomingRematchOffer, setIncomingRematchOffer] = useState(false);

  const lastTickRef = useRef<number | null>(null);
  const moveSeqRef = useRef(0);

  const turn = useMemo(() => new Chess(fen).turn() as PieceColor, [fen]);

  const startGame = useCallback((options: StartGameOptions) => {
    const tc = options.timeControl ?? TIME_CONTROLS[3];
    const diff = options.aiDifficulty ?? 'medium';
    const pColor = options.playerColor ?? 'w';

    chessRef.current = new Chess();
    moveSeqRef.current = 0;
    lastTickRef.current = null;

    setMode(options.mode);
    setTimeControl(tc);
    setAiDifficulty(diff);
    setLocalColor(pColor);
    setFlipped(options.mode !== 'local' && pColor === 'b');

    setFen(chessRef.current.fen());
    setMoves([]);
    setSelectedSquare(null);
    setPendingPromotion(null);
    setWhiteClockMs(tc.initialMs);
    setBlackClockMs(tc.initialMs);
    setGameResult(null);
    setIsAIThinking(false);
    setIncomingDrawOffer(false);
    setIncomingRematchOffer(false);

    if (options.opponentName) {
      setBtOpponentName(options.opponentName);
    }
  }, []);

  const applyMoveInternal = useCallback(
    (
      from: string,
      to: string,
      promotion?: PromotionPiece,
      isRemote = false
    ): boolean => {
      if (gameResult) return false;
      const chess = chessRef.current;

      let result;
      try {
        result = chess.move({
          from: from as Square,
          to: to as Square,
          promotion,
        });
      } catch {
        return false;
      }
      if (!result) return false;

      const movedColor = result.color as PieceColor;
      const nextFen = chess.fen();

      // Apply increment after first move pair or immediately on move
      if (timeControl.initialMs > 0 && timeControl.incrementMs > 0) {
        if (movedColor === 'w') {
          setWhiteClockMs((prev) => prev + timeControl.incrementMs);
        } else {
          setBlackClockMs((prev) => prev + timeControl.incrementMs);
        }
      }

      const record: MoveRecord = {
        san: result.san,
        from: result.from,
        to: result.to,
        color: movedColor,
        piece: result.piece,
        captured: result.captured,
        promotion: result.promotion as PromotionPiece | undefined,
        flags: result.flags,
        fenAfter: nextFen,
        timestamp: Date.now(),
      };

      setMoves((prev) => [...prev, record]);
      setFen(nextFen);
      setSelectedSquare(null);
      setPendingPromotion(null);
      lastTickRef.current = Date.now();

      if (mode === 'local' && autoFlipLocal) {
        setFlipped(chess.turn() === 'b');
      }

      const endResult = evaluateGameResult(chess);
      if (endResult) {
        setGameResult(endResult);
        triggerHaptic('end');
      } else if (chess.inCheck()) {
        triggerHaptic('check');
      } else if (result.captured) {
        triggerHaptic('capture');
      } else {
        triggerHaptic('move');
      }

      // Send over Bluetooth if this was a local move in bluetooth mode
      if (mode === 'bluetooth' && !isRemote) {
        moveSeqRef.current += 1;
        const remainingClock =
          movedColor === 'w' ? whiteClockMs : blackClockMs;
        btService.send({
          t: 'move',
          from: result.from,
          to: result.to,
          promo: promotion,
          seq: moveSeqRef.current,
          clockMs: remainingClock,
        });
      }

      return true;
    },
    [
      autoFlipLocal,
      blackClockMs,
      gameResult,
      mode,
      timeControl.incrementMs,
      timeControl.initialMs,
      whiteClockMs,
    ]
  );

  // Clock ticker
  useEffect(() => {
    if (timeControl.initialMs <= 0 || gameResult || moves.length === 0) {
      lastTickRef.current = null;
      return;
    }

    lastTickRef.current = Date.now();
    const interval = setInterval(() => {
      const now = Date.now();
      const delta = lastTickRef.current ? now - lastTickRef.current : 100;
      lastTickRef.current = now;

      const activeColor = chessRef.current.turn() as PieceColor;
      if (activeColor === 'w') {
        setWhiteClockMs((prev) => {
          const next = Math.max(0, prev - delta);
          if (next === 0) {
            setGameResult({
              status: 'timeout',
              winner: 'b',
              reason: 'White ran out of time. Black wins!',
            });
            triggerHaptic('end');
          }
          return next;
        });
      } else {
        setBlackClockMs((prev) => {
          const next = Math.max(0, prev - delta);
          if (next === 0) {
            setGameResult({
              status: 'timeout',
              winner: 'w',
              reason: 'Black ran out of time. White wins!',
            });
            triggerHaptic('end');
          }
          return next;
        });
      }
    }, 100);

    return () => clearInterval(interval);
  }, [gameResult, moves.length, timeControl.initialMs]);

  // AI turn effect (also handles Simulated BT opponent replies)
  useEffect(() => {
    if (gameResult) return;

    const currentTurn = chessRef.current.turn() as PieceColor;
    const shouldBotMove =
      (mode === 'ai' && currentTurn !== localColor) ||
      (mode === 'bluetooth' &&
        btService.isSimulated() &&
        currentTurn !== localColor);

    if (!shouldBotMove) return;

    setIsAIThinking(true);
    const delay = mode === 'bluetooth' ? 650 : 280;
    const timer = setTimeout(() => {
      const diff: AIDifficulty = mode === 'bluetooth' ? 'medium' : aiDifficulty;
      const aiMove = chooseAIMove(chessRef.current.fen(), diff);
      setIsAIThinking(false);
      if (aiMove) {
        applyMoveInternal(aiMove.from, aiMove.to, aiMove.promotion, true);
      }
    }, delay);

    return () => {
      clearTimeout(timer);
      setIsAIThinking(false);
    };
  }, [aiDifficulty, applyMoveInternal, fen, gameResult, localColor, mode]);

  // Bluetooth listeners
  useEffect(() => {
    const unsubState = btService.onStateChange((next) => {
      setBtState(next);
    });

    const unsubMsg = btService.onMessage((msg: BTMessage) => {
      switch (msg.t) {
        case 'hello':
          setBtOpponentName(msg.name);
          break;
        case 'start': {
          const guestColor: PieceColor = msg.hostColor === 'w' ? 'b' : 'w';
          const tc =
            TIME_CONTROLS.find((t) => t.id === msg.timeControlId) ?? {
              id: msg.timeControlId,
              label: `${Math.round(msg.initialMs / 60000)} + ${Math.round(
                msg.incrementMs / 1000
              )}`,
              category: 'Rapid',
              initialMs: msg.initialMs,
              incrementMs: msg.incrementMs,
            };
          startGame({
            mode: 'bluetooth',
            timeControl: tc,
            playerColor: guestColor,
          });
          break;
        }
        case 'move':
          applyMoveInternal(msg.from, msg.to, msg.promo, true);
          break;
        case 'resign': {
          const winner = localColor;
          setGameResult({
            status: 'resigned',
            winner,
            reason: `${btOpponentName} resigned. You win!`,
          });
          triggerHaptic('end');
          break;
        }
        case 'draw_offer':
          setIncomingDrawOffer(true);
          break;
        case 'draw_accept':
          setGameResult({
            status: 'draw_agreement',
            winner: 'draw',
            reason: 'Draw by mutual agreement.',
          });
          triggerHaptic('end');
          break;
        case 'draw_decline':
          setIncomingDrawOffer(false);
          break;
        case 'rematch_offer':
          setIncomingRematchOffer(true);
          break;
        case 'rematch_accept':
          setIncomingRematchOffer(false);
          startGame({
            mode: 'bluetooth',
            timeControl,
            playerColor: localColor === 'w' ? 'b' : 'w',
            opponentName: btOpponentName,
          });
          break;
      }
    });

    return () => {
      unsubState();
      unsubMsg();
    };
  }, [applyMoveInternal, btOpponentName, localColor, startGame, timeControl]);

  const legalTargets = useMemo(() => {
    const set = new Set<string>();
    if (!selectedSquare || gameResult) return set;
    const board = new Chess(fen);
    const movesFromSq = board.moves({
      square: selectedSquare as Square,
      verbose: true,
    });
    for (const m of movesFromSq) {
      set.add(m.to);
    }
    return set;
  }, [selectedSquare, fen, gameResult]);

  const pressSquare = useCallback(
    (square: string) => {
      if (gameResult || isAIThinking) return;

      const chess = chessRef.current;
      const currentTurn = chess.turn() as PieceColor;

      // Enforce turn ownership in AI & Bluetooth modes
      if (mode !== 'local' && currentTurn !== localColor) {
        return;
      }

      if (selectedSquare && legalTargets.has(square)) {
        if (isPromotionMove(chess, selectedSquare, square)) {
          setPendingPromotion({ from: selectedSquare, to: square });
          return;
        }
        applyMoveInternal(selectedSquare, square);
        return;
      }

      const piece = chess.get(square as Square);
      if (piece && piece.color === currentTurn) {
        setSelectedSquare((prev) => (prev === square ? null : square));
      } else {
        setSelectedSquare(null);
      }
    },
    [
      applyMoveInternal,
      gameResult,
      isAIThinking,
      legalTargets,
      localColor,
      mode,
      selectedSquare,
    ]
  );

  const confirmPromotion = useCallback(
    (piece: PromotionPiece) => {
      if (!pendingPromotion) return;
      applyMoveInternal(pendingPromotion.from, pendingPromotion.to, piece);
    },
    [applyMoveInternal, pendingPromotion]
  );

  const cancelPromotion = useCallback(() => {
    setPendingPromotion(null);
  }, []);

  const undoMove = useCallback(() => {
    if (mode === 'bluetooth' || gameResult || moves.length === 0) return;
    const chess = chessRef.current;
    if (mode === 'ai') {
      // Undo both AI and player move if possible
      chess.undo();
      if (chess.turn() !== localColor && chess.history().length > 0) {
        chess.undo();
      }
      setMoves((prev) => prev.slice(0, chess.history().length));
    } else {
      chess.undo();
      setMoves((prev) => prev.slice(0, -1));
    }
    setFen(chess.fen());
    setSelectedSquare(null);
  }, [gameResult, localColor, mode, moves.length]);

  const resignGame = useCallback(() => {
    if (gameResult) return;
    const resigningColor =
      mode === 'local' ? (chessRef.current.turn() as PieceColor) : localColor;
    const winner: PieceColor = resigningColor === 'w' ? 'b' : 'w';
    setGameResult({
      status: 'resigned',
      winner,
      reason: `${resigningColor === 'w' ? 'White' : 'Black'} resigned.`,
    });
    triggerHaptic('end');
    if (mode === 'bluetooth') {
      btService.send({ t: 'resign' });
    }
  }, [gameResult, localColor, mode]);

  const offerDraw = useCallback(() => {
    if (gameResult) return;
    if (mode === 'bluetooth') {
      if (btService.isSimulated()) {
        setGameResult({
          status: 'draw_agreement',
          winner: 'draw',
          reason: 'Draw accepted by opponent.',
        });
      } else {
        btService.send({ t: 'draw_offer' });
      }
    } else if (mode === 'local') {
      setGameResult({
        status: 'draw_agreement',
        winner: 'draw',
        reason: 'Draw by mutual agreement.',
      });
    }
  }, [gameResult, mode]);

  const respondToDraw = useCallback(
    (accept: boolean) => {
      setIncomingDrawOffer(false);
      if (accept) {
        setGameResult({
          status: 'draw_agreement',
          winner: 'draw',
          reason: 'Draw by mutual agreement.',
        });
        btService.send({ t: 'draw_accept' });
      } else {
        btService.send({ t: 'draw_decline' });
      }
    },
    []
  );

  const requestRematch = useCallback(() => {
    if (mode === 'bluetooth') {
      if (btService.isSimulated()) {
        startGame({
          mode: 'bluetooth',
          timeControl,
          playerColor: localColor === 'w' ? 'b' : 'w',
          opponentName: btOpponentName,
        });
      } else {
        btService.send({ t: 'rematch_offer' });
      }
    } else {
      startGame({
        mode,
        timeControl,
        aiDifficulty,
        playerColor: mode === 'ai' ? (localColor === 'w' ? 'b' : 'w') : 'w',
      });
    }
  }, [aiDifficulty, btOpponentName, localColor, mode, startGame, timeControl]);

  const respondToRematch = useCallback(
    (accept: boolean) => {
      setIncomingRematchOffer(false);
      if (accept) {
        btService.send({ t: 'rematch_accept' });
        startGame({
          mode: 'bluetooth',
          timeControl,
          playerColor: localColor === 'w' ? 'b' : 'w',
          opponentName: btOpponentName,
        });
      }
    },
    [btOpponentName, localColor, startGame, timeControl]
  );

  const toggleFlip = useCallback(() => {
    setFlipped((f) => !f);
  }, []);

  const captured = useMemo(() => computeCapturedPieces(moves), [moves]);

  const lastMove = useMemo(() => {
    if (moves.length === 0) return null;
    const last = moves[moves.length - 1];
    return { from: last.from, to: last.to };
  }, [moves]);

  const checkKingSquare = useMemo(() => {
    const board = new Chess(fen);
    if (!board.inCheck()) return null;
    return findKingSquare(board, board.turn() as PieceColor);
  }, [fen]);

  const whiteName = useMemo(() => {
    if (mode === 'local') return 'White';
    if (mode === 'ai') return localColor === 'w' ? 'You' : `AI (${aiDifficulty})`;
    return localColor === 'w' ? btService.getLocalName() : btOpponentName;
  }, [aiDifficulty, btOpponentName, localColor, mode]);

  const blackName = useMemo(() => {
    if (mode === 'local') return 'Black';
    if (mode === 'ai') return localColor === 'b' ? 'You' : `AI (${aiDifficulty})`;
    return localColor === 'b' ? btService.getLocalName() : btOpponentName;
  }, [aiDifficulty, btOpponentName, localColor, mode]);

  const pgn = useMemo(
    () =>
      buildPGN(moves, {
        whiteName,
        blackName,
        result: gameResult,
        timeControlLabel: timeControl.label,
      }),
    [blackName, gameResult, moves, timeControl.label, whiteName]
  );

  return (
    <GameContext.Provider
      value={{
        fen,
        turn,
        mode,
        aiDifficulty,
        timeControl,
        boardTheme,
        setBoardTheme,
        localColor,
        flipped,
        toggleFlip,
        autoFlipLocal,
        setAutoFlipLocal,
        moves,
        captured,
        lastMove,
        checkKingSquare,
        selectedSquare,
        legalTargets,
        pendingPromotion,
        whiteClockMs,
        blackClockMs,
        gameResult,
        isAIThinking,
        whiteName,
        blackName,
        btState,
        btOpponentName,
        incomingDrawOffer,
        incomingRematchOffer,
        pgn,
        startGame,
        pressSquare,
        confirmPromotion,
        cancelPromotion,
        undoMove,
        resignGame,
        offerDraw,
        respondToDraw,
        requestRematch,
        respondToRematch,
      }}
    >
      {children}
    </GameContext.Provider>
  );
};

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return ctx;
}
