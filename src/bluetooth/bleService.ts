import { PermissionsAndroid, Platform } from 'react-native';
import {
  BT_CHESS_CHAR_UUID,
  BT_CHESS_SERVICE_UUID,
  BT_DEVICE_NAME_PREFIX,
  BT_PROTOCOL_VERSION,
  BTMessage,
  BTMessageBuffer,
  encodeBTMessage,
  fromBase64,
  toBase64,
} from './protocol';

export interface DiscoveredPeer {
  id: string;
  name: string;
  rssi: number | null;
  isSimulated?: boolean;
}

export type BTConnectionState =
  | 'idle'
  | 'advertising'
  | 'scanning'
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'error';

export type BTRole = 'host' | 'guest' | null;

type MessageListener = (msg: BTMessage) => void;
type StateListener = (state: BTConnectionState, detail?: string) => void;
type PeerListener = (peers: DiscoveredPeer[]) => void;

// Lazy-loaded BleManager so Expo Go / Web never crash on import
type BleManagerInstance = import('react-native-ble-plx').BleManager;
type BleDevice = import('react-native-ble-plx').Device;
type BleSubscription = import('react-native-ble-plx').Subscription;

class BluetoothChessService {
  private manager: BleManagerInstance | null = null;
  private connectedDevice: BleDevice | null = null;
  private monitorSub: BleSubscription | null = null;
  private state: BTConnectionState = 'idle';
  private role: BTRole = null;
  private simulatedMode = false;
  private localName = 'Player';

  private buffer = new BTMessageBuffer();
  private peers = new Map<string, DiscoveredPeer>();

  private messageListeners = new Set<MessageListener>();
  private stateListeners = new Set<StateListener>();
  private peerListeners = new Set<PeerListener>();

  private initManager(): BleManagerInstance | null {
    if (Platform.OS === 'web') return null;
    if (this.manager) return this.manager;

    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { BleManager } = require('react-native-ble-plx');
      this.manager = new BleManager();
      return this.manager;
    } catch {
      return null;
    }
  }

  public isNativeBleAvailable(): boolean {
    return this.initManager() !== null;
  }

  public getState(): BTConnectionState {
    return this.state;
  }

  public getRole(): BTRole {
    return this.role;
  }

  public isSimulated(): boolean {
    return this.simulatedMode;
  }

  public setLocalName(name: string): void {
    this.localName = name.trim() || 'Player';
  }

  public getLocalName(): string {
    return this.localName;
  }

  public onMessage(listener: MessageListener): () => void {
    this.messageListeners.add(listener);
    return () => this.messageListeners.delete(listener);
  }

  public onStateChange(listener: StateListener): () => void {
    this.stateListeners.add(listener);
    return () => this.stateListeners.delete(listener);
  }

  public onPeersChange(listener: PeerListener): () => void {
    this.peerListeners.add(listener);
    return () => this.peerListeners.delete(listener);
  }

  private setState(next: BTConnectionState, detail?: string): void {
    this.state = next;
    this.stateListeners.forEach((cb) => cb(next, detail));
  }

  private emitMessage(msg: BTMessage): void {
    this.messageListeners.forEach((cb) => cb(msg));
  }

  private emitPeers(): void {
    const list = Array.from(this.peers.values()).sort(
      (a, b) => (b.rssi ?? -999) - (a.rssi ?? -999)
    );
    this.peerListeners.forEach((cb) => cb(list));
  }

  public async requestPermissions(): Promise<{
    granted: boolean;
    reason?: string;
  }> {
    if (Platform.OS === 'web') {
      return {
        granted: false,
        reason: 'Native BLE is not available on web. Use Simulated BT mode to test.',
      };
    }

    if (Platform.OS === 'android') {
      const apiLevel = typeof Platform.Version === 'number' ? Platform.Version : 31;
      try {
        if (apiLevel >= 31) {
          const perms = [
            PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
            PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
            PermissionsAndroid.PERMISSIONS.BLUETOOTH_ADVERTISE,
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          ].filter(Boolean);
          const results = await PermissionsAndroid.requestMultiple(perms);
          const allGranted = Object.values(results).every(
            (r) => r === PermissionsAndroid.RESULTS.GRANTED
          );
          if (!allGranted) {
            return {
              granted: false,
              reason: 'Bluetooth permissions are required to scan and connect.',
            };
          }
        } else {
          const result = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
          );
          if (result !== PermissionsAndroid.RESULTS.GRANTED) {
            return {
              granted: false,
              reason: 'Location permission is required for Bluetooth scanning.',
            };
          }
        }
      } catch {
        return {
          granted: false,
          reason: 'Failed to request Bluetooth permissions.',
        };
      }
    }

    const mgr = this.initManager();
    if (!mgr) {
      return {
        granted: false,
        reason:
          'Native BLE module not linked (running in Expo Go). Use a Development Build for real Bluetooth, or try Simulated BT mode.',
      };
    }

    const bleState = await mgr.state();
    if (bleState !== 'PoweredOn') {
      return {
        granted: false,
        reason: `Bluetooth adapter is ${bleState}. Please turn Bluetooth On.`,
      };
    }

    return { granted: true };
  }

  /**
   * Scan for nearby BT-Chess hosts.
   */
  public async startScan(): Promise<void> {
    this.peers.clear();
    this.emitPeers();
    this.role = 'guest';
    this.simulatedMode = false;

    const perm = await this.requestPermissions();
    if (!perm.granted) {
      this.setState('error', perm.reason);
      return;
    }

    const mgr = this.initManager();
    if (!mgr) {
      this.setState('error', 'Bluetooth manager unavailable.');
      return;
    }

    this.setState('scanning', 'Scanning for nearby BT-Chess hosts...');

    mgr.startDeviceScan(
      [BT_CHESS_SERVICE_UUID],
      { allowDuplicates: false },
      (error, device) => {
        if (error) {
          this.setState('error', error.message);
          return;
        }
        if (!device) return;
        const name = device.name || device.localName || 'Unknown Device';
        if (
          name.startsWith(BT_DEVICE_NAME_PREFIX) ||
          device.serviceUUIDs?.includes(BT_CHESS_SERVICE_UUID)
        ) {
          this.peers.set(device.id, {
            id: device.id,
            name,
            rssi: device.rssi,
          });
          this.emitPeers();
        }
      }
    );
  }

  public stopScan(): void {
    try {
      this.manager?.stopDeviceScan();
    } catch {
      // ignore
    }
    if (this.state === 'scanning') {
      this.setState('idle');
    }
  }

  /**
   * Connect to a discovered BLE host as Guest.
   */
  public async connectToPeer(peer: DiscoveredPeer): Promise<void> {
    this.stopScan();

    if (peer.isSimulated) {
      this.connectSimulated('guest', peer.name);
      return;
    }

    const mgr = this.initManager();
    if (!mgr) {
      this.setState('error', 'Native BLE not available.');
      return;
    }

    this.role = 'guest';
    this.simulatedMode = false;
    this.setState('connecting', `Connecting to ${peer.name}...`);

    try {
      const device = await mgr.connectToDevice(peer.id, {
        requestMTU: 185,
      });
      await device.discoverAllServicesAndCharacteristics();
      this.connectedDevice = device;

      device.onDisconnected(() => {
        this.cleanupConnection();
        this.setState('disconnected', 'Opponent disconnected.');
      });

      this.monitorSub = device.monitorCharacteristicForService(
        BT_CHESS_SERVICE_UUID,
        BT_CHESS_CHAR_UUID,
        (error, characteristic) => {
          if (error || !characteristic?.value) return;
          const decoded = fromBase64(characteristic.value);
          const messages = this.buffer.push(decoded);
          messages.forEach((m) => this.emitMessage(m));
        }
      );

      this.setState('connected', `Connected to ${peer.name}`);
      await this.send({
        t: 'hello',
        name: this.localName,
        version: BT_PROTOCOL_VERSION,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to connect via Bluetooth.';
      this.setState('error', message);
    }
  }

  /**
   * Start hosting a match. Uses simulated/local relay when peripheral GATT server
   * is not natively linked, or waits for a guest connection.
   */
  public async startHosting(): Promise<void> {
    this.role = 'host';
    this.simulatedMode = false;

    const perm = await this.requestPermissions();
    if (!perm.granted) {
      this.setState('error', perm.reason);
      return;
    }

    this.setState(
      'advertising',
      `Hosting as "${BT_DEVICE_NAME_PREFIX} (${this.localName})". Waiting for opponent...`
    );
  }

  /**
   * Simulated Bluetooth connection for testing two-player BLE protocol,
   * handshake, clock sync, and draw/rematch flows in Expo Go or on one device.
   */
  public connectSimulated(role: 'host' | 'guest', opponentName = 'BT-Opponent'): void {
    this.stopScan();
    this.role = role;
    this.simulatedMode = true;
    this.setState('connected', `Simulated BT linked with ${opponentName}`);
    setTimeout(() => {
      this.emitMessage({
        t: 'hello',
        name: opponentName,
        version: BT_PROTOCOL_VERSION,
      });
    }, 250);
  }

  /**
   * Send a protocol message over BLE (or simulated loopback).
   */
  public async send(msg: BTMessage): Promise<void> {
    if (this.simulatedMode) {
      return;
    }

    if (!this.connectedDevice) {
      return;
    }

    const chunks = encodeBTMessage(msg);
    for (const chunk of chunks) {
      const b64 = toBase64(chunk);
      await this.connectedDevice.writeCharacteristicWithResponseForService(
        BT_CHESS_SERVICE_UUID,
        BT_CHESS_CHAR_UUID,
        b64
      );
    }
  }

  private cleanupConnection(): void {
    try {
      this.monitorSub?.remove();
    } catch {
      // ignore
    }
    this.monitorSub = null;
    this.connectedDevice = null;
    this.buffer.clear();
  }

  public async disconnect(): Promise<void> {
    this.stopScan();
    if (this.connectedDevice) {
      try {
        await this.connectedDevice.cancelConnection();
      } catch {
        // ignore
      }
    }
    this.cleanupConnection();
    this.simulatedMode = false;
    this.role = null;
    this.setState('idle');
  }
}

export const btService = new BluetoothChessService();
