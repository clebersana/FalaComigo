import { Platform } from 'react-native';
import { Asset } from 'expo-asset';
import * as expoAudio from 'expo-audio';
import * as Speech from 'expo-speech';
import { BOQUINHAS_SONS } from './boquinhasSons';

// Mapeamento dos arquivos estáticos MP3 gerados
const OFFLINE_VOICES: Record<string, any> = {
  // Elogios
  'elogio_otimo': require('../assets/sounds/madrinha/elogio_otimo.mp3'),
  'elogio_perfeito': require('../assets/sounds/madrinha/elogio_perfeito.mp3'),
  'elogio_incrivel': require('../assets/sounds/madrinha/elogio_incrivel.mp3'),
  'elogio_parabens': require('../assets/sounds/madrinha/elogio_parabens.mp3'),
  'elogio_muito_bem': require('../assets/sounds/madrinha/elogio_muito_bem.mp3'),
  'elogio_arrasou': require('../assets/sounds/madrinha/elogio_arrasou.mp3'),
  'elogio_sensacional': require('../assets/sounds/madrinha/elogio_sensacional.mp3'),

  // Jogo das Frutas / Vegetais
  'frutas_venceu': require('../assets/sounds/madrinha/frutas_venceu.mp3'),

  // Roupas
  'roupas_instrucao': require('../assets/sounds/madrinha/roupas_instrucao.mp3'),
  'roupas_arrastar': require('../assets/sounds/madrinha/roupas_arrastar.mp3'),
  'roupas_venceu': require('../assets/sounds/madrinha/roupas_venceu.mp3'),
  'roupas_tente_novamente': require('../assets/sounds/madrinha/roupas_tente_novamente.mp3'),

  // Formas
  'formas_instrucao': require('../assets/sounds/madrinha/formas_instrucao.mp3'),
  'formas_tente_novamente': require('../assets/sounds/madrinha/formas_tente_novamente.mp3'),
  'formas_venceu': require('../assets/sounds/madrinha/formas_venceu.mp3'),

  // Bolhas
  'bolhas_instrucao': require('../assets/sounds/madrinha/bolhas_instrucao.mp3'),
  'bolhas_instrucao_ordem': require('../assets/sounds/madrinha/bolhas_instrucao_ordem.mp3'),
  'bolhas_venceu': require('../assets/sounds/madrinha/bolhas_venceu.mp3'),

  // Bolhas Musicais
  'bolhas_musicais_instrucao': require('../assets/sounds/madrinha/bolhas_musicais_instrucao.mp3'),
  'bolhas_musicais_instrucao_ordem': require('../assets/sounds/madrinha/bolhas_musicais_instrucao_ordem.mp3'),
  'bolhas_musicais_venceu': require('../assets/sounds/madrinha/bolhas_musicais_venceu.mp3'),

  // Sala / Janela do Tempo
  'sala_nivel1': require('../assets/sounds/madrinha/sala_nivel1.mp3'),
  'sala_nivel2': require('../assets/sounds/madrinha/sala_nivel2.mp3'),
  'sala_nivel3': require('../assets/sounds/madrinha/sala_nivel3.mp3'),
  'sala_nivel4': require('../assets/sounds/madrinha/sala_nivel4.mp3'),
  'sala_nivel5': require('../assets/sounds/madrinha/sala_nivel5.mp3'),
  'sala_fim': require('../assets/sounds/madrinha/sala_fim.mp3'),
  'sala_tente_novamente': require('../assets/sounds/madrinha/sala_tente_novamente.mp3'),

  // Números
  'numero_1': require('../assets/sounds/madrinha/numero_1.mp3'),
  'numero_2': require('../assets/sounds/madrinha/numero_2.mp3'),
  'numero_3': require('../assets/sounds/madrinha/numero_3.mp3'),
  'numero_4': require('../assets/sounds/madrinha/numero_4.mp3'),
  'numero_5': require('../assets/sounds/madrinha/numero_5.mp3'),
  'numero_6': require('../assets/sounds/madrinha/numero_6.mp3'),
  'numero_7': require('../assets/sounds/madrinha/numero_7.mp3'),
  'numero_8': require('../assets/sounds/madrinha/numero_8.mp3'),
  'numero_9': require('../assets/sounds/madrinha/numero_9.mp3'),

  // Notas
  'nota_do': require('../assets/sounds/madrinha/nota_do.mp3'),
  'nota_re': require('../assets/sounds/madrinha/nota_re.mp3'),
  'nota_mi': require('../assets/sounds/madrinha/nota_mi.mp3'),
  'nota_fa': require('../assets/sounds/madrinha/nota_fa.mp3'),
  'nota_sol': require('../assets/sounds/madrinha/nota_sol.mp3'),
  'nota_la': require('../assets/sounds/madrinha/nota_la.mp3'),
  'nota_si': require('../assets/sounds/madrinha/nota_si.mp3'),

  // --- Fonoestimulação Silábica Neurais ---
  'silaba_morango': require('../assets/sounds/madrinha/silaba_morango.mp3'),
  'silaba_banana': require('../assets/sounds/madrinha/silaba_banana.mp3'),
  'silaba_uva': require('../assets/sounds/madrinha/silaba_uva.mp3'),
  'silaba_maca': require('../assets/sounds/madrinha/silaba_maca.mp3'),
  'silaba_pera': require('../assets/sounds/madrinha/silaba_pera.mp3'),
  'silaba_laranja': require('../assets/sounds/madrinha/silaba_laranja.mp3'),
  'silaba_limao': require('../assets/sounds/madrinha/silaba_limao.mp3'),
  'silaba_abacaxi': require('../assets/sounds/madrinha/silaba_abacaxi.mp3'),
  
  'silaba_cenoura': require('../assets/sounds/madrinha/silaba_cenoura.mp3'),
  'silaba_tomate': require('../assets/sounds/madrinha/silaba_tomate.mp3'),
  'silaba_alface': require('../assets/sounds/madrinha/silaba_alface.mp3'),
  'silaba_pepino': require('../assets/sounds/madrinha/silaba_pepino.mp3'),
  'silaba_berinjela': require('../assets/sounds/madrinha/silaba_berinjela.mp3'),
  'silaba_abobora': require('../assets/sounds/madrinha/silaba_abobora.mp3'),
  'silaba_cebola': require('../assets/sounds/madrinha/silaba_cebola.mp3'),
  'silaba_brocolis': require('../assets/sounds/madrinha/silaba_brocolis.mp3'),

  'silaba_circulo': require('../assets/sounds/madrinha/silaba_circulo.mp3'),
  'silaba_triangulo': require('../assets/sounds/madrinha/silaba_triangulo.mp3'),
  'silaba_quadrado': require('../assets/sounds/madrinha/silaba_quadrado.mp3'),
  'silaba_retangulo': require('../assets/sounds/madrinha/silaba_retangulo.mp3'),
  'silaba_coracao': require('../assets/sounds/madrinha/silaba_coracao.mp3'),
  'silaba_estrela': require('../assets/sounds/madrinha/silaba_estrela.mp3'),
  'silaba_nuvem': require('../assets/sounds/madrinha/silaba_nuvem.mp3'),
  'silaba_oval': require('../assets/sounds/madrinha/silaba_oval.mp3'),
  'silaba_rosto': require('../assets/sounds/madrinha/silaba_rosto.mp3'),
  'silaba_hexagono': require('../assets/sounds/madrinha/silaba_hexagono.mp3'),
  'silaba_losango': require('../assets/sounds/madrinha/silaba_losango.mp3'),
  'silaba_cruz': require('../assets/sounds/madrinha/silaba_cruz.mp3'),
  'silaba_lua': require('../assets/sounds/madrinha/silaba_lua.mp3'),
  'silaba_gota': require('../assets/sounds/madrinha/silaba_gota.mp3'),
  'silaba_flor': require('../assets/sounds/madrinha/silaba_flor.mp3'),
  'silaba_seta': require('../assets/sounds/madrinha/silaba_seta.mp3'),

  'silaba_chapeu': require('../assets/sounds/madrinha/silaba_chapeu.mp3'),
  'silaba_camisa': require('../assets/sounds/madrinha/silaba_camisa.mp3'),
  'silaba_colete': require('../assets/sounds/madrinha/silaba_colete.mp3'),
  'silaba_casaco': require('../assets/sounds/madrinha/silaba_casaco.mp3'),
  'silaba_calca': require('../assets/sounds/madrinha/silaba_calca.mp3'),
  'silaba_luvas': require('../assets/sounds/madrinha/silaba_luvas.mp3'),
  'silaba_meias': require('../assets/sounds/madrinha/silaba_meias.mp3'),
  'silaba_sapatos': require('../assets/sounds/madrinha/silaba_sapatos.mp3'),

  'silaba_sol': require('../assets/sounds/madrinha/silaba_sol.mp3'),
  'silaba_nuvem-chuva': require('../assets/sounds/madrinha/silaba_nuvem-chuva.mp3'),
  'silaba_guarda-chuva': require('../assets/sounds/madrinha/silaba_guarda-chuva.mp3'),
  'silaba_oculos': require('../assets/sounds/madrinha/silaba_oculos.mp3'),
  'silaba_pijama': require('../assets/sounds/madrinha/silaba_pijama.mp3')
};

// Piano das Boquinhas: uma gravação por vogal/sílaba ('silaba_pu', 'silaba_bo'...), geradas por
// generate_boquinhas_sons.py. Se faltar alguma, playSyllables usa a voz do aparelho só nela.
for (const [key, asset] of Object.entries(BOQUINHAS_SONS)) {
  OFFLINE_VOICES[`silaba_${key}`] = asset;
}

const ELOGIOS_KEYS = [
  'elogio_otimo',
  'elogio_perfeito',
  'elogio_incrivel',
  'elogio_parabens',
  'elogio_muito_bem',
  'elogio_arrasou',
  'elogio_sensacional'
];

let htmlAudio: any = null;
let activePlayer: any = null;

export function resolveAssetUri(assetModule: any): string {
  if (!assetModule) return '';
  if (typeof assetModule === 'string') return assetModule;
  if (assetModule.uri) return assetModule.uri;
  if (assetModule.localUri) return assetModule.localUri;
  
  try {
    const asset = Asset.fromModule(assetModule);
    return asset.uri || asset.localUri || '';
  } catch (e) {
    console.warn('[VoiceManager] Asset resolution error:', e);
    return '';
  }
}

export function stopVoice() {
  if (Platform.OS === 'web' && htmlAudio) {
    try {
      htmlAudio.pause();
      htmlAudio.currentTime = 0;
    } catch (e) {}
    htmlAudio = null;
  }

  if (activePlayer) {
    try {
      activePlayer.remove();
    } catch (e) {}
    activePlayer = null;
  }

  try {
    Speech.stop();
  } catch (e) {}
}

export function playOfflineVoice(voiceKey: string, fallbackText?: string): boolean {
  stopVoice();

  const asset = OFFLINE_VOICES[voiceKey];
  if (asset) {
    if (Platform.OS === 'web') {
      try {
        const src = resolveAssetUri(asset);
        if (src) {
          htmlAudio = new Audio(src);
          htmlAudio.play().catch((err: any) => {
            console.warn('[VoiceManager] Web Audio play error:', err);
            if (fallbackText) {
              Speech.speak(fallbackText, { language: 'pt-BR', rate: 0.82 });
            }
          });
          return true;
        }
      } catch (e) {
        console.warn('[VoiceManager] Web Audio catch:', e);
      }
    } else {
      try {
        const player = expoAudio.createAudioPlayer(asset);
        activePlayer = player;
        player.play();
        return true;
      } catch (e) {
        console.warn(`[VoiceManager] Falha ao tocar áudio nativo '${voiceKey}':`, e);
      }
    }
  }

  if (fallbackText) {
    Speech.speak(fallbackText, { language: 'pt-BR', rate: 0.82 });
  }

  return false;
}

export function playSyllables(itemKey: string, syllablesArray: string[]): boolean {
  stopVoice();

  const syllableKey = `silaba_${itemKey.toLowerCase()}`;
  const asset = OFFLINE_VOICES[syllableKey];
  // Usa espaço sem hífens para o fallback nunca ler a palavra "hífen"
  const fallbackText = syllablesArray ? syllablesArray.join(' ') : itemKey;

  if (asset) {
    if (Platform.OS === 'web') {
      try {
        const src = resolveAssetUri(asset);
        if (src) {
          htmlAudio = new Audio(src);
          htmlAudio.play().catch((err: any) => {
            console.warn('[VoiceManager] Web Syllables Audio play error:', err);
            Speech.speak(fallbackText, { language: 'pt-BR', rate: 0.60 });
          });
          return true;
        }
      } catch (e) {
        console.warn('[VoiceManager] Web Syllables catch:', e);
      }
    } else {
      try {
        const player = expoAudio.createAudioPlayer(asset);
        activePlayer = player;
        player.play();
        return true;
      } catch (e) {
        console.warn(`[VoiceManager] Falha ao tocar áudio nativo de sílaba '${syllableKey}':`, e);
      }
    }
  }

  Speech.speak(fallbackText, { language: 'pt-BR', rate: 0.60 });
  return false;
}

export function playRandomElogio(): string {
  const randomKey = ELOGIOS_KEYS[Math.floor(Math.random() * ELOGIOS_KEYS.length)];
  
  const labelMap: Record<string, string> = {
    'elogio_otimo': 'Ótimo',
    'elogio_perfeito': 'Perfeito',
    'elogio_incrivel': 'Incrível',
    'elogio_parabens': 'Parabéns',
    'elogio_muito_bem': 'Muito bem',
    'elogio_arrasou': 'Arrasou',
    'elogio_sensacional': 'Sensacional'
  };
  const humanText = labelMap[randomKey] || 'Muito bem';
  
  playOfflineVoice(randomKey, humanText);
  return humanText;
}
