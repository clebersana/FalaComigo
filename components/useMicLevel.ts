import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import {
  getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioStream,
} from 'expo-audio';
import { levelDbFromPcm } from './VoiceDetector';
import type { MicLevelApi, MicLevelCallback, MicPermission } from './useMicLevel.types';

/**
 * Versão do Android e do iOS: usa o `useAudioStream` do expo-audio (SDK 57), que entrega o áudio
 * do microfone em blocos na memória. Calculamos só o volume de cada bloco e descartamos o resto:
 * nenhum arquivo é gravado.
 * (Na web o `useAudioStream` não faz nada; lá vale o arquivo useMicLevel.web.ts.)
 */

function toPermission(response: { granted: boolean; canAskAgain: boolean; status?: string }): MicPermission {
  if (response.granted) return 'granted';
  if (!response.canAskAgain) return 'blocked';
  return response.status === 'denied' ? 'denied' : 'unknown';
}

export function useMicLevel(): MicLevelApi {
  const [permission, setPermission] = useState<MicPermission>('unknown');
  const callbackRef = useRef<MicLevelCallback | null>(null);

  const { stream, isStreaming } = useAudioStream({
    sampleRate: 16000, // sobra para medir volume e deixa os blocos pequenos
    channels: 1,
    encoding: 'int16',
    onBuffer: (buffer) => {
      callbackRef.current?.(levelDbFromPcm(buffer.data, 'int16'), Date.now());
    },
  });

  const checkPermission = useCallback(async (): Promise<MicPermission> => {
    try {
      const result = toPermission(await getRecordingPermissionsAsync());
      setPermission(result);
      return result;
    } catch {
      setPermission('unavailable');
      return 'unavailable';
    }
  }, []);

  const requestPermission = useCallback(async (): Promise<MicPermission> => {
    try {
      const result = toPermission(await requestRecordingPermissionsAsync());
      setPermission(result);
      return result;
    } catch {
      setPermission('unavailable');
      return 'unavailable';
    }
  }, []);

  const stop = useCallback(() => {
    callbackRef.current = null;
    try {
      stream.stop();
    } catch {}
    if (Platform.OS === 'ios') {
      setAudioModeAsync({ allowsRecording: false }).catch(() => {});
    }
  }, [stream]);

  const start = useCallback(
    async (onLevel: MicLevelCallback): Promise<boolean> => {
      callbackRef.current = onLevel;
      try {
        if (Platform.OS === 'ios') {
          await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
        }
        await stream.start();
        return true;
      } catch (e) {
        console.warn('[useMicLevel] não foi possível abrir o microfone:', e);
        callbackRef.current = null;
        return false;
      }
    },
    [stream]
  );

  // Ao sair da tela o microfone fecha.
  useEffect(() => {
    return () => {
      callbackRef.current = null;
      try {
        stream.stop();
      } catch {}
    };
  }, [stream]);

  return { permission, isListening: isStreaming, checkPermission, requestPermission, start, stop };
}
