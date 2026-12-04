import React from 'react';
import { Modal, View, Text, Pressable, StyleSheet } from 'react-native';
import { PieceColor, PromotionPiece } from '../types/chess';
import { ChessPiece } from './ChessPiece';

interface PromotionModalProps {
  visible: boolean;
  color: PieceColor;
  onSelect: (piece: PromotionPiece) => void;
  onCancel: () => void;
}

const OPTIONS: { type: PromotionPiece; label: string }[] = [
  { type: 'q', label: 'Queen' },
  { type: 'r', label: 'Rook' },
  { type: 'b', label: 'Bishop' },
  { type: 'n', label: 'Knight' },
];

export const PromotionModal: React.FC<PromotionModalProps> = ({
  visible,
  color,
  onSelect,
  onCancel,
}) => {
  return (
    <Modal visible={visible} transparent animationType="fade">
      <Pressable style={styles.backdrop} onPress={onCancel}>
        <View style={styles.card}>
          <Text style={styles.title}>Promote Pawn</Text>
          <View style={styles.row}>
            {OPTIONS.map((opt) => (
              <Pressable
                key={opt.type}
                style={({ pressed }) => [
                  styles.option,
                  pressed && styles.optionPressed,
                ]}
                onPress={() => onSelect(opt.type)}
              >
                <ChessPiece type={opt.type} color={color} size={46} />
                <Text style={styles.optionLabel}>{opt.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(28, 25, 23, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: '#EFECE6',
    width: '100%',
    maxWidth: 340,
  },
  title: {
    color: '#1C1917',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  option: {
    flex: 1,
    backgroundColor: '#F7F5F2',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E7E5E4',
  },
  optionPressed: {
    backgroundColor: '#EFECE6',
  },
  optionLabel: {
    color: '#44403C',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
});
