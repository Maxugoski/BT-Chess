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
            <Text style={styles.title}>Move History &amp; PGN</Text>
            <View style={styles.headerActions}>
              <Pressable style={styles.copyBtn} onPress={handleCopyPGN}>
                {copied ? (
                  <Check size={16} color="#16A34A" />
                ) : (
                  <Copy size={16} color="#1C1917" />
                )}
                <Text style={styles.copyText}>
                  {copied ? 'Copied' : 'Copy PGN'}
                </Text>
              </Pressable>
              <Pressable style={styles.closeBtn} onPress={onClose}>
                <X size={20} color="#78716C" />
              </Pressable>
            </View>
          </View>

          <ScrollView
            style={styles.list}
            contentContainerStyle={styles.listContent}
          >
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
    backgroundColor: 'rgba(28, 25, 23, 0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '72%',
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#EFECE6',
  },
  title: {
    color: '#1C1917',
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
    backgroundColor: '#F7F5F2',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E7E5E4',
  },
  copyText: {
    color: '#1C1917',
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
    color: '#A8A29E',
    textAlign: 'center',
    paddingVertical: 28,
    fontSize: 14,
  },
  moveRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#EFECE6',
  },
  moveNum: {
    color: '#A8A29E',
    width: 42,
    fontSize: 14,
    fontWeight: '600',
  },
  moveSan: {
    color: '#1C1917',
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
});
