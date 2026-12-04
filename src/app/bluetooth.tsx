import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Bluetooth,
  Radio,
  Search,
  Signal,
  Sparkles,
  AlertCircle,
} from 'lucide-react-native';
import {
  btService,
  BTConnectionState,
  DiscoveredPeer,
} from '../bluetooth/bleService';
import { TIME_CONTROLS } from '../utils/timeControl';
import { PieceColor, TimeControl } from '../types/chess';
import { useGame } from '../context/GameContext';

export default function BluetoothLobbyScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ timeControlId?: string }>();
  const { startGame } = useGame();

  const initialTC =
    TIME_CONTROLS.find((t) => t.id === params.timeControlId) ?? TIME_CONTROLS[3];

  const [tab, setTab] = useState<'join' | 'host'>('join');
  const [playerName, setPlayerName] = useState(btService.getLocalName());
  const [selectedTime, setSelectedTime] = useState<TimeControl>(initialTC);
  const [hostColor, setHostColor] = useState<PieceColor>('w');

  const [btState, setBtState] = useState<BTConnectionState>(btService.getState());
  const [statusDetail, setStatusDetail] = useState<string>('');
  const [peers, setPeers] = useState<DiscoveredPeer[]>([]);

  const nativeAvailable = btService.isNativeBleAvailable();

  useEffect(() => {
    const unsubState = btService.onStateChange((state, detail) => {
      setBtState(state);
      if (detail) setStatusDetail(detail);
      if (state === 'connected') {
        const role = btService.getRole();
        const myColor: PieceColor =
          role === 'host' ? hostColor : hostColor === 'w' ? 'b' : 'w';

        if (role === 'host') {
          btService.send({
            t: 'start',
            hostColor,
            timeControlId: selectedTime.id,
            initialMs: selectedTime.initialMs,
            incrementMs: selectedTime.incrementMs,
          });
        }

        startGame({
          mode: 'bluetooth',
          timeControl: selectedTime,
          playerColor: myColor,
        });
        router.replace('/game');
      }
    });

    const unsubPeers = btService.onPeersChange((list) => {
      setPeers(list);
    });

    return () => {
      unsubState();
      unsubPeers();
      btService.stopScan();
    };
  }, [hostColor, router, selectedTime, startGame]);

  const handleNameChange = (text: string) => {
    setPlayerName(text);
    btService.setLocalName(text);
  };

  const handleScan = () => {
    btService.setLocalName(playerName);
    btService.startScan();
  };

  const handleHost = () => {
    btService.setLocalName(playerName);
    btService.startHosting();
  };

  const handleSimulatedMatch = () => {
    btService.setLocalName(playerName);
    btService.connectSimulated(
      tab === 'host' ? 'host' : 'guest',
      'BT-Chess (Simulated)'
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {!nativeAvailable && (
          <View style={styles.noticeCard}>
            <AlertCircle size={20} color="#B45309" />
            <View style={styles.noticeTextWrap}>
              <Text style={styles.noticeTitle}>
                Expo Go / Web Preview Detected
              </Text>
              <Text style={styles.noticeDesc}>
                Real Bluetooth LE requires a Development Build (`eas build --profile development`). You can test the full Bluetooth match flow right now using Simulated BT Link below.
              </Text>
            </View>
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.label}>Your Display Name</Text>
          <TextInput
            style={styles.input}
            value={playerName}
            onChangeText={handleNameChange}
            placeholder="Enter your name"
            placeholderTextColor="#A8A29E"
            maxLength={20}
          />
        </View>

        <View style={styles.tabRow}>
          <Pressable
            style={[styles.tabBtn, tab === 'join' && styles.tabBtnActive]}
            onPress={() => setTab('join')}
          >
            <Search
              size={16}
              color={tab === 'join' ? '#FFFFFF' : '#78716C'}
            />
            <Text
              style={[styles.tabText, tab === 'join' && styles.tabTextActive]}
            >
              Join Match
            </Text>
          </Pressable>
          <Pressable
            style={[styles.tabBtn, tab === 'host' && styles.tabBtnActive]}
            onPress={() => setTab('host')}
          >
            <Radio
              size={16}
              color={tab === 'host' ? '#FFFFFF' : '#78716C'}
            />
            <Text
              style={[styles.tabText, tab === 'host' && styles.tabTextActive]}
            >
              Host Match
            </Text>
          </Pressable>
        </View>

        {statusDetail.length > 0 && (
          <View
            style={[
              styles.statusBanner,
              btState === 'error' && styles.statusError,
            ]}
          >
            {(btState === 'scanning' ||
              btState === 'connecting' ||
              btState === 'advertising') && (
              <ActivityIndicator size="small" color="#C79B71" />
            )}
            <Text
              style={[
                styles.statusText,
                btState === 'error' && styles.statusErrorText,
              ]}
            >
              {statusDetail}
            </Text>
          </View>
        )}

        {tab === 'join' ? (
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>Nearby BT-Chess Hosts</Text>
              <Pressable
                style={styles.scanBtn}
                onPress={
                  btState === 'scanning'
                    ? () => btService.stopScan()
                    : handleScan
                }
              >
                <Bluetooth size={14} color="#FFFFFF" />
                <Text style={styles.scanBtnText}>
                  {btState === 'scanning' ? 'Stop' : 'Scan'}
                </Text>
              </Pressable>
            </View>

            {peers.length === 0 ? (
              <Text style={styles.emptyPeers}>
                {btState === 'scanning'
                  ? 'Listening for nearby BT-Chess advertisers...'
                  : 'Tap Scan to discover nearby players with Bluetooth enabled.'}
              </Text>
            ) : (
              <View style={styles.peerList}>
                {peers.map((peer) => (
                  <Pressable
                    key={peer.id}
                    style={styles.peerItem}
                    onPress={() => btService.connectToPeer(peer)}
                  >
                    <View style={styles.peerInfo}>
                      <Bluetooth size={18} color="#C79B71" />
                      <Text style={styles.peerName}>{peer.name}</Text>
                    </View>
                    <View style={styles.peerRight}>
                      {peer.rssi !== null && (
                        <View style={styles.rssiBadge}>
                          <Signal size={13} color="#78716C" />
                          <Text style={styles.rssiText}>{peer.rssi} dBm</Text>
                        </View>
                      )}
                      <Text style={styles.connectLabel}>Connect</Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Host Match Settings</Text>

            <Text style={styles.subLabel}>Your Color</Text>
            <View style={styles.segmentedRow}>
              {(
                [
                  { key: 'w', label: 'White' },
                  { key: 'b', label: 'Black' },
                ] as const
              ).map((c) => {
                const active = hostColor === c.key;
                return (
                  <Pressable
                    key={c.key}
                    style={[styles.segBtn, active && styles.segBtnActive]}
                    onPress={() => setHostColor(c.key)}
                  >
                    <Text
                      style={[styles.segText, active && styles.segTextActive]}
                    >
                      {c.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.subLabel}>Time Control</Text>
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
                      style={[
                        styles.chipLabel,
                        active && styles.chipLabelActive,
                      ]}
                    >
                      {tc.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Pressable style={styles.hostBtn} onPress={handleHost}>
              <Radio size={17} color="#FFFFFF" />
              <Text style={styles.hostBtnText}>
                {btState === 'advertising'
                  ? 'ADVERTISING MATCH...'
                  : 'START HOSTING'}
              </Text>
            </Pressable>
          </View>
        )}

        <Pressable style={styles.simBtn} onPress={handleSimulatedMatch}>
          <View style={styles.simIconCircle}>
            <Sparkles size={18} color="#FFFFFF" />
          </View>
          <View style={styles.simTextWrap}>
            <Text style={styles.simTitle}>
              Test with Simulated Bluetooth Link
            </Text>
            <Text style={styles.simDesc}>
              Preview the full Bluetooth game UI, clocks, &amp; protocol on one device
            </Text>
          </View>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#FBF9F6',
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 18,
    gap: 14,
    paddingBottom: 32,
  },
  noticeCard: {
    flexDirection: 'row',
    backgroundColor: '#FEF3C7',
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 16,
    padding: 13,
    gap: 10,
    alignItems: 'flex-start',
  },
  noticeTextWrap: {
    flex: 1,
  },
  noticeTitle: {
    color: '#92400E',
    fontSize: 13.5,
    fontWeight: '700',
  },
  noticeDesc: {
    color: '#B45309',
    fontSize: 12,
    marginTop: 2,
    lineHeight: 17,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EFECE6',
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  label: {
    color: '#78716C',
    fontSize: 12.5,
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#F7F5F2',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E7E5E4',
    color: '#1C1917',
    fontSize: 15,
    fontWeight: '600',
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  tabRow: {
    flexDirection: 'row',
    gap: 10,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 11,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#EFECE6',
    gap: 7,
  },
  tabBtnActive: {
    backgroundColor: '#C79B71',
    borderColor: '#C79B71',
  },
  tabText: {
    color: '#78716C',
    fontSize: 14,
    fontWeight: '600',
  },
  tabTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F5EFE8',
    borderColor: '#E7D8C9',
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  statusError: {
    backgroundColor: '#FEE2E2',
    borderColor: '#FECACA',
  },
  statusText: {
    color: '#44403C',
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
  },
  statusErrorText: {
    color: '#991B1B',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    color: '#1C1917',
    fontSize: 16,
    fontWeight: '700',
  },
  scanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#C79B71',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
  },
  scanBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  emptyPeers: {
    color: '#78716C',
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 20,
  },
  peerList: {
    gap: 8,
  },
  peerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F7F5F2',
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E7E5E4',
  },
  peerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  peerName: {
    color: '#1C1917',
    fontSize: 14.5,
    fontWeight: '700',
  },
  peerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rssiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rssiText: {
    color: '#78716C',
    fontSize: 11.5,
  },
  connectLabel: {
    color: '#C79B71',
    fontSize: 13,
    fontWeight: '700',
  },
  subLabel: {
    color: '#78716C',
    fontSize: 12.5,
    fontWeight: '600',
    marginTop: 2,
  },
  segmentedRow: {
    flexDirection: 'row',
    backgroundColor: '#F5F2ED',
    borderRadius: 999,
    padding: 4,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 999,
    alignItems: 'center',
  },
  segBtnActive: {
    backgroundColor: '#1A1715',
  },
  segText: {
    color: '#78716C',
    fontSize: 13.5,
    fontWeight: '600',
  },
  segTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  chipRow: {
    gap: 8,
  },
  chip: {
    backgroundColor: '#F5F2ED',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipActive: {
    backgroundColor: '#C79B71',
  },
  chipLabel: {
    color: '#57534E',
    fontSize: 13.5,
    fontWeight: '600',
  },
  chipLabelActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  hostBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#C79B71',
    paddingVertical: 14,
    borderRadius: 999,
    marginTop: 6,
  },
  hostBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  simBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#1A1715',
    borderRadius: 20,
    padding: 15,
  },
  simIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#C79B71',
    alignItems: 'center',
    justifyContent: 'center',
  },
  simTextWrap: {
    flex: 1,
  },
  simTitle: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '700',
  },
  simDesc: {
    color: '#A8A29E',
    fontSize: 12,
    marginTop: 2,
  },
});
