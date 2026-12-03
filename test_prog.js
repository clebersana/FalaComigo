const ROUTINE_CONFIG = [
  {
    dayId: "day_1",
    phases: [
      { nodes: [{ gameId: "roupas", level: 1 }] },
      { nodes: [{ gameId: "formas", level: 1 }] }
    ]
  }
];

let progress = { dayIndex: 0, phaseIndex: 0, nodeIndex: 0 };

function completeCurrentActivity() {
  let { dayIndex, phaseIndex, nodeIndex } = progress;
  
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
        dayIndex = ROUTINE_CONFIG.length - 1;
        phaseIndex = ROUTINE_CONFIG[dayIndex].phases.length - 1;
        nodeIndex = ROUTINE_CONFIG[dayIndex].phases[phaseIndex].nodes.length - 1;
      }
    }
  }

  const nextProg = { dayIndex, phaseIndex, nodeIndex };
  
  console.log("OLD:", progress, "NEW:", nextProg);
  progress = nextProg;
}

completeCurrentActivity();
completeCurrentActivity();
completeCurrentActivity();
