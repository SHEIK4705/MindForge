/**
 * Productivity Scoring Engine
 * Calculates focus scores, focus health, and stability metrics using workflow signals
 */

export function calculateFocusScore(session) {
  const {
    deepWorkTime = 0,
    idleTime = 0,
    completed = false,
    contextStabilityScore = 100,
    distractingContextSwitches = 0,
  } = session;

  const totalTime = deepWorkTime + idleTime || 1;
  
  // 1. Deep Work Ratio Score (up to 45 points, scaled by active deep work ratio)
  const deepWorkRatio = deepWorkTime / totalTime;
  const deepWorkScore = Math.round(deepWorkRatio * 45);

  // 2. Context Stability contribution (up to 30 points)
  const stabilityScore = Math.round((contextStabilityScore / 100) * 30);

  // 3. Focus Session Completion Bonus (+15 points)
  const completionBonus = completed ? 15 : 0;

  // 4. Idle Time Penalty (up to -15 points penalty)
  const idleRatio = idleTime / totalTime;
  const idlePenalty = Math.min(15, Math.round(idleRatio * 20));

  // 5. Distracting Context Switches Penalty (up to -20 points penalty)
  const distractingPenalty = Math.min(20, distractingContextSwitches * 5);

  // Combine Score: Baseline 10 + Deep Work + Stability + Completion - Penalties
  const score = 10 + deepWorkScore + stabilityScore + completionBonus - idlePenalty - distractingPenalty;

  return Math.max(0, Math.min(100, Math.round(score)));
}

export function calculateProductivityScore(session) {
  const focus = calculateFocusScore(session);
  return Math.max(0, Math.min(100, Math.round(focus * 0.95)));
}

export function calculateFocusHealth(sessions) {
  if (!sessions || sessions.length === 0) return { level: 'Good', score: 75 };

  let totalSessions = sessions.length;
  let completedCount = sessions.filter(s => s.completed).length;
  let completionRate = totalSessions > 0 ? (completedCount / totalSessions) * 100 : 100;

  let totalStability = sessions.reduce((sum, s) => sum + (s.contextStabilityScore !== undefined ? s.contextStabilityScore : 100), 0);
  let avgStability = totalSessions > 0 ? totalStability / totalSessions : 100;

  let totalDeepWork = sessions.reduce((sum, s) => sum + (s.deepWorkTime || 0), 0);
  let totalIdle = sessions.reduce((sum, s) => sum + (s.idleTime || 0), 0);
  let totalDuration = totalDeepWork + totalIdle || 1;
  let idleRatio = totalIdle / totalDuration;
  let idleScore = Math.max(0, 100 - (idleRatio * 200)); // 0% idle = 100 score, 50% idle = 0 score

  // Calculate focus health score (weighted combination of Stability, Completion, and Inactivity control)
  let healthScore = Math.round((avgStability * 0.45) + (completionRate * 0.30) + (idleScore * 0.25));
  healthScore = Math.max(0, Math.min(100, healthScore));

  let level = 'Good';
  if (healthScore >= 85) level = 'Excellent';
  else if (healthScore >= 65) level = 'Good';
  else if (healthScore >= 45) level = 'Fair';
  else level = 'Attention Needed';

  return { level, score: healthScore };
}

export function getFocusHealthMessage(focusHealth) {
  switch (focusHealth.level) {
    case 'Excellent':
      return "Fantastic focus stability and habits! You're performing at your peak.";
    case 'Good':
      return "You're keeping a stable work environment. Keep maintaining these focus habits.";
    case 'Fair':
      return "Focus health is moderate. Try reducing category transitions and idle periods.";
    default:
      return "High distraction transitions and idle times detected. Try planning shorter, isolated deep work blocks.";
  }
}

export function getDistractionLevel(stabilityScore) {
  if (stabilityScore >= 80) return 'Low';
  if (stabilityScore >= 55) return 'Medium';
  return 'High';
}
