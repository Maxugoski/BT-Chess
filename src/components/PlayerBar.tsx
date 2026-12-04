import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Bluetooth, Bot, User } from 'lucide-react-native';
import { PieceColor, PieceType } from '../types/chess';
import { formatClock } from '../utils/timeControl';
import { ChessPiece } from './ChessPiece';

interface PlayerBarProps {
  name: string;
  color: PieceColor;
  isActiveTurn: boolean;
  clockMs: number;
  hasClock: boolean;
  capturedPieces: PieceType[];
  materialAdvantage: number;
  badge?: 'human' | 'ai' | 'bluetooth';
}

export const PlayerBar: React.FC<PlayerBarProps> = ({
  name,
  color,
  isActiveTurn,
  clockMs,
  hasClock,
  capturedPieces,
  materialAdvantage,
  badge = 'human',
}) => {
  const isLowTime = hasClock && clockMs > 0 && clockMs <= 15_000;
  const capturedColor: PieceColor = color === 'w' ? 'b' : 'w';

  return (
    <View style={[styles.container, isActiveTurn && styles.activeContainer]}>
      <View style={styles.leftSection}>
        <View
          style={[
            styles.avatar,
            { backgroundColor: color === 'w' ? '#F7F5F2' : '#1A1715' },
          ]}
        >
          {badge === 'bluetooth' ? (
            <Bluetooth
              size={18}
              color={color === 'w' ? '#C79B71' : '#FFFFFF'}
            />
          ) : badge === 'ai' ? (
            <Bot size={18} color={color === 'w' ? '#603A20' : '#FFFFFF'} />
          ) : (
            <User size={18} color={color === 'w' ? '#1C1917' : '#FFFFFF'} />
          )}
        </View>

        <View style={styles.info}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>
              {name}
            </Text>
            {isActiveTurn && <View style={styles.turnDot} />}
          </View>

          <View style={styles.capturedRow}>
            {capturedPieces.slice(0, 12).map((p, idx) => (
              <View key={`${p}-${idx}`} style={styles.capturedIcon}>
                <ChessPiece type={p} color={capturedColor} size={15} />
              </View>
            ))}
            {materialAdvantage > 0 && (
              <Text style={styles.advantage}>+{materialAdvantage}</Text>
            )}
          </View>
        </View>
      </View>

      {hasClock && (
        <View
          style={[
            styles.clockBox,
            isActiveTurn && styles.clockBoxActive,
            isLowTime && isActiveTurn && styles.clockBoxLow,
          ]}
        >
          <Text
            style={[
              styles.clockText,
              isActiveTurn && styles.clockTextActive,
              isLowTime && isActiveTurn && styles.clockTextLow,
            ]}
          >
            {formatClock(clockMs)}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1.5,
    borderColor: '#EFECE6',
    width: '100%',
  },
  activeContainer: {
    borderColor: '#C79B71',
    backgroundColor: '#FFFDFB',
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E7E5E4',
  },
  info: {
    marginLeft: 10,
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  name: {
    color: '#1C1917',
    fontSize: 15,
    fontWeight: '700',
  },
  turnDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#C79B71',
  },
  capturedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: 3,
    minHeight: 16,
  },
  capturedIcon: {
    marginRight: -2,
  },
  advantage: {
    color: '#78716C',
    fontSize: 11,
    fontWeight: '700',
    marginLeft: 5,
  },
  clockBox: {
    backgroundColor: '#F5F2ED',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    minWidth: 78,
    alignItems: 'center',
  },
  clockBoxActive: {
    backgroundColor: '#1A1715',
  },
  clockBoxLow: {
    backgroundColor: '#DC2626',
  },
  clockText: {
    color: '#78716C',
    fontSize: 17,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  clockTextActive: {
    color: '#FFFFFF',
  },
  clockTextLow: {
    color: '#FFFFFF',
  },
});
