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
import { useRouter } from 'expo-router';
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
  const { startGame } = useGame();

  const [tab, setTab] = useState<'join' | 'host'>('join');
  const [playerName, setPlayerName] = useState(btService.getLocalName());
  const [selectedTime, setSelectedTime] = useState<TimeControl>(TIME_CONTROLS[3]);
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
        {/* Native BLE availability notice */}
        {!nativeAvailable && (
          <View style={styles.noticeCard}>
            <AlertCircle size={20} color="#FBBF24" />
            <View style={styles.noticeTextWrap}>
              <Text style={styles.noticeTitle}>
                Expo Go / Web Preview Detected
              </Text>
              <Text style={styles.noticeDesc}>
                Real Bluetooth LE requires a Development Build (`npx expo run:android` or `eas build`). You can test the full Bluetooth match flow right now using Simulated BT Link below.
              </Text>
            </View>
          </View>
        )}

        {/* Player Name */}
        <View style={styles.card}>
          <Text style={styles.label}>Your Display Name</Text>
          <TextInput
            style={styles.input}
            value={playerName}
            onChangeText={handleNameChange}
            placeholder="Enter your name"
            placeholderTextColor="#64748B"
            maxLength={20}
          />
        </View>

        {/* Host / Join Switch */}
        <View style={styles.tabRow}>
          <Pressable
            style={[styles.tabBtn, tab === 'join' && styles.tabBtnActive]}
            onPress={() => setTab('join')}
          >
            <Search
              size={17}
              color={tab === 'join' ? '#38BDF8' : '#64748B'}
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
              size={17}
              color={tab === 'host' ? '#38BDF8' : '#64748B'}
            />
            <Text
              style={[styles.tabText, tab === 'host' && styles.tabTextActive]}
            >
              Host Match
            </Text>
          </Pressable>
        </View>

        {/* Status Banner */}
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
              <ActivityIndicator size="small" color="#38BDF8" />
            )}
            <Text style={styles.statusText}>{statusDetail}</Text>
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
                <Bluetooth size={15} color="#FFFFFF" />
                <Text style={styles.scanBtnText}>
                  {btState === 'scanning' ? 'Stop Scan' : 'Scan'}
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
                      <Bluetooth size={18} color="#38BDF8" />
                      <Text style={styles.peerName}>{peer.name}</Text>
                    </View>
                    <View style={styles.peerRight}>
                      {peer.rssi !== null && (
                        <View style={styles.rssiBadge}>
                          <Signal size={13} color="#94A3B8" />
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
              <Radio size={18} color="#FFFFFF" />
              <Text style={styles.hostBtnText}>
                {btState === 'advertising'
                  ? 'Advertising Match...'
                  : 'Start Hosting via Bluetooth'}
              </Text>
            </Pressable>
          </View>
        )}

        {/* Simulated BT Link for single-device / Expo Go testing */}
        <Pressable style={styles.simBtn} onPress={handleSimulatedMatch}>
          <Sparkles size={18} color="#38BDF8" />
          <View style={styles.simTextWrap}>
            <Text style={styles.simTitle}>
              Test with Simulated Bluetooth Link
            </Text>
            <Text style={styles.simDesc}>
              Try the full Bluetooth game UI, clocks, &amp; protocol on one device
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
    backgroundColor: '#0E1218',
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 16,
    gap: 14,
    paddingBottom: 32,
  },
  noticeCard: {
    flexDirection: 'row',
    backgroundColor: '#2A2111',
    borderColor: '#78350F',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 10,
    alignItems: 'flex-start',
  },
  noticeTextWrap: {
    flex: 1,
  },
  noticeTitle: {
    color: '#FDE68A',
    fontSize: 13.5,
    fontWeight: '700',
  },
  noticeDesc: {
    color: '#FCD34D',
    fontSize: 12,
    marginTop: 2,
    lineHeight: 17,
  },
  card: {
    backgroundColor: '#161C24',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#252E3D',
    gap: 10,
  },
  label: {
    color: '#94A3B8',
    fontSize: 12.5,
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#0E1218',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2B3547',
    color: '#F8FAFC',
    fontSize: 15,
    fontWeight: '600',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: '#161C24',
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: '#252E3D',
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 9,
    gap: 7,
  },
  tabBtnActive: {
    backgroundColor: '#1E293B',
  },
  tabText: {
    color: '#64748B',
    fontSize: 14,
    fontWeight: '700',
  },
  tabTextActive: {
    color: '#F8FAFC',
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#142233',
    borderColor: '#1D4ED8',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
  },
  statusError: {
    backgroundColor: '#2D1215',
    borderColor: '#991B1B',
  },
  statusText: {
    color: '#E2E8F0',
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: '700',
  },
  scanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0284C7',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  scanBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  emptyPeers: {
    color: '#64748B',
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
    backgroundColor: '#0E1218',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#293345',
  },
  peerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  peerName: {
    color: '#F8FAFC',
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
    color: '#94A3B8',
    fontSize: 11.5,
  },
  connectLabel: {
    color: '#38BDF8',
    fontSize: 13,
    fontWeight: '700',
  },
  subLabel: {
    color: '#94A3B8',
    fontSize: 12.5,
    fontWeight: '600',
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
    fontSize: 13.5,
    fontWeight: '600',
  },
  segTextActive: {
    color: '#F8FAFC',
    fontWeight: '700',
  },
  chipRow: {
    gap: 8,
  },
  chip: {
    backgroundColor: '#0E1218',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#27303F',
  },
  chipActive: {
    borderColor: '#38BDF8',
    backgroundColor: '#1E293B',
  },
  chipLabel: {
    color: '#CBD5E1',
    fontSize: 13.5,
    fontWeight: '700',
  },
  chipLabelActive: {
    color: '#38BDF8',
  },
  hostBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0284C7',
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 4,
  },
  hostBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  simBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#132030',
    borderWidth: 1,
    borderColor: '#1E3A5F',
    borderRadius: 14,
    padding: 14,
  },
  simTextWrap: {
    flex: 1,
  },
  simTitle: {
    color: '#7DD3FC',
    fontSize: 14.5,
    fontWeight: '700',
  },
  simDesc: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 2,
  },
});
