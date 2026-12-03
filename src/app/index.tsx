import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  Bluetooth,
  Bot,
  Users,
  Clock,
  Palette,
  Crown,
  ChevronRight,
} from 'lucide-react-native';
import { AIDifficulty, PieceColor, TimeControl } from '../types/chess';
import { BOARD_THEMES, TIME_CONTROLS } from '../utils/timeControl';
import { useGame } from '../context/GameContext';

export default function HomeScreen() {
  const router = useRouter();
  const { startGame, boardTheme, setBoardTheme } = useGame();

  const [selectedTime, setSelectedTime] = useState<TimeControl>(TIME_CONTROLS[3]);
  const [aiDifficulty, setAiDifficulty] = useState<AIDifficulty>('medium');
  const [playerColor, setPlayerColor] = useState<'w' | 'b' | 'random'>('w');

  const resolveColor = (): PieceColor => {
    if (playerColor === 'random') {
      return Math.random() < 0.5 ? 'w' : 'b';
    }
    return playerColor;
  };

  const handleStartAI = () => {
    startGame({
      mode: 'ai',
      timeControl: selectedTime,
      aiDifficulty,
      playerColor: resolveColor(),
    });
    router.push('/game');
  };

  const handleStartLocal = () => {
    startGame({
      mode: 'local',
      timeControl: selectedTime,
      playerColor: 'w',
    });
    router.push('/game');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.hero}>
          <View style={styles.logoBadge}>
            <Crown size={28} color="#38BDF8" />
          </View>
          <View>
            <Text style={styles.title}>BT-Chess</Text>
            <Text style={styles.subtitle}>
              Offline Bluetooth Multiplayer &amp; Classic Chess
            </Text>
          </View>
        </View>

        {/* Primary Bluetooth Mode Card */}
        <Pressable
          style={({ pressed }) => [
            styles.btCard,
            pressed && styles.cardPressed,
          ]}
          onPress={() => router.push('/bluetooth')}
        >
          <View style={styles.btIconWrap}>
            <Bluetooth size={26} color="#FFFFFF" />
          </View>
          <View style={styles.btTextWrap}>
            <Text style={styles.btTitle}>Bluetooth Multiplayer</Text>
            <Text style={styles.btDesc}>
              Host or join a nearby 2-player match over BLE — no internet needed
            </Text>
          </View>
          <ChevronRight size={22} color="#BAE6FD" />
        </Pressable>

        {/* Time Control Selector */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Clock size={16} color="#94A3B8" />
            <Text style={styles.sectionTitle}>Time Control</Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            {TIME_CONTROLS.map((tc) => {
              const active = tc.id === selectedTime.id;
              return (
                <Pressable
                  key={tc.id}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setSelectedTime(tc)}
                >
                  <Text
                    style={[styles.chipLabel, active && styles.chipLabelActive]}
                  >
                    {tc.label}
                  </Text>
                  <Text style={styles.chipSub}>{tc.category}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Play vs AI Card */}
        <View style={styles.modeCard}>
          <View style={styles.modeHeader}>
            <View style={[styles.modeIcon, { backgroundColor: '#312E81' }]}>
              <Bot size={22} color="#A5B4FC" />
            </View>
            <View style={styles.modeTitleWrap}>
              <Text style={styles.modeTitle}>Play vs AI Bot</Text>
              <Text style={styles.modeDesc}>
                Minimax engine with alpha-beta pruning
              </Text>
            </View>
          </View>

          <View style={styles.segmentedRow}>
            {(['easy', 'medium', 'hard'] as AIDifficulty[]).map((diff) => {
              const active = aiDifficulty === diff;
              return (
                <Pressable
                  key={diff}
                  style={[styles.segBtn, active && styles.segBtnActive]}
                  onPress={() => setAiDifficulty(diff)}
                >
                  <Text
                    style={[styles.segText, active && styles.segTextActive]}
                  >
                    {diff.charAt(0).toUpperCase() + diff.slice(1)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.segmentedRow}>
            {(
              [
                { key: 'w', label: 'White' },
                { key: 'random', label: 'Random' },
                { key: 'b', label: 'Black' },
              ] as const
            ).map((opt) => {
              const active = playerColor === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  style={[styles.segBtn, active && styles.segBtnActive]}
                  onPress={() => setPlayerColor(opt.key)}
                >
                  <Text
                    style={[styles.segText, active && styles.segTextActive]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.primaryBtn,
              pressed && styles.btnPressed,
            ]}
            onPress={handleStartAI}
          >
            <Text style={styles.primaryBtnText}>Start AI Match</Text>
          </Pressable>
        </View>

        {/* Local Pass & Play */}
        <Pressable
          style={({ pressed }) => [
            styles.localCard,
            pressed && styles.cardPressed,
          ]}
          onPress={handleStartLocal}
        >
          <View style={[styles.modeIcon, { backgroundColor: '#14532D' }]}>
            <Users size={22} color="#86EFAC" />
          </View>
          <View style={styles.modeTitleWrap}>
            <Text style={styles.modeTitle}>Local Pass &amp; Play</Text>
            <Text style={styles.modeDesc}>
              Two players on the same device
            </Text>
          </View>
          <ChevronRight size={20} color="#64748B" />
        </Pressable>

        {/* Board Theme */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Palette size={16} color="#94A3B8" />
            <Text style={styles.sectionTitle}>Board Theme</Text>
          </View>
          <View style={styles.themeRow}>
            {BOARD_THEMES.map((theme) => {
              const active = theme.id === boardTheme.id;
              return (
                <Pressable
                  key={theme.id}
                  style={[styles.themeCard, active && styles.themeCardActive]}
                  onPress={() => setBoardTheme(theme)}
                >
                  <View style={styles.themePreview}>
                    <View
                      style={[
                        styles.themeSwatch,
                        { backgroundColor: theme.lightSquare },
                      ]}
                    />
                    <View
                      style={[
                        styles.themeSwatch,
                        { backgroundColor: theme.darkSquare },
                      ]}
                    />
                  </View>
                  <Text style={styles.themeName}>{theme.name}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#0E1218',
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 18,
    paddingBottom: 36,
    gap: 18,
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 6,
  },
  logoBadge: {
    width: 52,
    height: 52,
    borderRadius: 15,
    backgroundColor: '#162233',
    borderWidth: 1,
    borderColor: '#1E3A5F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: '#F8FAFC',
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  subtitle: {
    color: '#94A3B8',
    fontSize: 13,
    marginTop: 2,
  },
  btCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0369A1',
    borderRadius: 16,
    padding: 16,
    gap: 14,
    borderWidth: 1,
    borderColor: '#38BDF8',
  },
  cardPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  btIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btTextWrap: {
    flex: 1,
  },
  btTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  btDesc: {
    color: '#E0F2FE',
    fontSize: 12.5,
    marginTop: 3,
    lineHeight: 17,
  },
  section: {
    gap: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  sectionTitle: {
    color: '#CBD5E1',
    fontSize: 14,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  chipRow: {
    gap: 8,
    paddingRight: 8,
  },
  chip: {
    backgroundColor: '#171D26',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#27303F',
    alignItems: 'center',
    minWidth: 78,
  },
  chipActive: {
    backgroundColor: '#1E293B',
    borderColor: '#38BDF8',
  },
  chipLabel: {
    color: '#E2E8F0',
    fontSize: 15,
    fontWeight: '700',
  },
  chipLabelActive: {
    color: '#38BDF8',
  },
  chipSub: {
    color: '#64748B',
    fontSize: 11,
    marginTop: 2,
  },
  modeCard: {
    backgroundColor: '#161C24',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#252E3D',
    gap: 12,
  },
  localCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#161C24',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#252E3D',
    gap: 12,
  },
  modeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  modeIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeTitleWrap: {
    flex: 1,
  },
  modeTitle: {
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: '700',
  },
  modeDesc: {
    color: '#94A3B8',
    fontSize: 12.5,
    marginTop: 2,
  },
  segmentedRow: {
    flexDirection: 'row',
    backgroundColor: '#0E1218',
    borderRadius: 10,
    padding: 4,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  segBtnActive: {
    backgroundColor: '#273244',
  },
  segText: {
    color: '#64748B',
    fontSize: 13,
    fontWeight: '600',
  },
  segTextActive: {
    color: '#F8FAFC',
    fontWeight: '700',
  },
  primaryBtn: {
    backgroundColor: '#4F46E5',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  btnPressed: {
    opacity: 0.85,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  themeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  themeCard: {
    flex: 1,
    backgroundColor: '#161C24',
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#252E3D',
    gap: 8,
  },
  themeCardActive: {
    borderColor: '#38BDF8',
    backgroundColor: '#1B2533',
  },
  themePreview: {
    flexDirection: 'row',
    borderRadius: 6,
    overflow: 'hidden',
  },
  themeSwatch: {
    width: 24,
    height: 24,
  },
  themeName: {
    color: '#CBD5E1',
    fontSize: 11.5,
    fontWeight: '600',
    textAlign: 'center',
  },
});
