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
  Clock,
  Globe,
  Timer,
  Palette,
  Grid2x2,
  Bot,
  Users,
  SlidersHorizontal,
} from 'lucide-react-native';
import { AIDifficulty, PieceColor, TimeControl } from '../types/chess';
import { BOARD_THEMES, TIME_CONTROLS } from '../utils/timeControl';
import { useGame } from '../context/GameContext';
import { OutlineKingIcon } from '../components/OutlineKingIcon';

type HomeTab = 'bluetooth' | 'computer' | 'local' | 'themes';

interface MatchPreset {
  key: string;
  title: string;
  subtitle: string;
  bg: string;
  timeControl: TimeControl;
  badgeType: 'globe' | 'timer' | 'clock' | 'ten';
}

const MATCH_PRESETS: MatchPreset[] = [
  {
    key: 'classic',
    title: 'CLASSIC',
    subtitle: 'Untimed match',
    bg: '#C79B71',
    timeControl: TIME_CONTROLS[0],
    badgeType: 'globe',
  },
  {
    key: 'blitz_3',
    title: 'BLITZ',
    subtitle: '3 min + 2 sec',
    bg: '#1A1715',
    timeControl: TIME_CONTROLS[2],
    badgeType: 'timer',
  },
  {
    key: 'blitz_5',
    title: 'BLITZ 5',
    subtitle: '5 minutes per side',
    bg: '#603A20',
    timeControl: TIME_CONTROLS[3],
    badgeType: 'clock',
  },
  {
    key: 'rapid_10',
    title: 'RAPID 10',
    subtitle: '10 minutes per match',
    bg: '#4C4021',
    timeControl: TIME_CONTROLS[4],
    badgeType: 'ten',
  },
];

export default function HomeScreen() {
  const router = useRouter();
  const { startGame, boardTheme, setBoardTheme } = useGame();

  const [activeTab, setActiveTab] = useState<HomeTab>('bluetooth');
  const [selectedPreset, setSelectedPreset] = useState<MatchPreset>(
    MATCH_PRESETS[0]
  );
  const [aiDifficulty, setAiDifficulty] = useState<AIDifficulty>('medium');
  const [playerColor, setPlayerColor] = useState<'w' | 'b' | 'random'>('w');

  const resolveColor = (): PieceColor => {
    if (playerColor === 'random') {
      return Math.random() < 0.5 ? 'w' : 'b';
    }
    return playerColor;
  };

  const handlePlay = () => {
    if (activeTab === 'bluetooth') {
      router.push({
        pathname: '/bluetooth',
        params: { timeControlId: selectedPreset.timeControl.id },
      });
      return;
    }

    if (activeTab === 'computer') {
      startGame({
        mode: 'ai',
        timeControl: selectedPreset.timeControl,
        aiDifficulty,
        playerColor: resolveColor(),
      });
      router.push('/game');
      return;
    }

    startGame({
      mode: 'local',
      timeControl: selectedPreset.timeControl,
      playerColor: 'w',
    });
    router.push('/game');
  };

  const subtitleText =
    activeTab === 'bluetooth'
      ? 'Match with Nearby Players via Bluetooth'
      : activeTab === 'computer'
      ? 'Challenge the Built-in Chess Engine'
      : activeTab === 'local'
      ? 'Two Players on the Same Device'
      : 'Choose Your Board Style';

  const renderCardBadge = (badgeType: MatchPreset['badgeType']) => {
    const iconColor = 'rgba(255,255,255,0.85)';
    switch (badgeType) {
      case 'globe':
        return activeTab === 'bluetooth' ? (
          <Bluetooth size={20} color={iconColor} />
        ) : (
          <Globe size={20} color={iconColor} />
        );
      case 'timer':
        return <Timer size={20} color={iconColor} />;
      case 'clock':
        return <Clock size={20} color={iconColor} />;
      case 'ten':
        return <Text style={styles.badgeNumber}>10</Text>;
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Top Header */}
      <View style={styles.header}>
        <Pressable
          style={styles.headerIconBtn}
          onPress={() => router.push('/bluetooth')}
        >
          <Bluetooth size={21} color="#1C1917" />
        </Pressable>
        <Text style={styles.headerTitle}>Match</Text>
        <Pressable
          style={styles.headerIconBtn}
          onPress={() => setActiveTab('themes')}
        >
          <SlidersHorizontal size={20} color="#1C1917" />
        </Pressable>
      </View>

      {/* Horizontal Mode Pills */}
      <View style={styles.pillsWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillsRow}
        >
          {(
            [
              { key: 'bluetooth', label: 'Bluetooth' },
              { key: 'computer', label: 'Computer' },
              { key: 'local', label: 'Two Players' },
              { key: 'themes', label: 'Themes' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                style={[styles.pill, active && styles.pillActive]}
                onPress={() => setActiveTab(tab.key)}
              >
                <Text
                  style={[styles.pillText, active && styles.pillTextActive]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.subtitle}>{subtitleText}</Text>

        {activeTab === 'themes' ? (
          <View style={styles.themesGrid}>
            {BOARD_THEMES.map((theme) => {
              const active = theme.id === boardTheme.id;
              return (
                <Pressable
                  key={theme.id}
                  style={[
                    styles.themeCard,
                    active && styles.themeCardActive,
                  ]}
                  onPress={() => setBoardTheme(theme)}
                >
                  <View style={styles.themeBoardPreview}>
                    <View style={styles.themeRowPreview}>
                      <View
                        style={[
                          styles.themeSquare,
                          { backgroundColor: theme.lightSquare },
                        ]}
                      />
                      <View
                        style={[
                          styles.themeSquare,
                          { backgroundColor: theme.darkSquare },
                        ]}
                      />
                    </View>
                    <View style={styles.themeRowPreview}>
                      <View
                        style={[
                          styles.themeSquare,
                          { backgroundColor: theme.darkSquare },
                        ]}
                      />
                      <View
                        style={[
                          styles.themeSquare,
                          { backgroundColor: theme.lightSquare },
                        ]}
                      />
                    </View>
                  </View>
                  <Text style={styles.themeName}>{theme.name}</Text>
                  <Text style={styles.themeStatus}>
                    {active ? 'Active Theme' : 'Tap to Select'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <>
            {/* 2x2 Match Grid inspired by reference */}
            <View style={styles.grid}>
              {MATCH_PRESETS.map((preset) => {
                const isSelected = selectedPreset.key === preset.key;
                return (
                  <Pressable
                    key={preset.key}
                    style={({ pressed }) => [
                      styles.gridCard,
                      { backgroundColor: preset.bg },
                      isSelected && styles.gridCardSelected,
                      pressed && styles.cardPressed,
                    ]}
                    onPress={() => setSelectedPreset(preset)}
                  >
                    <View style={styles.cardTopRow}>
                      <OutlineKingIcon size={58} color="#FFFFFF" />
                      <View style={styles.cardBadge}>
                        {renderCardBadge(preset.badgeType)}
                      </View>
                    </View>

                    <View style={styles.cardBottom}>
                      <Text style={styles.cardTitle}>{preset.title}</Text>
                      <Text style={styles.cardSubtitle}>{preset.subtitle}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            {/* AI Options when Computer tab is active */}
            {activeTab === 'computer' && (
              <View style={styles.aiOptionsCard}>
                <View style={styles.aiRow}>
                  <Text style={styles.aiLabel}>Difficulty</Text>
                  <View style={styles.aiPillGroup}>
                    {(['easy', 'medium', 'hard'] as AIDifficulty[]).map((d) => {
                      const active = aiDifficulty === d;
                      return (
                        <Pressable
                          key={d}
                          style={[
                            styles.miniPill,
                            active && styles.miniPillActive,
                          ]}
                          onPress={() => setAiDifficulty(d)}
                        >
                          <Text
                            style={[
                              styles.miniPillText,
                              active && styles.miniPillTextActive,
                            ]}
                          >
                            {d.charAt(0).toUpperCase() + d.slice(1)}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.aiRow}>
                  <Text style={styles.aiLabel}>Play As</Text>
                  <View style={styles.aiPillGroup}>
                    {(
                      [
                        { key: 'w', label: 'White' },
                        { key: 'random', label: 'Random' },
                        { key: 'b', label: 'Black' },
                      ] as const
                    ).map((c) => {
                      const active = playerColor === c.key;
                      return (
                        <Pressable
                          key={c.key}
                          style={[
                            styles.miniPill,
                            active && styles.miniPillActive,
                          ]}
                          onPress={() => setPlayerColor(c.key)}
                        >
                          <Text
                            style={[
                              styles.miniPillText,
                              active && styles.miniPillTextActive,
                            ]}
                          >
                            {c.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              </View>
            )}
          </>
        )}

        {/* Primary Pill PLAY Button */}
        <Pressable
          style={({ pressed }) => [
            styles.playBtn,
            pressed && styles.playBtnPressed,
          ]}
          onPress={handlePlay}
        >
          <Text style={styles.playBtnText}>
            {activeTab === 'bluetooth' ? 'FIND OPPONENT' : 'PLAY'}
          </Text>
        </Pressable>
      </ScrollView>

      {/* Bottom Navigation Bar */}
      <View style={styles.bottomNav}>
        <Pressable
          style={styles.navItem}
          onPress={() => setActiveTab('bluetooth')}
        >
          <Grid2x2
            size={22}
            color={activeTab === 'bluetooth' ? '#C79B71' : '#A8A29E'}
          />
        </Pressable>
        <Pressable
          style={styles.navItem}
          onPress={() => setActiveTab('computer')}
        >
          <Bot
            size={22}
            color={activeTab === 'computer' ? '#C79B71' : '#A8A29E'}
          />
        </Pressable>
        <Pressable
          style={styles.navItem}
          onPress={() => setActiveTab('local')}
        >
          <Users
            size={22}
            color={activeTab === 'local' ? '#C79B71' : '#A8A29E'}
          />
        </Pressable>
        <Pressable
          style={styles.navItem}
          onPress={() => setActiveTab('themes')}
        >
          <Palette
            size={22}
            color={activeTab === 'themes' ? '#C79B71' : '#A8A29E'}
          />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#FBF9F6',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  headerIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: '#1C1917',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  pillsWrapper: {
    marginTop: 4,
  },
  pillsRow: {
    paddingHorizontal: 18,
    gap: 10,
    paddingVertical: 4,
  },
  pill: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#EFECE6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  pillActive: {
    backgroundColor: '#C79B71',
    borderColor: '#C79B71',
  },
  pillText: {
    color: '#78716C',
    fontSize: 13.5,
    fontWeight: '600',
  },
  pillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 24,
    gap: 18,
  },
  subtitle: {
    color: '#57534E',
    fontSize: 14.5,
    fontWeight: '500',
    letterSpacing: 0.1,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  gridCard: {
    width: '48%',
    aspectRatio: 0.9,
    borderRadius: 22,
    padding: 16,
    justifyContent: 'space-between',
    borderWidth: 3,
    borderColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  gridCardSelected: {
    borderColor: '#1C1917',
    transform: [{ scale: 1.01 }],
  },
  cardPressed: {
    opacity: 0.92,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardBadge: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeNumber: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 15,
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
  cardBottom: {
    gap: 3,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  cardSubtitle: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 11.5,
    fontWeight: '500',
  },
  aiOptionsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#EFECE6',
    gap: 10,
  },
  aiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  aiLabel: {
    color: '#44403C',
    fontSize: 13.5,
    fontWeight: '600',
  },
  aiPillGroup: {
    flexDirection: 'row',
    gap: 6,
  },
  miniPill: {
    backgroundColor: '#F5F2ED',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  miniPillActive: {
    backgroundColor: '#1A1715',
  },
  miniPillText: {
    color: '#78716C',
    fontSize: 12,
    fontWeight: '600',
  },
  miniPillTextActive: {
    color: '#FFFFFF',
  },
  themesGrid: {
    gap: 12,
  },
  themeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 2,
    borderColor: '#EFECE6',
    gap: 14,
  },
  themeCardActive: {
    borderColor: '#C79B71',
  },
  themeBoardPreview: {
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#D6D3D1',
  },
  themeRowPreview: {
    flexDirection: 'row',
  },
  themeSquare: {
    width: 24,
    height: 24,
  },
  themeName: {
    color: '#1C1917',
    fontSize: 15.5,
    fontWeight: '700',
    flex: 1,
  },
  themeStatus: {
    color: '#A8A29E',
    fontSize: 12,
    fontWeight: '600',
  },
  playBtn: {
    backgroundColor: '#C79B71',
    borderRadius: 999,
    paddingVertical: 15,
    alignItems: 'center',
    shadowColor: '#C79B71',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
    marginTop: 4,
  },
  playBtnPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  playBtnText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '800',
    letterSpacing: 1.6,
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EFECE6',
    paddingVertical: 10,
    paddingBottom: 16,
    justifyContent: 'space-around',
  },
  navItem: {
    paddingHorizontal: 18,
    paddingVertical: 6,
  },
});
