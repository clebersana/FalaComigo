import { ROUTINE_CONFIG } from '../data/routineConfig';

describe('Rotina de 10 dias', () => {
  it('tem 10 dias de 5 momentos, cada momento com pelo menos uma atividade', () => {
    expect(ROUTINE_CONFIG).toHaveLength(10);
    ROUTINE_CONFIG.forEach((day) => {
      expect(day.phases).toHaveLength(5);
      day.phases.forEach((phase) => expect(phase.nodes.length).toBeGreaterThan(0));
    });
  });

  it('em todos os dias a Hora da Terapia (clínica) tem o Piano das Boquinhas uma vez, depois das Formas', () => {
    ROUTINE_CONFIG.forEach((day) => {
      const clinic = day.phases.filter((phase) => phase.location === 'clinica');
      expect(clinic).toHaveLength(1);

      const games = clinic[0].nodes.map((node) => node.gameId);
      expect(games.filter((game) => game === 'boquinhas')).toHaveLength(1);
      expect(games.indexOf('boquinhas')).toBeGreaterThan(games.lastIndexOf('formas'));
    });
  });

  it('o Piano das Boquinhas só aparece na clínica: os outros momentos do dia seguem como eram', () => {
    ROUTINE_CONFIG.forEach((day) => {
      day.phases
        .filter((phase) => phase.location !== 'clinica')
        .forEach((phase) => {
          expect(phase.nodes.map((node) => node.gameId)).not.toContain('boquinhas');
        });
    });
  });
});
