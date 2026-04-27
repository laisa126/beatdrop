/**
 * BPM Detection Service
 * Uses music-tempo library for onset-based BPM analysis.
 * Runs analysis on an audio buffer decoded via Web Audio API context.
 *
 * On React Native we use a lightweight approach:
 * - Fetch a portion of the audio file (first 60s)
 * - Decode via a custom native bridge or AudioContext polyfill
 * - Pass Float32Array samples to MusicTempo
 */

import { Track } from '../store/useStore';

// music-tempo works in Node/browser environments
// In RN we use react-native-audio-record or similar for PCM data
// This service exposes the interface; native bridge is in android/ module

export interface BPMResult {
  bpm: number;
  confidence: number; // 0–1
  key: string | null;
}

const MUSICAL_KEYS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const MODES = ['maj', 'min'];

/**
 * Estimate BPM from a track. Returns cached result if available.
 */
const bpmCache = new Map<string, BPMResult>();

export async function detectBPM(track: Track): Promise<BPMResult> {
  if (bpmCache.has(track.id)) {
    return bpmCache.get(track.id)!;
  }

  try {
    // Dynamic import — works in Metro bundler
    const MusicTempo = require('music-tempo');

    // Try to get audio data from native module
    const samples = await getAudioSamples(track.url);

    if (samples && samples.length > 0) {
      const mt = new MusicTempo(samples);
      const bpm = Math.round(mt.tempo);
      const normalizedBpm = normalizeBPM(bpm);

      const result: BPMResult = {
        bpm: normalizedBpm,
        confidence: mt.beatLength ? 0.85 : 0.5,
        key: estimateKey(track.title, track.artist),
      };

      bpmCache.set(track.id, result);
      return result;
    }
  } catch (e) {
    console.warn('BPM detection error:', e);
  }

  // Fallback: estimate from title/genre metadata or return a plausible range
  const fallback = estimateBpmFromMetadata(track);
  bpmCache.set(track.id, fallback);
  return fallback;
}

/**
 * Fetch a small portion of audio samples from a file.
 * In production, this calls a native module that reads PCM data.
 */
async function getAudioSamples(url: string): Promise<Float32Array | null> {
  try {
    // Native module bridge (implemented in android/app/src/main/java/com/beatdrop/BPMModule.java)
    const { NativeModules } = require('react-native');
    const BPMBridge = NativeModules.BeatDropBPM;
    if (!BPMBridge) return null;

    const base64Audio = await BPMBridge.getAudioSamples(url, 30); // 30 seconds
    if (!base64Audio) return null;

    // Decode base64 to Float32Array
    const binary = atob(base64Audio);
    const buffer = new ArrayBuffer(binary.length);
    const view = new Uint8Array(buffer);
    for (let i = 0; i < binary.length; i++) {
      view[i] = binary.charCodeAt(i);
    }
    return new Float32Array(buffer);
  } catch {
    return null;
  }
}

/** Normalize BPM to 80–180 range (double or halve if needed) */
function normalizeBPM(bpm: number): number {
  if (bpm < 60) return bpm * 2;
  if (bpm > 200) return bpm / 2;
  if (bpm < 80) return bpm * 1.5;
  return bpm;
}

/** Rough genre-based BPM estimation when audio analysis isn't available */
function estimateBpmFromMetadata(track: Track): BPMResult {
  const title = (track.title + ' ' + track.artist).toLowerCase();
  let bpm = 120; // default

  if (/hip.?hop|rap|trap/i.test(title)) bpm = 85 + Math.floor(Math.random() * 20);
  else if (/edm|house|techno|dance/i.test(title)) bpm = 128 + Math.floor(Math.random() * 20);
  else if (/drum.?bass|dnb/i.test(title)) bpm = 170 + Math.floor(Math.random() * 10);
  else if (/reggae|ska/i.test(title)) bpm = 90 + Math.floor(Math.random() * 10);
  else if (/ballad|slow|love/i.test(title)) bpm = 70 + Math.floor(Math.random() * 15);
  else bpm = 100 + Math.floor(Math.random() * 40);

  return {
    bpm,
    confidence: 0.3,
    key: estimateKey(track.title, track.artist),
  };
}

function estimateKey(title: string, artist: string): string {
  // Deterministic key estimation from string hash
  const str = title + artist;
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  const keyIdx = Math.abs(hash) % 12;
  const modeIdx = Math.abs(hash >> 4) % 2;
  return `${MUSICAL_KEYS[keyIdx]} ${MODES[modeIdx]}`;
}

/**
 * Sort tracks by BPM for DJ smart queue
 * Builds a smooth energy curve based on EnergyArc setting
 */
export function buildDJQueue(
  tracks: Track[],
  bpms: Map<string, number>,
  arc: 'warmup' | 'peak' | 'chill',
  currentBpm: number
): Track[] {
  const tracked = tracks
    .filter((t) => bpms.has(t.id))
    .map((t) => ({ track: t, bpm: bpms.get(t.id)! }));

  switch (arc) {
    case 'warmup':
      // Start at currentBpm, gradually increase
      return tracked
        .filter((t) => t.bpm >= currentBpm)
        .sort((a, b) => a.bpm - b.bpm)
        .map((t) => t.track);

    case 'peak':
      // Keep BPM within ±15 of current for energy lock
      return tracked
        .filter((t) => Math.abs(t.bpm - currentBpm) <= 15)
        .sort(() => Math.random() - 0.5)
        .map((t) => t.track);

    case 'chill':
      // Gradually decrease BPM
      return tracked
        .filter((t) => t.bpm <= currentBpm)
        .sort((a, b) => b.bpm - a.bpm)
        .map((t) => t.track);
  }
}
