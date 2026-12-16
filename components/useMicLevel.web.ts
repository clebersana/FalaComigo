import { useCallback, useEffect, useRef, useState } from 'react';
import { levelDbFromPcm } from './VoiceDetector';
import type { MicLevelApi, MicLevelCallback, MicPermission } from './useMicLevel.types';

/**
 * Versão da web (usada na prévia no navegador). O `useAudioStream` do expo-audio ainda não faz nada
 * na web, então medimos o volume direto com a Web Audio API. Nada é gravado: só o nível sai daqui.
 * O navegador só libera o microfone em páginas seguras (https) e, se a página estiver dentro de
 * outra, quando essa permitir; do contrário o jogo segue só com o toque.
 */

interface Resources {
  stream?: MediaStream;
  context?: AudioContext;
  timer?: ReturnType<typeof setInterval>;
}

function hasMicApi(): boolean {
  return typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
}

export function useMicLevel(): MicLevelApi {
  const [permission, setPermission] = useState<MicPermission>('unknown');
  const [isListening, setIsListening] = useState(false);
  const resources = useRef<Resources>({});

  const checkPermission = useCallback(async (): Promise<MicPermission> => {
    if (!hasMicApi()) {
      setPermission('unavailable');
      return 'unavailable';
    }
    try {
      const status = await navigator.permissions.query({ name: 'microphone' as PermissionName });
      const result: MicPermission = status.state === 'granted' ? 'granted' : status.state === 'denied' ? 'blocked' : 'unknown';
      setPermission(result);
      return result;
    } catch {
      return 'unknown'; // alguns navegadores não deixam consultar sem perguntar
    }
  }, []);

  const requestPermission = useCallback(async (): Promise<MicPermission> => {
    if (!hasMicApi()) {
      setPermission('unavailable');
      return 'unavailable';
    }
    try {
      const probe = await navigator.mediaDevices.getUserMedia({ audio: true });
      probe.getTracks().forEach((track) => track.stop());
      setPermission('granted');
      return 'granted';
    } catch (e) {
      const name = (e as { name?: string })?.name;
      const result: MicPermission = name === 'NotFoundError' ? 'unavailable' : 'blocked';
      setPermission(result);
      return result;
    }
  }, []);

  const stop = useCallback(() => {
    const { stream, context, timer } = resources.current;
    if (timer) clearInterval(timer);
    stream?.getTracks().forEach((track) => track.stop());
    context?.close().catch(() => {});
    resources.current = {};
    setIsListening(false);
  }, []);

  const start = useCallback(
    async (onLevel: MicLevelCallback): Promise<boolean> => {
      stop();
      if (!hasMicApi()) {
        setPermission('unavailable');
        return false;
      }
      try {
        // Sem corte automático de ruído nem ganho automático: queremos o volume "de verdade".
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        });
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        const context: AudioContext = new AudioContextClass();
        await context.resume().catch(() => {});
        const analyser = context.createAnalyser();
        analyser.fftSize = 2048;
        context.createMediaStreamSource(stream).connect(analyser); // não liga na saída: sem eco
        const samples = new Float32Array(analyser.fftSize);
        const timer = setInterval(() => {
          analyser.getFloatTimeDomainData(samples);
          onLevel(levelDbFromPcm(samples.buffer as ArrayBuffer, 'float32'), Date.now());
        }, 100);
        resources.current = { stream, context, timer };
        setIsListening(true);
        setPermission('granted');
        return true;
      } catch (e) {
        const name = (e as { name?: string })?.name;
        setPermission(name === 'NotFoundError' ? 'unavailable' : 'blocked');
        return false;
      }
    },
    [stop]
  );

  useEffect(() => stop, [stop]);

  return { permission, isListening, checkPermission, requestPermission, start, stop };
}
