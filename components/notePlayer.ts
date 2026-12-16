import { Platform } from 'react-native';
import * as expoAudio from 'expo-audio';
import { PianoKeyDef } from '../data/boquinhasProgression';
import { resolveAssetUri } from './VoiceManager';

type Note = PianoKeyDef['note'];

// Mesmos timbres de xilofone do Bolhas Musicais (gerados por gen_xylo.js).
const NOTE_SOUNDS: Record<Note, any> = {
  'Dó': require('../assets/sounds/do.wav'),
  'Ré': require('../assets/sounds/re.wav'),
  'Mi': require('../assets/sounds/mi.wav'),
  'Sol': require('../assets/sounds/sol.wav'),
  'Lá': require('../assets/sounds/la.wav'),
};

// Um pouco mais baixo que o padrão: a nota acompanha a voz, não compete com ela.
const NOTE_VOLUME = 0.6;

let current: { stop: () => void } | null = null;

export function stopNote(): void {
  current?.stop();
  current = null;
}

/** Toca a nota da tecla. Uma nota por vez: tocar outra corta a anterior. */
export function playNote(note: Note): void {
  stopNote();
  try {
    if (Platform.OS === 'web') {
      const audio = new Audio(resolveAssetUri(NOTE_SOUNDS[note]));
      audio.volume = NOTE_VOLUME;
      audio.play().catch((err: unknown) => console.warn('[notePlayer] web play error:', err));
      current = {
        stop: () => {
          try {
            audio.pause();
            audio.currentTime = 0;
          } catch {}
        },
      };
      return;
    }

    const player = expoAudio.createAudioPlayer(NOTE_SOUNDS[note]);
    player.volume = NOTE_VOLUME;
    player.play();
    const cleanup = setTimeout(() => {
      try {
        player.remove();
      } catch {}
    }, 1800);
    current = {
      stop: () => {
        clearTimeout(cleanup);
        try {
          player.remove();
        } catch {}
      },
    };
  } catch (e) {
    console.warn('[notePlayer] não foi possível tocar a nota:', e);
  }
}
