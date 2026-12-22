import { HelpStage, KEY_COUNT } from '../data/boquinhasProgression';

/**
 * Retirada gradual da ajuda. A cada vez que ela completa as 5 teclas a etapa sobe e a ajuda diminui:
 *
 * 1. Ajuda total: as teclas aparecem uma a uma; o app faz a boquinha e o som primeiro; só a tecla
 *    da vez fica acesa.
 * 2. Só a boquinha: todas as teclas aparecem e o app só mostra a boquinha (sem falar antes).
 * 3. Só a letra e a cor: sem boquinha como dica, na ordem embaralhada. A boquinha aparece depois
 *    que ela acerta, para reforçar a ligação entre letra, som e boca.
 *
 * Exceção: nas VOGAIS (o primeiro contato dela com os sons) o app faz sempre a demonstração antes de
 * pedir cada tecla — mostra a boquinha, toca a nota e fala o som — em qualquer etapa. Ali a ajuda que
 * vai saindo é a que fica durante a tentativa (boquinhas nas teclas, tecla acesa, ordem fixa).
 */
export interface HelpConfig {
  stage: HelpStage;
  /** As teclas entram uma a uma, à medida que viram a tecla da vez. */
  revealKeysGradually: boolean;
  /** Desenho da boquinha dentro de cada tecla. */
  showMouthOnKeys: boolean;
  /** Boquinha grande no palco como dica, antes de ela agir. */
  showMouthCue: boolean;
  /** O app faz o som (voz + nota) antes de esperar por ela. */
  modelBeforeAttempt: boolean;
  /** A tecla da vez pulsa e as outras ficam mais apagadas. */
  highlightTarget: boolean;
  shuffleOrder: boolean;
  /** Quanto tempo de som contínuo conta como "ela falou" (gatilho por voz). */
  minVoiceMs: number;
}

const CONFIGS: Record<HelpStage, HelpConfig> = {
  1: {
    stage: 1,
    revealKeysGradually: true,
    showMouthOnKeys: true,
    showMouthCue: true,
    modelBeforeAttempt: true,
    highlightTarget: true,
    shuffleOrder: false,
    minVoiceMs: 250,
  },
  2: {
    stage: 2,
    revealKeysGradually: false,
    showMouthOnKeys: true,
    showMouthCue: true,
    modelBeforeAttempt: false,
    highlightTarget: true,
    shuffleOrder: false,
    minVoiceMs: 400,
  },
  3: {
    stage: 3,
    revealKeysGradually: false,
    showMouthOnKeys: false,
    showMouthCue: false,
    modelBeforeAttempt: false,
    highlightTarget: false,
    shuffleOrder: true,
    minVoiceMs: 600,
  },
};

/**
 * Famílias em que a demonstração antes de cada tecla fica em todas as etapas. Para estender a outra
 * família (ou a todas), basta acrescentar o `id` dela aqui.
 */
export const ALWAYS_MODELED_FAMILIES: readonly string[] = ['vogais_base'];

export function isAlwaysModeled(familyId?: string): boolean {
  return familyId !== undefined && ALWAYS_MODELED_FAMILIES.includes(familyId);
}

/** A ajuda da etapa. `familyId` é o id da família de sons ('vogais_base', 'p', 'b'...). */
export function helpConfigFor(stage: HelpStage, familyId?: string): HelpConfig {
  const config = CONFIGS[stage];
  if (config.modelBeforeAttempt || !isAlwaysModeled(familyId)) return config;
  return { ...config, modelBeforeAttempt: true };
}

/** Ordem em que as teclas viram a tecla da vez. Embaralha só na etapa em que isso está ligado. */
export function buildChallengeOrder(config: HelpConfig, rng: () => number = Math.random): number[] {
  const order = Array.from({ length: KEY_COUNT }, (_, i) => i);
  if (!config.shuffleOrder) return order;
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/** Quais teclas aparecem no desafio `challengeIndex` (0 a 4). */
export function visibleKeys(config: HelpConfig, order: number[], challengeIndex: number): boolean[] {
  if (!config.revealKeysGradually) return order.map(() => true);
  const shown = new Set(order.slice(0, challengeIndex + 1));
  return Array.from({ length: KEY_COUNT }, (_, i) => shown.has(i));
}
