import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Copy, Check, X } from 'lucide-react-native';
import { MoveRecord } from '../types/chess';

interface MoveHistoryModalProps {
  visible: boolean;
  moves: MoveRecord[];
  pgn: string;
  onClose: () => void;
}

export const MoveHistoryModal: React.FC<MoveHistoryModalProps> = ({
  visible,
  moves,
  pgn,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyPGN = async () => {
    await Clipboard.setStringAsync(pgn);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const pairs: { num: number; w?: MoveRecord; b?: MoveRecord }[] = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push({
      num: Math.floor(i / 2) + 1,
      w: moves[i],
      b: moves[i + 1],
    });
  }

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Move History & PGN</Text>
            <View style={styles.headerActions}>
              <Pressable style={styles.copyBtn} onPress={handleCopyPGN}>
                {copied ? (
                  <Check size={16} color="#22C55E" />
                ) : (
                  <Copy size={16} color="#E2E8F0" />
                )}
                <Text style={styles.copyText}>
                  {copied ? 'Copied' : 'Copy PGN'}
                </Text>
              </Pressable>
              <Pressable style={styles.closeBtn} onPress={onClose}>
                <X size={20} color="#94A3B8" />
              </Pressable>
            </View>
          </View>

          <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
            {pairs.length === 0 ? (
              <Text style={styles.emptyText}>No moves played yet.</Text>
            ) : (
              pairs.map((pair) => (
                <View key={pair.num} style={styles.moveRow}>
                  <Text style={styles.moveNum}>{pair.num}.</Text>
                  <Text style={styles.moveSan}>{pair.w?.san ?? ''}</Text>
                  <Text style={styles.moveSan}>{pair.b?.san ?? ''}</Text>
                </View>
              ))
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#161B22',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '72%',
    borderTopWidth: 1,
    borderColor: '#2B3442',
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#252D3A',
  },
  title: {
    color: '#F8FAFC',
    fontSize: 17,
    fontWeight: '700',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#232C3B',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#374357',
  },
  copyText: {
    color: '#E2E8F0',
    fontSize: 13,
    fontWeight: '600',
  },
  closeBtn: {
    padding: 4,
  },
  list: {
    paddingHorizontal: 18,
  },
  listContent: {
    paddingVertical: 12,
  },
  emptyText: {
    color: '#64748B',
    textAlign: 'center',
    paddingVertical: 28,
    fontSize: 14,
  },
  moveRow: {
    flexDirection: 'row',
    paddingVertical: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#242C38',
  },
  moveNum: {
    color: '#64748B',
    width: 42,
    fontSize: 14,
    fontWeight: '600',
  },
  moveSan: {
    color: '#F1F5F9',
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
});
