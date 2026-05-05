import TrackPlayer, {
  Capability,
  Event,
  RepeatMode as TPRepeatMode,
  State,
  AppKilledPlaybackBehavior,
} from 'react-native-track-player';
import { useEffect } from 'react';
import {
  useTrackPlayerEvents,
  useProgress as useTPProgress,
  usePlaybackState as useTPPlaybackState,
} from 'react-native-track-player';
import { useStore, Track } from '../store/useStore';

// Re-export for convenience
export { useProgress, usePlaybackState, State } from 'react-native-track-player';

// ─── Track conversion ─────────────────────────────────────────────────────────
function toTPTrack(t: Track) {
  return {
    id: t.id,
    url: t.url,
    title: t.title,
    artist: t.artist,
    album: t.album,
    artwork: t.artwork ?? undefined,
    duration: t.duration,
  };
}

// ─── Setup player ─────────────────────────────────────────────────────────────
export async function setupPlayer(): Promise<void> {
  try {
    await TrackPlayer.setupPlayer({
      maxCacheSize: 1024 * 100, // 100 MB
      waitForBuffer: true,      // enables gapless-ish playback
    });

    await TrackPlayer.updateOptions({
      android: {
        appKilledPlaybackBehavior: AppKilledPlaybackBehavior.StopPlaybackAndRemoveNotification,
      },
      capabilities: [
        Capability.Play,
        Capability.Pause,
        Capability.SkipToNext,
        Capability.SkipToPrevious,
        Capability.Stop,
        Capability.SeekTo,
      ],
      compactCapabilities: [
        Capability.Play,
        Capability.Pause,
        Capability.SkipToNext,
        Capability.SkipToPrevious,
      ],
      progressUpdateEventThrottle: 500,
    });
  } catch (e) {
    // Already initialised (hot reload) — ignore
  }
}

// ─── Playback controls ─────────────────────────────────────────────────────────
export async function playTrack(track: Track, allTracks: Track[]): Promise<void> {
  const { shuffle, setQueue, setOriginalQueue } = useStore.getState();

  // Build effective queue
  let queue: Track[];
  const otherTracks = allTracks.filter((t) => t.id !== track.id);

  if (shuffle) {
    // Fisher-Yates shuffle of remaining tracks
    const shuffled = [...otherTracks];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    queue = [track, ...shuffled];
  } else {
    const idx = allTracks.findIndex((t) => t.id === track.id);
    queue = idx >= 0
      ? [...allTracks.slice(idx), ...allTracks.slice(0, idx)]
      : [track, ...otherTracks];
  }

  // Persist queue reference
  setOriginalQueue(allTracks);
  setQueue(queue);

  // Load into TrackPlayer
  await TrackPlayer.reset();
  await TrackPlayer.add(queue.map(toTPTrack));
  await TrackPlayer.play();

  // Apply saved volume
  const vol = useStore.getState().volume;
  await TrackPlayer.setVolume(vol);
}

export async function togglePlay(): Promise<void> {
  const state = (await TrackPlayer.getPlaybackState()).state;
  if (state === State.Playing) {
    await TrackPlayer.pause();
  } else {
    await TrackPlayer.play();
  }
}

export async function skipNext(): Promise<void> {
  try {
    await TrackPlayer.skipToNext();
  } catch {}
}

export async function skipPrev(): Promise<void> {
  try {
    const { position } = await TrackPlayer.getProgress();
    if (position > 3) {
      await TrackPlayer.seekTo(0);
    } else {
      await TrackPlayer.skipToPrevious();
    }
  } catch {}
}

export async function seekTo(seconds: number): Promise<void> {
  await TrackPlayer.seekTo(seconds);
}

export async function setVolume(vol: number): Promise<void> {
  const clamped = Math.max(0, Math.min(1, vol));
  useStore.getState().setVolume(clamped);
  await TrackPlayer.setVolume(clamped);
}

export async function setRepeat(mode: 'off' | 'one' | 'all'): Promise<void> {
  const map: Record<string, TPRepeatMode> = {
    off: TPRepeatMode.Off,
    one: TPRepeatMode.Track,
    all: TPRepeatMode.Queue,
  };
  await TrackPlayer.setRepeatMode(map[mode]);
}

// ─── Shuffle toggle — actually reshuffles the TrackPlayer queue ───────────────
export async function applyShuffle(on: boolean): Promise<void> {
  const { queue, originalQueue, currentTrack, toggleShuffle, setQueue } = useStore.getState();

  toggleShuffle();

  if (!currentTrack) return;

  let newQueue: Track[];
  if (on) {
    // Shuffle remaining tracks after current
    const rest = originalQueue.filter((t) => t.id !== currentTrack.id);
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rest[i], rest[j]] = [rest[j], rest[i]];
    }
    newQueue = [currentTrack, ...rest];
  } else {
    // Restore original order from current track's position
    const idx = originalQueue.findIndex((t) => t.id === currentTrack.id);
    newQueue = idx >= 0
      ? [...originalQueue.slice(idx), ...originalQueue.slice(0, idx)]
      : [...originalQueue];
  }

  setQueue(newQueue);

  // Rebuild TrackPlayer queue without restarting current track
  try {
    // Remove all tracks after current
    await TrackPlayer.removeUpcomingTracks();
    // Add them in new order (skip index 0 = current)
    await TrackPlayer.add(newQueue.slice(1).map(toTPTrack));
  } catch (e) {
    console.warn('applyShuffle error:', e);
  }
}

// ─── Add track to queue ────────────────────────────────────────────────────────
export async function addToQueue(track: Track, playNext = false): Promise<void> {
  const { queue, setQueue } = useStore.getState();
  if (playNext) {
    await TrackPlayer.add(toTPTrack(track), 1);
    const newQ = [queue[0], track, ...queue.slice(1)];
    setQueue(newQ);
  } else {
    await TrackPlayer.add(toTPTrack(track));
    setQueue([...queue, track]);
  }
}

// ─── Remove track from queue by position ──────────────────────────────────────
export async function removeFromQueue(index: number): Promise<void> {
  const { queue, setQueue } = useStore.getState();
  if (index === 0) return; // don't remove currently playing
  await TrackPlayer.remove(index);
  const newQ = [...queue];
  newQ.splice(index, 1);
  setQueue(newQ);
}

// ─── Reorder queue: moves a track from fromIdx → toIdx (upNext-relative, 0-based) ─
export async function reorderQueue(fromIdx: number, toIdx: number): Promise<void> {
  if (fromIdx === toIdx) return;
  const { queue, setQueue } = useStore.getState();
  // queue[0] is current track; upNext is queue.slice(1)
  // so upNext index → queue index = idx + 1
  const qFrom = fromIdx + 1;
  const qTo   = toIdx   + 1;
  const track  = queue[qFrom];
  if (!track) return;
  try {
    await TrackPlayer.remove(qFrom);
    await TrackPlayer.add(toTPTrack(track), qTo);
  } catch (e) {
    console.warn('reorderQueue TP error', e);
  }
  const newQ = [...queue];
  newQ.splice(qFrom, 1);
  newQ.splice(qTo,   0, track);
  setQueue(newQ);
}

// ─── Player event sync hook (mount in App.tsx) ────────────────────────────────
export function usePlayerEventSync() {
  const setCurrentTrack = useStore((s) => s.setCurrentTrack);
  const setIsPlaying = useStore((s) => s.setIsPlaying);
  const setPosition = useStore((s) => s.setPosition);
  const setDuration = useStore((s) => s.setDuration);
  const addToHistory = useStore((s) => s.addToHistory);

  // Sync active track changes to store
  useTrackPlayerEvents(
    [Event.PlaybackActiveTrackChanged, Event.PlaybackState],
    async (event) => {
      if (event.type === Event.PlaybackActiveTrackChanged) {
        const active = await TrackPlayer.getActiveTrack();
        if (active) {
          // Find full track object from store queue (keeps bpm/lrc data)
          const { queue } = useStore.getState();
          const storeTrack = queue.find((t) => t.id === active.id);
          if (storeTrack) {
            // Merge real duration from TrackPlayer (overrides the scan-time estimate)
            const realDuration = active.duration ?? storeTrack.duration;
            const merged = realDuration > 0 && realDuration !== storeTrack.duration
              ? { ...storeTrack, duration: realDuration }
              : storeTrack;
            setCurrentTrack(merged);
            // Also update the track in the master library so the seek bar is correct
            if (realDuration > 0 && realDuration !== storeTrack.duration) {
              const { tracks, setTracks } = useStore.getState();
              setTracks(tracks.map(t => t.id === merged.id ? merged : t));
            }
            addToHistory(storeTrack.id);
          } else {
            // Fallback: construct from TP data
            setCurrentTrack({
              id: (active.id as string) ?? active.url,
              url: active.url,
              title: active.title ?? 'Unknown',
              artist: active.artist ?? 'Unknown Artist',
              album: active.album ?? 'Unknown Album',
              artwork: (active.artwork as string) ?? null,
              duration: active.duration ?? 0,
              bpm: null,
              key: null,
              localLrcPath: null,
            });
          }
        }
      }

      if (event.type === Event.PlaybackState) {
        setIsPlaying(event.state === State.Playing);
      }
    },
  );

  // Poll position/duration
  const progress = useTPProgress(500);
  useEffect(() => {
    setPosition(progress.position);
    setDuration(progress.duration);
  }, [progress.position, progress.duration]);
}

// ─── Playback service handler (called by TrackPlayer background service) ──────
export async function playbackService() {
  TrackPlayer.addEventListener(Event.RemotePlay, () => TrackPlayer.play());
  TrackPlayer.addEventListener(Event.RemotePause, () => TrackPlayer.pause());
  TrackPlayer.addEventListener(Event.RemoteStop, () => TrackPlayer.stop());
  TrackPlayer.addEventListener(Event.RemoteNext, () => TrackPlayer.skipToNext());
  TrackPlayer.addEventListener(Event.RemotePrevious, async () => {
    const { position } = await TrackPlayer.getProgress();
    if (position > 3) {
      TrackPlayer.seekTo(0);
    } else {
      TrackPlayer.skipToPrevious();
    }
  });
  TrackPlayer.addEventListener(Event.RemoteSeek, (e) => TrackPlayer.seekTo(e.position));
  TrackPlayer.addEventListener(Event.RemoteDuck, async (e) => {
    if (e.permanent) {
      TrackPlayer.stop();
    } else if (e.paused) {
      TrackPlayer.pause();
    } else {
      TrackPlayer.play();
    }
  });
}

// ─── Crossfade ─────────────────────────────────────────────────────────────────
// Single-player crossfade: fade out → skip to next → fade in.
// durationSecs is spread equally across fade-out and fade-in halves.
let _crossfadeActive = false;

export function isCrossfading(): boolean {
  return _crossfadeActive;
}

export async function startCrossfade(durationSecs: number): Promise<void> {
  if (_crossfadeActive) return;
  _crossfadeActive = true;

  const STEPS = 30;
  const halfMs = (durationSecs * 500) / STEPS;   // half duration per half
  const baseVol = useStore.getState().volume;

  const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

  try {
    // Fade out
    for (let i = STEPS; i >= 0; i--) {
      if (!_crossfadeActive) break;
      await TrackPlayer.setVolume((i / STEPS) * baseVol);
      await sleep(halfMs);
    }

    try { await TrackPlayer.skipToNext(); } catch { /* end of queue — stop */ await TrackPlayer.stop(); }

    // Fade in
    for (let i = 0; i <= STEPS; i++) {
      if (!_crossfadeActive) break;
      await TrackPlayer.setVolume((i / STEPS) * baseVol);
      await sleep(halfMs);
    }

    // Restore exact volume in case of float drift
    await TrackPlayer.setVolume(baseVol);
  } finally {
    _crossfadeActive = false;
  }
}

export function cancelCrossfade(): void {
  _crossfadeActive = false;
}

// ─── Sleep timer ───────────────────────────────────────────────────────────────
let _sleepTimerHandle: ReturnType<typeof setTimeout> | null = null;

export function setSleepTimer(minutes: number | null): void {
  // Clear any existing timer
  if (_sleepTimerHandle !== null) {
    clearTimeout(_sleepTimerHandle);
    _sleepTimerHandle = null;
  }
  useStore.getState().setSleepTimerEnd(null);

  if (!minutes) return;

  const endsAt = Date.now() + minutes * 60 * 1000;
  useStore.getState().setSleepTimerEnd(endsAt);

  _sleepTimerHandle = setTimeout(async () => {
    _sleepTimerHandle = null;
    useStore.getState().setSleepTimerEnd(null);
    await TrackPlayer.pause();
  }, minutes * 60 * 1000);
}

export function clearSleepTimer(): void {
  setSleepTimer(null);
}
