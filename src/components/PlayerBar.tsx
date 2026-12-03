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
    <View
      style={[
        styles.container,
        isActiveTurn && styles.activeContainer,
      ]}
    >
      <View style={styles.leftSection}>
        <View
          style={[
            styles.avatar,
            { backgroundColor: color === 'w' ? '#F8FAFC' : '#1E293B' },
          ]}
        >
          {badge === 'bluetooth' ? (
            <Bluetooth
              size={18}
              color={color === 'w' ? '#0284C7' : '#38BDF8'}
            />
          ) : badge === 'ai' ? (
            <Bot size={18} color={color === 'w' ? '#4F46E5' : '#A78BFA'} />
          ) : (
            <User size={18} color={color === 'w' ? '#0F172A' : '#E2E8F0'} />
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
    backgroundColor: '#171C24',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: '#252D3A',
    width: '100%',
  },
  activeContainer: {
    borderColor: '#3B82F6',
    backgroundColor: '#1B2330',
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
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#334155',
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
    color: '#F1F5F9',
    fontSize: 15,
    fontWeight: '700',
  },
  turnDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#22C55E',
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
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '700',
    marginLeft: 5,
  },
  clockBox: {
    backgroundColor: '#0F131A',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#293241',
    minWidth: 78,
    alignItems: 'center',
  },
  clockBoxActive: {
    backgroundColor: '#1E293B',
    borderColor: '#60A5FA',
  },
  clockBoxLow: {
    backgroundColor: '#450A0A',
    borderColor: '#EF4444',
  },
  clockText: {
    color: '#94A3B8',
    fontSize: 17,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  clockTextActive: {
    color: '#F8FAFC',
  },
  clockTextLow: {
    color: '#FCA5A5',
  },
});
