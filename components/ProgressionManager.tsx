import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ROUTINE_CONFIG, RoutineDay, RoutinePhase, RoutineNode, LocationKey } from '../data/routineConfig';

interface ProgressionData {
  dayIndex: number;
  phaseIndex: number;
  nodeIndex: number;
}

interface ProgressionContextData {
  isLoading: boolean;
  currentDay: RoutineDay;
  currentPhase: RoutinePhase;
  currentNode: RoutineNode;
  currentLocation: LocationKey;
  
  // Ações
  completeCurrentActivity: () => void;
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
  const [progress, setProgress] = useState<ProgressionData>({ dayIndex: 0, phaseIndex: 0, nodeIndex: 0 });

  useEffect(() => {
    loadProgress();
  }, []);

  const loadProgress = async () => {
    try {
      const saved = await AsyncStorage.getItem('@fala_comigo_routine_v1');
      if (saved) {
        setProgress(JSON.parse(saved));
      }
    } catch (e) {
      console.warn("Erro ao carregar progressão:", e);
    } finally {
      setIsLoading(false);
    }
  };

  const saveProgress = (newProgress: ProgressionData) => {
    // Atualiza React UI instantaneamente
    setProgress(newProgress);
    // Salva silenciosamente
    AsyncStorage.setItem('@fala_comigo_routine_v1', JSON.stringify(newProgress)).catch((e) => {
      console.warn("Erro ao salvar progressão:", e);
    });
  };

  const completeCurrentActivity = async () => {
    let nextProg = { ...progress };

    let { dayIndex, phaseIndex, nodeIndex } = nextProg;
    
    const day = ROUTINE_CONFIG[dayIndex];
    if (!day) return; 
    
    const phase = day.phases[phaseIndex];
    if (!phase) return;

    nodeIndex++;
    
    if (nodeIndex >= phase.nodes.length) {
      nodeIndex = 0;
      phaseIndex++;
      
      if (phaseIndex >= day.phases.length) {
        phaseIndex = 0;
        dayIndex++;
        if (dayIndex >= ROUTINE_CONFIG.length) {
          // Loop infinito! Voltamos ao Dia 1 quando a criança completa tudo.
          dayIndex = 0;
          phaseIndex = 0;
          nodeIndex = 0;
        }
      }
    }

    nextProg = { dayIndex, phaseIndex, nodeIndex };
    
    // 1. Salva no disco FIRMEMENTE primeiro
    try {
      await AsyncStorage.setItem('@fala_comigo_routine_v1', JSON.stringify(nextProg));
    } catch(e) { console.warn(e); }
    
    // 2. Avisa os ouvintes do React (Isso desencadeia a mudança no mapa)
    setProgress(nextProg);
  };

  const resetProgress = () => {
    saveProgress({ dayIndex: 0, phaseIndex: 0, nodeIndex: 0 });
  };

  if (isLoading) return null; // Or LoadingScreen

  // Fallbacks super seguros em caso de dados corrompidos
  const safeDayIndex = Math.min(progress.dayIndex, ROUTINE_CONFIG.length - 1);
  const currentDay = ROUTINE_CONFIG[safeDayIndex];
  
  const safePhaseIndex = Math.min(progress.phaseIndex, currentDay.phases.length - 1);
  const currentPhase = currentDay.phases[safePhaseIndex];

  const safeNodeIndex = Math.min(progress.nodeIndex, currentPhase.nodes.length - 1);
  const currentNode = currentPhase.nodes[safeNodeIndex];

  const currentLocation = currentPhase.location;

  return (
    <ProgressionContext.Provider 
      value={{
        isLoading,
        currentDay,
        currentPhase,
        currentNode,
        currentLocation,
        completeCurrentActivity,
        resetProgress
      }}
    >
      {children}
    </ProgressionContext.Provider>
  );
};
