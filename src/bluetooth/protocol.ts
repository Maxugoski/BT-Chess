import { PieceColor, PromotionPiece } from '../types/chess';

export const BT_CHESS_SERVICE_UUID = '7c3a1000-8b2d-4e5a-9c1f-2026b7c4e550';
export const BT_CHESS_CHAR_UUID = '7c3a1001-8b2d-4e5a-9c1f-2026b7c4e550';
export const BT_PROTOCOL_VERSION = 1;
export const BT_DEVICE_NAME_PREFIX = 'BT-Chess';

export type BTMessage =
  | { t: 'hello'; name: string; version: number }
  | {
      t: 'start';
      hostColor: PieceColor;
      timeControlId: string;
      initialMs: number;
      incrementMs: number;
    }
  | {
      t: 'move';
      from: string;
      to: string;
      promo?: PromotionPiece;
      seq: number;
      clockMs: number;
    }
  | { t: 'resign' }
  | { t: 'draw_offer' }
  | { t: 'draw_accept' }
  | { t: 'draw_decline' }
  | { t: 'rematch_offer' }
  | { t: 'rematch_accept' }
  | { t: 'ping'; ts: number }
  | { t: 'pong'; ts: number };

const DEFAULT_CHUNK_SIZE = 18; // Safe for minimum 20-byte BLE ATT MTU

/**
 * Encode a BTMessage into newline-framed UTF-8 chunks suitable for BLE GATT writes.
 */
export function encodeBTMessage(
  msg: BTMessage,
  chunkSize: number = DEFAULT_CHUNK_SIZE
): string[] {
  const payload = JSON.stringify(msg) + '\n';
  const chunks: string[] = [];
  for (let i = 0; i < payload.length; i += chunkSize) {
    chunks.push(payload.slice(i, i + chunkSize));
  }
  return chunks;
}

/**
 * Stateful line-buffered parser for incoming BLE chunks.
 */
export class BTMessageBuffer {
  private buffer = '';

  push(chunk: string): BTMessage[] {
    this.buffer += chunk;
    const messages: BTMessage[] = [];
    let newlineIndex = this.buffer.indexOf('\n');

    while (newlineIndex !== -1) {
      const line = this.buffer.slice(0, newlineIndex).trim();
      this.buffer = this.buffer.slice(newlineIndex + 1);
      if (line.length > 0) {
        try {
          const parsed = JSON.parse(line) as BTMessage;
          if (parsed && typeof parsed.t === 'string') {
            messages.push(parsed);
          }
        } catch {
          // Ignore malformed packet fragments
        }
      }
      newlineIndex = this.buffer.indexOf('\n');
    }

    // Guard against unbounded buffer growth if newline is missing
    if (this.buffer.length > 4096) {
      this.buffer = '';
    }

    return messages;
  }

  clear(): void {
    this.buffer = '';
  }
}

export function toBase64(text: string): string {
  // Pure JS UTF-8 -> Base64 (works in Hermes, JSC, and Web without Buffer dependency)
  const bytes = encodeURIComponent(text).replace(
    /%([0-9A-F]{2})/g,
    (_, p1) => String.fromCharCode(parseInt(p1, 16))
  );
  const chars =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let output = '';
  let i = 0;
  while (i < bytes.length) {
    const a = bytes.charCodeAt(i++);
    const b = i < bytes.length ? bytes.charCodeAt(i++) : NaN;
    const c = i < bytes.length ? bytes.charCodeAt(i++) : NaN;

    const triplet = (a << 16) | ((isNaN(b) ? 0 : b) << 8) | (isNaN(c) ? 0 : c);
    output += chars[(triplet >> 18) & 63];
    output += chars[(triplet >> 12) & 63];
    output += isNaN(b) ? '=' : chars[(triplet >> 6) & 63];
    output += isNaN(c) ? '=' : chars[triplet & 63];
  }
  return output;
}

export function fromBase64(b64: string): string {
  const chars =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const clean = b64.replace(/[^A-Za-z0-9+/=]/g, '');
  let bytes = '';
  let i = 0;
  while (i < clean.length) {
    const enc1 = chars.indexOf(clean[i++]);
    const enc2 = chars.indexOf(clean[i++]);
    const enc3 = chars.indexOf(clean[i++]);
    const enc4 = chars.indexOf(clean[i++]);

    const triplet = (enc1 << 18) | (enc2 << 12) | ((enc3 & 63) << 6) | (enc4 & 63);
    bytes += String.fromCharCode((triplet >> 16) & 255);
    if (enc3 !== 64 && enc3 !== -1) {
      bytes += String.fromCharCode((triplet >> 8) & 255);
    }
    if (enc4 !== 64 && enc4 !== -1) {
      bytes += String.fromCharCode(triplet & 255);
    }
  }
  try {
    return decodeURIComponent(
      bytes
        .split('')
        .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
        .join('')
    );
  } catch {
    return bytes;
  }
}
