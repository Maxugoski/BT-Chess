import { TimeControl, BoardTheme } from '../types/chess';

export const TIME_CONTROLS: TimeControl[] = [
  {
    id: 'untimed',
    label: 'No Clock',
    category: 'Untimed',
    initialMs: 0,
    incrementMs: 0,
  },
  {
    id: 'bullet_1_0',
    label: '1 + 0',
    category: 'Bullet',
    initialMs: 60_000,
    incrementMs: 0,
  },
  {
    id: 'blitz_3_2',
    label: '3 + 2',
    category: 'Blitz',
    initialMs: 180_000,
    incrementMs: 2_000,
  },
  {
    id: 'blitz_5_0',
    label: '5 + 0',
    category: 'Blitz',
    initialMs: 300_000,
    incrementMs: 0,
  },
  {
    id: 'rapid_10_0',
    label: '10 + 0',
    category: 'Rapid',
    initialMs: 600_000,
    incrementMs: 0,
  },
  {
    id: 'rapid_15_10',
    label: '15 + 10',
    category: 'Rapid',
    initialMs: 900_000,
    incrementMs: 10_000,
  },
  {
    id: 'classical_30_0',
    label: '30 + 0',
    category: 'Classical',
    initialMs: 1_800_000,
    incrementMs: 0,
  },
];

export const BOARD_THEMES: BoardTheme[] = [
  {
    id: 'walnut',
    name: 'Classic Walnut',
    lightSquare: '#EEEED2',
    darkSquare: '#769656',
    selectedSquare: 'rgba(246, 246, 105, 0.78)',
    lastMoveLight: '#F5F682',
    lastMoveDark: '#B9CA43',
    checkHighlight: 'rgba(235, 68, 68, 0.75)',
  },
  {
    id: 'slate',
    name: 'Midnight Slate',
    lightSquare: '#DCE3EA',
    darkSquare: '#4B647D',
    selectedSquare: 'rgba(99, 179, 237, 0.65)',
    lastMoveLight: '#BFE0FF',
    lastMoveDark: '#5B89B5',
    checkHighlight: 'rgba(239, 68, 68, 0.78)',
  },
  {
    id: 'mahogany',
    name: 'Royal Mahogany',
    lightSquare: '#F0D9B5',
    darkSquare: '#B58863',
    selectedSquare: 'rgba(255, 224, 102, 0.72)',
    lastMoveLight: '#F7EC74',
    lastMoveDark: '#DAC34B',
    checkHighlight: 'rgba(220, 38, 38, 0.78)',
  },
];

export function formatClock(ms: number): string {
  if (ms <= 0) return '0:00';
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (ms < 10_000) {
    const tenths = Math.floor((ms % 1000) / 100);
    return `${minutes}:${seconds.toString().padStart(2, '0')}.${tenths}`;
  }
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}
