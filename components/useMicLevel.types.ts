/**
 * Microfone só para medir o volume da voz (nada é gravado nem enviado).
 *
 * - 'unknown'     ainda não perguntamos
 * - 'granted'     liberado
 * - 'denied'      negado, mas o sistema deixa perguntar de novo
 * - 'blocked'     negado de vez: só nas configurações do aparelho (ou do navegador)
 * - 'unavailable' o aparelho/navegador não tem como usar o microfone
 */
export type MicPermission = 'unknown' | 'granted' | 'denied' | 'blocked' | 'unavailable';

/** Recebe o nível (dBFS) de cerca de 100 em 100 ms e a hora em ms. */
export type MicLevelCallback = (levelDb: number, nowMs: number) => void;

export interface MicLevelApi {
  permission: MicPermission;
  isListening: boolean;
  /** Só consulta, sem abrir a janela de permissão. */
  checkPermission(): Promise<MicPermission>;
  /** Abre a janela de permissão do sistema (se ainda for possível). */
  requestPermission(): Promise<MicPermission>;
  /** Começa a medir. Devolve false se não conseguiu (sem permissão, microfone ocupado...). */
  start(onLevel: MicLevelCallback): Promise<boolean>;
  stop(): void;
}
