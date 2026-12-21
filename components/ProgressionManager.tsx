import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ROUTINE_CONFIG, RoutineDay, RoutinePhase, RoutineNode, LocationKey } from '../data/routineConfig';
import { TRAIL_START, TrailProgress, advance, jumpTo, normalizeProgress } from '../data/trailProgress';

const STORAGE_KEY = '@fala_comigo_routine_v1';

interface ProgressionContextData {
  isLoading: boolean;
  currentDay: RoutineDay;
  currentPhase: RoutinePhase;
  currentNode: RoutineNode;
  currentLocation: LocationKey;

  /** Onde o ratinho está (posições dentro de ROUTINE_CONFIG). */
  dayIndex: number;
  phaseIndex: number;
  nodeIndex: number;
  /** Voltas completas já dadas na trilha (0 = primeira volta). */
  lap: number;
  /** A trilha acabou de dar a volta e a comemoração ainda não foi mostrada. */
  lapCelebrationPending: boolean;

  // Ações
  /** A atividade atual foi concluída: segue para a próxima (depois da última, volta ao Dia 1). */
  completeCurrentActivity: () => Promise<void>;
  /** Leva o ratinho de volta ao começo de um momento anterior. Devolve false se o ponto não é anterior. */
  goToPhase: (dayIndex: number, phaseIndex: number) => boolean;
  /** A comemoração da volta já foi vista. */
  acknowledgeLap: () => void;
  resetProgress: () => void; // Apenas para debug/admin
}

const ProgressionContext = createContext<ProgressionContextData | null>(null);

export const useProgression = () => {
  const ctx = useContext(ProgressionContext);
  if (!ctx) throw new Error("useProgression deve ser usado dentro do ProgressionProvider");
  return ctx;
};

export const ProgressionProvider = ({ children }: { children: React.ReactNode }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [progress, setProgress] = useState<TrailProgress>(TRAIL_START);
  // O que vale é sempre o último valor, mesmo que duas ações cheguem antes de o React redesenhar.
  const latest = useRef<TrailProgress>(TRAIL_START);

  useEffect(() => {
    const loadProgress = async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) {
          // Também aceita o formato antigo (sem voltas) e posições que não existem mais
          latest.current = normalizeProgress(JSON.parse(saved));
          setProgress(latest.current);
        }
      } catch (e) {
        console.warn("Erro ao carregar progressão:", e);
      } finally {
        setIsLoading(false);
      }
    };
    loadProgress();
  }, []);

  /** Salva no disco primeiro e só então avisa a tela (é isso que faz o ratinho andar no mapa). */
  const commit = useCallback(async (next: TrailProgress) => {
    latest.current = next;
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (e) {
      console.warn("Erro ao salvar progressão:", e);
    }
    // latest.current e não next: se outra ação chegou enquanto salvava, a tela mostra a mais nova
    setProgress(latest.current);
  }, []);

  const completeCurrentActivity = useCallback(() => commit(advance(latest.current)), [commit]);

  const goToPhase = useCallback((dayIndex: number, phaseIndex: number) => {
    const next = jumpTo(latest.current, { dayIndex, phaseIndex });
    if (!next) return false;
    commit(next);
    return true;
  }, [commit]);

  const acknowledgeLap = useCallback(() => {
    if (!latest.current.lapCelebrationPending) return;
    commit({ ...latest.current, lapCelebrationPending: false });
  }, [commit]);

  const resetProgress = useCallback(() => {
    commit(TRAIL_START);
  }, [commit]);

  const value = useMemo<ProgressionContextData | null>(() => {
    const currentDay = ROUTINE_CONFIG[progress.dayIndex];
    const currentPhase = currentDay.phases[progress.phaseIndex];
    const currentNode = currentPhase.nodes[progress.nodeIndex];
    return {
      isLoading,
      currentDay,
      currentPhase,
      currentNode,
      currentLocation: currentPhase.location,
      dayIndex: progress.dayIndex,
      phaseIndex: progress.phaseIndex,
      nodeIndex: progress.nodeIndex,
      lap: progress.lap,
      lapCelebrationPending: progress.lapCelebrationPending,
      completeCurrentActivity,
      goToPhase,
      acknowledgeLap,
      resetProgress,
    };
  }, [isLoading, progress, completeCurrentActivity, goToPhase, acknowledgeLap, resetProgress]);

  if (isLoading || !value) return null; // Or LoadingScreen

  return (
    <ProgressionContext.Provider value={value}>
      {children}
    </ProgressionContext.Provider>
  );
};
