import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Alert,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import {
  ArrowLeft,
  RotateCw,
  Undo2,
  Flag,
  Handshake,
  ListOrdered,
  Bluetooth,
  Trophy,
  Copy,
  RefreshCw,
} from 'lucide-react-native';
import { useGame } from '../context/GameContext';
import { ChessBoard } from '../components/ChessBoard';
import { PlayerBar } from '../components/PlayerBar';
import { PromotionModal } from '../components/PromotionModal';
import { MoveHistoryModal } from '../components/MoveHistoryModal';
import { btService } from '../bluetooth/bleService';

export default function GameScreen() {
  const router = useRouter();
  const {
    fen,
    turn,
    mode,
    timeControl,
    boardTheme,
    localColor,
    flipped,
    toggleFlip,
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
    incomingDrawOffer,
    incomingRematchOffer,
    pgn,
    pressSquare,
    confirmPromotion,
    cancelPromotion,
    undoMove,
    resignGame,
    offerDraw,
    respondToDraw,
    requestRematch,
    respondToRematch,
  } = useGame();

  const [historyVisible, setHistoryVisible] = useState(false);

  const hasClock = timeControl.initialMs > 0;
  const topColor = flipped ? 'w' : 'b';
  const bottomColor = flipped ? 'b' : 'w';

  const getBadge = (color: 'w' | 'b') => {
    if (mode === 'bluetooth') {
      return color === localColor ? 'human' : 'bluetooth';
    }
    if (mode === 'ai') {
      return color === localColor ? 'human' : 'ai';
    }
    return 'human';
  };

  const handleLeave = () => {
    if (mode === 'bluetooth') {
      btService.disconnect();
    }
    router.replace('/');
  };

  const confirmResign = () => {
    Alert.alert('Resign Match', 'Are you sure you want to resign?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Resign', style: 'destructive', onPress: resignGame },
    ]);
  };

  const handleCopyPGN = async () => {
    await Clipboard.setStringAsync(pgn);
    Alert.alert('PGN Copied', 'The match PGN has been copied to your clipboard.');
  };

  const recentMoves = moves.slice(-6);

  return (
    <SafeAreaView style={styles.safe}>
      {/* Top Navigation & Status Bar */}
      <View style={styles.topNav}>
        <Pressable style={styles.iconBtn} onPress={handleLeave}>
          <ArrowLeft size={20} color="#1C1917" />
        </Pressable>

        <View style={styles.modePill}>
          {mode === 'bluetooth' && <Bluetooth size={14} color="#C79B71" />}
          <Text style={styles.modePillText}>
            {mode === 'bluetooth'
              ? btService.isSimulated()
                ? 'Bluetooth (Sim)'
                : 'Bluetooth Match'
              : mode === 'ai'
              ? 'vs Computer'
              : 'Two Players'}
          </Text>
          {hasClock && (
            <Text style={styles.tcBadge}>{timeControl.label}</Text>
          )}
        </View>

        <Pressable
          style={styles.iconBtn}
          onPress={() => setHistoryVisible(true)}
        >
          <ListOrdered size={20} color="#1C1917" />
        </Pressable>
      </View>

      {/* Incoming Bluetooth Offers */}
      {incomingDrawOffer && !gameResult && (
        <View style={styles.offerBanner}>
          <Text style={styles.offerText}>Opponent offered a draw</Text>
          <View style={styles.offerActions}>
            <Pressable
              style={styles.acceptBtn}
              onPress={() => respondToDraw(true)}
            >
              <Text style={styles.offerBtnText}>Accept</Text>
            </Pressable>
            <Pressable
              style={styles.declineBtn}
              onPress={() => respondToDraw(false)}
            >
              <Text style={styles.offerBtnText}>Decline</Text>
            </Pressable>
          </View>
        </View>
      )}

      {incomingRematchOffer && (
        <View style={styles.offerBanner}>
          <Text style={styles.offerText}>Opponent wants a rematch</Text>
          <View style={styles.offerActions}>
            <Pressable
              style={styles.acceptBtn}
              onPress={() => respondToRematch(true)}
            >
              <Text style={styles.offerBtnText}>Accept</Text>
            </Pressable>
            <Pressable
              style={styles.declineBtn}
              onPress={() => respondToRematch(false)}
            >
              <Text style={styles.offerBtnText}>Decline</Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* Main Board Area */}
      <View style={styles.boardArea}>
        <PlayerBar
          name={topColor === 'w' ? whiteName : blackName}
          color={topColor}
          isActiveTurn={!gameResult && turn === topColor}
          clockMs={topColor === 'w' ? whiteClockMs : blackClockMs}
          hasClock={hasClock}
          capturedPieces={topColor === 'w' ? captured.byWhite : captured.byBlack}
          materialAdvantage={
            topColor === 'w'
              ? Math.max(0, captured.materialDiff)
              : Math.max(0, -captured.materialDiff)
          }
          badge={getBadge(topColor)}
        />

        <ChessBoard
          fen={fen}
          theme={boardTheme}
          flipped={flipped}
          selectedSquare={selectedSquare}
          legalTargets={legalTargets}
          lastMove={lastMove}
          checkKingSquare={checkKingSquare}
          disabled={Boolean(gameResult)}
          onSquarePress={pressSquare}
        />

        <PlayerBar
          name={bottomColor === 'w' ? whiteName : blackName}
          color={bottomColor}
          isActiveTurn={!gameResult && turn === bottomColor}
          clockMs={bottomColor === 'w' ? whiteClockMs : blackClockMs}
          hasClock={hasClock}
          capturedPieces={
            bottomColor === 'w' ? captured.byWhite : captured.byBlack
          }
          materialAdvantage={
            bottomColor === 'w'
              ? Math.max(0, captured.materialDiff)
              : Math.max(0, -captured.materialDiff)
          }
          badge={getBadge(bottomColor)}
        />
      </View>

      {/* Compact Recent Move Strip */}
      <View style={styles.moveStrip}>
        {isAIThinking ? (
          <Text style={styles.thinkingText}>Computer is thinking...</Text>
        ) : recentMoves.length === 0 ? (
          <Text style={styles.thinkingText}>White to move</Text>
        ) : (
          recentMoves.map((m, idx) => (
            <View key={`${m.timestamp}-${idx}`} style={styles.moveChip}>
              <Text style={styles.moveChipText}>{m.san}</Text>
            </View>
          ))
        )}
      </View>

      {/* Bottom Action Bar */}
      <View style={styles.actionBar}>
        <Pressable style={styles.actionBtn} onPress={toggleFlip}>
          <RotateCw size={19} color="#44403C" />
          <Text style={styles.actionLabel}>Flip</Text>
        </Pressable>

        <Pressable
          style={[
            styles.actionBtn,
            (mode === 'bluetooth' || moves.length === 0 || Boolean(gameResult)) &&
              styles.actionDisabled,
          ]}
          disabled={
            mode === 'bluetooth' || moves.length === 0 || Boolean(gameResult)
          }
          onPress={undoMove}
        >
          <Undo2 size={19} color="#44403C" />
          <Text style={styles.actionLabel}>Undo</Text>
        </Pressable>

        <Pressable
          style={[
            styles.actionBtn,
            (mode === 'ai' || Boolean(gameResult)) && styles.actionDisabled,
          ]}
          disabled={mode === 'ai' || Boolean(gameResult)}
          onPress={offerDraw}
        >
          <Handshake size={19} color="#44403C" />
          <Text style={styles.actionLabel}>Draw</Text>
        </Pressable>

        <Pressable
          style={[styles.actionBtn, Boolean(gameResult) && styles.actionDisabled]}
          disabled={Boolean(gameResult)}
          onPress={confirmResign}
        >
          <Flag size={19} color="#DC2626" />
          <Text style={[styles.actionLabel, { color: '#DC2626' }]}>Resign</Text>
        </Pressable>
      </View>

      <PromotionModal
        visible={Boolean(pendingPromotion)}
        color={turn}
        onSelect={confirmPromotion}
        onCancel={cancelPromotion}
      />

      <MoveHistoryModal
        visible={historyVisible}
        moves={moves}
        pgn={pgn}
        onClose={() => setHistoryVisible(false)}
      />

      {/* Game Over Modal */}
      <Modal visible={Boolean(gameResult)} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.resultCard}>
            <View style={styles.trophyCircle}>
              <Trophy size={30} color="#C79B71" />
            </View>
            <Text style={styles.resultTitle}>
              {gameResult?.winner === 'draw'
                ? 'Draw'
                : gameResult?.winner === 'w'
                ? 'White Wins!'
                : 'Black Wins!'}
            </Text>
            <Text style={styles.resultReason}>{gameResult?.reason}</Text>

            <View style={styles.resultButtons}>
              <Pressable style={styles.rematchBtn} onPress={requestRematch}>
                <RefreshCw size={17} color="#FFFFFF" />
                <Text style={styles.rematchText}>REMATCH</Text>
              </Pressable>

              <Pressable style={styles.pgnBtn} onPress={handleCopyPGN}>
                <Copy size={17} color="#1C1917" />
                <Text style={styles.pgnText}>Copy PGN</Text>
              </Pressable>

              <Pressable style={styles.menuBtn} onPress={handleLeave}>
                <Text style={styles.menuText}>Back to Match Menu</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#FBF9F6',
    paddingHorizontal: 12,
    justifyContent: 'space-between',
  },
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#EFECE6',
  },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#EFECE6',
  },
  modePillText: {
    color: '#1C1917',
    fontSize: 13.5,
    fontWeight: '700',
  },
  tcBadge: {
    color: '#C79B71',
    fontSize: 12.5,
    fontWeight: '700',
  },
  offerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F5EFE8',
    borderColor: '#C79B71',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 4,
  },
  offerText: {
    color: '#1C1917',
    fontSize: 13,
    fontWeight: '600',
  },
  offerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  acceptBtn: {
    backgroundColor: '#16A34A',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  declineBtn: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  offerBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  boardArea: {
    alignItems: 'center',
    gap: 10,
  },
  moveStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 28,
  },
  thinkingText: {
    color: '#78716C',
    fontSize: 12.5,
    fontWeight: '600',
  },
  moveChip: {
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#EFECE6',
  },
  moveChipText: {
    color: '#44403C',
    fontSize: 12,
    fontWeight: '600',
  },
  actionBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingVertical: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#EFECE6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  actionBtn: {
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 14,
  },
  actionDisabled: {
    opacity: 0.35,
  },
  actionLabel: {
    color: '#44403C',
    fontSize: 11.5,
    fontWeight: '600',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(28, 25, 23, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  resultCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    width: '100%',
    maxWidth: 340,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EFECE6',
  },
  trophyCircle: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: '#F5EFE8',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  resultTitle: {
    color: '#1C1917',
    fontSize: 22,
    fontWeight: '800',
  },
  resultReason: {
    color: '#78716C',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 20,
  },
  resultButtons: {
    width: '100%',
    gap: 10,
  },
  rematchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#C79B71',
    paddingVertical: 14,
    borderRadius: 999,
  },
  rematchText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  pgnBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#F7F5F2',
    paddingVertical: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E7E5E4',
  },
  pgnText: {
    color: '#1C1917',
    fontSize: 14.5,
    fontWeight: '700',
  },
  menuBtn: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  menuText: {
    color: '#78716C',
    fontSize: 14,
    fontWeight: '600',
  },
});
