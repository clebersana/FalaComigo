export type LocationKey = 'casa' | 'clinica' | 'escola';
export type GameId = 'roupas' | 'bolhas' | 'frutas' | 'formas' | 'bolhas_musicais' | 'boquinhas';

export interface RoutineNode {
  gameId: GameId;
  level: number;
}

export interface RoutinePhase {
  id: string;
  name: string;        // Ex: "Manhã", "Tarde", etc.
  description: string; // Ex: "Vamos acordar e trocar de roupa!"
  location: LocationKey;
  nodes: RoutineNode[];
}

export interface RoutineDay {
  dayId: string;
  title: string;
  phases: RoutinePhase[];
}

/**
 * Rotina estendida: 10 dias
 * Padrão temático diário:
 *   Manhã       (casa)    → roupas       (vestir-se)
 *   Meio-manhã  (clinica) → formas, depois boquinhas (terapia: olhar e fala)
 *   Almoço      (casa)    → frutas       (alimentação)
 *   Tarde       (escola)  → bolhas       (contar / números)
 *   Noite       (casa)    → bolhas_musicais (relaxar)
 *
 * O Piano das Boquinhas (boquinhas) é uma rodada por dia e NÃO segue os níveis abaixo: o jogo
 * guarda sozinho em que família de sons e em que etapa de ajuda ela está e continua dali, então o
 * "level" dele é só um número de preenchimento.
 *
 * Progressão:
 *   Dia 1   → Nível 1 em todos (introdução, única vez)
 *   Dias 2-3 → Nível 2 (2ª passagem)
 *   Dias 4-5 → Nível 3 (2 passagens)
 *   Dias 6-7 → Nível 4 (2 passagens)
 *   Dias 8-9 → Nível 5 (2 passagens)
 *   Dia 10  → Revisão mista (níveis 3-5)
 *
 * A trilha é infinita: depois da última atividade do Dia 10 o ratinho volta ao Dia 1 e começa uma
 * nova volta (ver data/trailProgress.ts). O adulto também pode devolver o ratinho a um momento
 * anterior pelo mapa; as estrelas e o número de voltas não mudam com isso.
 *
 * As Bolhas Musicais (bolhas_musicais) mudam de conteúdo a cada volta, com os mesmos níveis 1-5:
 * volta 0 = a escala (Dó a Dó agudo), volta 1 = "Parabéns pra Você" (a melodia, em 4 trechos; o
 * nível 5 é a música inteira), volta 2 = a escala de novo, e assim por diante
 * (ver cycleIndexForLap em data/bolhasMusicais.ts).
 */
export const ROUTINE_CONFIG: RoutineDay[] = [
  // ─────────────────────────────────────────
  // DIA 1 — INTRODUÇÃO (Nível 1 em tudo)
  // ─────────────────────────────────────────
  {
    dayId: "day_1",
    title: "Dia 1: Novas Descobertas",
    phases: [
      {
        id: "d1_p1", name: "Manhã",
        description: "Bom dia! Vamos começar o dia tirando o pijama.",
        location: "casa",
        nodes: [{ gameId: "roupas", level: 1 }]
      },
      {
        id: "d1_p2", name: "Meio da Manhã",
        description: "Hora da Terapia! Vamos treinar o olhar.",
        location: "clinica",
        nodes: [
          { gameId: "formas", level: 1 },
          { gameId: "boquinhas", level: 1 }
        ]
      },
      {
        id: "d1_p3", name: "Almoço",
        description: "Bateu a fome. Vamos descobrir frutas saudáveis?",
        location: "casa",
        nodes: [{ gameId: "frutas", level: 1 }]
      },
      {
        id: "d1_p4", name: "Tarde",
        description: "Brincadeira no corredor com bolhas de sabão!",
        location: "escola",
        nodes: [{ gameId: "bolhas", level: 1 }]
      },
      {
        id: "d1_p5", name: "Noite",
        description: "O dia foi cheio! Hora de um banho musical.",
        location: "casa",
        nodes: [{ gameId: "bolhas_musicais", level: 1 }]
      }
    ]
  },

  // ─────────────────────────────────────────
  // DIA 2 — Nível 2 / 1ª passagem
  // ─────────────────────────────────────────
  {
    dayId: "day_2",
    title: "Dia 2: Um Passo à Frente",
    phases: [
      {
        id: "d2_p1", name: "Manhã",
        description: "O boneco já tem uma peça — agora veste mais!",
        location: "casa",
        nodes: [{ gameId: "roupas", level: 2 }]
      },
      {
        id: "d2_p2", name: "Meio da Manhã",
        description: "Mais formas para explorar na clínica.",
        location: "clinica",
        nodes: [
          { gameId: "formas", level: 2 },
          { gameId: "boquinhas", level: 1 }
        ]
      },
      {
        id: "d2_p3", name: "Almoço",
        description: "Que tal mais frutas coloridas?",
        location: "casa",
        nodes: [{ gameId: "frutas", level: 2 }]
      },
      {
        id: "d2_p4", name: "Tarde",
        description: "Três bolhas para estourar hoje!",
        location: "escola",
        nodes: [{ gameId: "bolhas", level: 2 }]
      },
      {
        id: "d2_p5", name: "Noite",
        description: "Música suave para relaxar antes de dormir.",
        location: "casa",
        nodes: [{ gameId: "bolhas_musicais", level: 2 }]
      }
    ]
  },

  // ─────────────────────────────────────────
  // DIA 3 — Nível 2 / 2ª passagem
  // ─────────────────────────────────────────
  {
    dayId: "day_3",
    title: "Dia 3: Fixando o Aprendizado",
    phases: [
      {
        id: "d3_p1", name: "Manhã",
        description: "Vamos revisar as roupas de nível 2!",
        location: "casa",
        nodes: [{ gameId: "roupas", level: 2 }]
      },
      {
        id: "d3_p2", name: "Meio da Manhã",
        description: "Revisão das formas geométricas.",
        location: "clinica",
        nodes: [
          { gameId: "formas", level: 2 },
          { gameId: "boquinhas", level: 1 }
        ]
      },
      {
        id: "d3_p3", name: "Almoço",
        description: "Revisamos as frutas coloridas do nível 2.",
        location: "casa",
        nodes: [{ gameId: "frutas", level: 2 }]
      },
      {
        id: "d3_p4", name: "Tarde",
        description: "Mais bolhas para estourar — revisão!",
        location: "escola",
        nodes: [{ gameId: "bolhas", level: 2 }]
      },
      {
        id: "d3_p5", name: "Noite",
        description: "Noite musical — reforçamos as notas.",
        location: "casa",
        nodes: [{ gameId: "bolhas_musicais", level: 2 }]
      }
    ]
  },

  // ─────────────────────────────────────────
  // DIA 4 — Nível 3 / 1ª passagem
  // ─────────────────────────────────────────
  {
    dayId: "day_4",
    title: "Dia 4: Novos Desafios",
    phases: [
      {
        id: "d4_p1", name: "Manhã",
        description: "O boneco já está quase pronto — você decide o que falta!",
        location: "casa",
        nodes: [{ gameId: "roupas", level: 3 }]
      },
      {
        id: "d4_p2", name: "Meio da Manhã",
        description: "Formas mais difíceis — você consegue!",
        location: "clinica",
        nodes: [
          { gameId: "formas", level: 3 },
          { gameId: "boquinhas", level: 1 }
        ]
      },
      {
        id: "d4_p3", name: "Almoço",
        description: "Frutas e vegetais juntos hoje!",
        location: "casa",
        nodes: [{ gameId: "frutas", level: 3 }]
      },
      {
        id: "d4_p4", name: "Tarde",
        description: "Bolhas em ordem! Estoure do 1 ao 3.",
        location: "escola",
        nodes: [{ gameId: "bolhas", level: 3 }]
      },
      {
        id: "d4_p5", name: "Noite",
        description: "Hora de acertar a ordem das notas musicais.",
        location: "casa",
        nodes: [{ gameId: "bolhas_musicais", level: 3 }]
      }
    ]
  },

  // ─────────────────────────────────────────
  // DIA 5 — Nível 3 / 2ª passagem
  // ─────────────────────────────────────────
  {
    dayId: "day_5",
    title: "Dia 5: Repetir é Aprender",
    phases: [
      {
        id: "d5_p1", name: "Manhã",
        description: "Revisamos o nível 3 das roupas — que look lindo!",
        location: "casa",
        nodes: [{ gameId: "roupas", level: 3 }]
      },
      {
        id: "d5_p2", name: "Meio da Manhã",
        description: "Revisão das formas de nível 3.",
        location: "clinica",
        nodes: [
          { gameId: "formas", level: 3 },
          { gameId: "boquinhas", level: 1 }
        ]
      },
      {
        id: "d5_p3", name: "Almoço",
        description: "Encontre mais frutas deliciosas!",
        location: "casa",
        nodes: [{ gameId: "frutas", level: 3 }]
      },
      {
        id: "d5_p4", name: "Tarde",
        description: "Bolhas ordenadas de 1 a 3 — de novo!",
        location: "escola",
        nodes: [{ gameId: "bolhas", level: 3 }]
      },
      {
        id: "d5_p5", name: "Noite",
        description: "Segunda rodada musical de nível 3.",
        location: "casa",
        nodes: [{ gameId: "bolhas_musicais", level: 3 }]
      }
    ]
  },

  // ─────────────────────────────────────────
  // DIA 6 — Nível 4 / 1ª passagem
  // ─────────────────────────────────────────
  {
    dayId: "day_6",
    title: "Dia 6: Perito em Formação",
    phases: [
      {
        id: "d6_p1", name: "Manhã",
        description: "Quase vestido! Só falta a última peça.",
        location: "casa",
        nodes: [{ gameId: "roupas", level: 4 }]
      },
      {
        id: "d6_p2", name: "Meio da Manhã",
        description: "Formas avançadas — você topa o desafio?",
        location: "clinica",
        nodes: [
          { gameId: "formas", level: 4 },
          { gameId: "boquinhas", level: 1 }
        ]
      },
      {
        id: "d6_p3", name: "Almoço",
        description: "Frutas e vegetais com mais opções para escolher!",
        location: "casa",
        nodes: [{ gameId: "frutas", level: 4 }]
      },
      {
        id: "d6_p4", name: "Tarde",
        description: "Estoure as bolhas de 1 a 5 em ordem!",
        location: "escola",
        nodes: [{ gameId: "bolhas", level: 4 }]
      },
      {
        id: "d6_p5", name: "Noite",
        description: "Quatro notas musicais em sequência — vamos lá!",
        location: "casa",
        nodes: [{ gameId: "bolhas_musicais", level: 4 }]
      }
    ]
  },

  // ─────────────────────────────────────────
  // DIA 7 — Nível 4 / 2ª passagem
  // ─────────────────────────────────────────
  {
    dayId: "day_7",
    title: "Dia 7: Consolidando as Habilidades",
    phases: [
      {
        id: "d7_p1", name: "Manhã",
        description: "Revisamos o nível 4 das roupas — você está arrasando!",
        location: "casa",
        nodes: [{ gameId: "roupas", level: 4 }]
      },
      {
        id: "d7_p2", name: "Meio da Manhã",
        description: "Revisão das formas avançadas.",
        location: "clinica",
        nodes: [
          { gameId: "formas", level: 4 },
          { gameId: "boquinhas", level: 1 }
        ]
      },
      {
        id: "d7_p3", name: "Almoço",
        description: "Mais frutas e vegetais coloridos — acerte na cor!",
        location: "casa",
        nodes: [{ gameId: "frutas", level: 4 }]
      },
      {
        id: "d7_p4", name: "Tarde",
        description: "Segundo round de bolhas de 1 a 5!",
        location: "escola",
        nodes: [{ gameId: "bolhas", level: 4 }]
      },
      {
        id: "d7_p5", name: "Noite",
        description: "Revisão das quatro notas musicais sequenciais.",
        location: "casa",
        nodes: [{ gameId: "bolhas_musicais", level: 4 }]
      }
    ]
  },

  // ─────────────────────────────────────────
  // DIA 8 — Nível 5 / 1ª passagem
  // ─────────────────────────────────────────
  {
    dayId: "day_8",
    title: "Dia 8: Campeão em Formação!",
    phases: [
      {
        id: "d8_p1", name: "Manhã",
        description: "Último look! Escolha a peça final para completar o boneco.",
        location: "casa",
        nodes: [{ gameId: "roupas", level: 5 }]
      },
      {
        id: "d8_p2", name: "Meio da Manhã",
        description: "Formas difíceis — nível máximo!",
        location: "clinica",
        nodes: [
          { gameId: "formas", level: 5 },
          { gameId: "boquinhas", level: 1 }
        ]
      },
      {
        id: "d8_p3", name: "Almoço",
        description: "Oito opções de frutas e vegetais — mostre que sabe!",
        location: "casa",
        nodes: [{ gameId: "frutas", level: 5 }]
      },
      {
        id: "d8_p4", name: "Tarde",
        description: "Bolhas de 1 a 9 — o desafio completo!",
        location: "escola",
        nodes: [{ gameId: "bolhas", level: 5 }]
      },
      {
        id: "d8_p5", name: "Noite",
        description: "Escala musical completa — Dó ao Si!",
        location: "casa",
        nodes: [{ gameId: "bolhas_musicais", level: 5 }]
      }
    ]
  },

  // ─────────────────────────────────────────
  // DIA 9 — Nível 5 / 2ª passagem
  // ─────────────────────────────────────────
  {
    dayId: "day_9",
    title: "Dia 9: Mestre das Atividades!",
    phases: [
      {
        id: "d9_p1", name: "Manhã",
        description: "Revisamos o nível máximo de roupas. Perfeito!",
        location: "casa",
        nodes: [{ gameId: "roupas", level: 5 }]
      },
      {
        id: "d9_p2", name: "Meio da Manhã",
        description: "Revisão das formas mais difíceis — incrível!",
        location: "clinica",
        nodes: [
          { gameId: "formas", level: 5 },
          { gameId: "boquinhas", level: 1 }
        ]
      },
      {
        id: "d9_p3", name: "Almoço",
        description: "Segundo round de frutas e vegetais com 8 opções!",
        location: "casa",
        nodes: [{ gameId: "frutas", level: 5 }]
      },
      {
        id: "d9_p4", name: "Tarde",
        description: "Bolhas de 1 a 9 de novo — você lembra da ordem?",
        location: "escola",
        nodes: [{ gameId: "bolhas", level: 5 }]
      },
      {
        id: "d9_p5", name: "Noite",
        description: "Segunda rodada da escala completa — vamos lá, músico!",
        location: "casa",
        nodes: [{ gameId: "bolhas_musicais", level: 5 }]
      }
    ]
  },

  // ─────────────────────────────────────────
  // DIA 10 — REVISÃO MISTA (níveis 3-5)
  // ─────────────────────────────────────────
  {
    dayId: "day_10",
    title: "Dia 10: Desafio Final — Revisão Geral",
    phases: [
      {
        id: "d10_p1", name: "Manhã",
        description: "Roupas sorteadas — nível surpresa!",
        location: "casa",
        nodes: [
          { gameId: "roupas", level: 3 },
          { gameId: "roupas", level: 5 }
        ]
      },
      {
        id: "d10_p2", name: "Meio da Manhã",
        description: "Revisão misturada de formas — níveis 4 e 5.",
        location: "clinica",
        nodes: [
          { gameId: "formas", level: 4 },
          { gameId: "formas", level: 5 },
          { gameId: "boquinhas", level: 1 }
        ]
      },
      {
        id: "d10_p3", name: "Almoço",
        description: "Desafio máximo de frutas e vegetais!",
        location: "casa",
        nodes: [{ gameId: "frutas", level: 5 }]
      },
      {
        id: "d10_p4", name: "Tarde",
        description: "Bolhas de todos os níveis — mostre que aprendeu!",
        location: "escola",
        nodes: [
          { gameId: "bolhas", level: 3 },
          { gameId: "bolhas", level: 5 }
        ]
      },
      {
        id: "d10_p5", name: "Noite",
        description: "Noite musical especial — escala completa em dois rounds!",
        location: "casa",
        nodes: [
          { gameId: "bolhas_musicais", level: 4 },
          { gameId: "bolhas_musicais", level: 5 }
        ]
      }
    ]
  }
];
