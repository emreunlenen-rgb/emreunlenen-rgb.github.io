// TALAŞ 5-Stage Gamification Engine (5 x 20 = 100 points)
export function calculateScore(progress, totalParts = 8) {
  const partCount = Math.max(1, totalParts);
  const partKnowledge = Math.min(20, Math.round(((progress.completedDiscoveryIds || []).length / 5) * 20));
  const functionKnowledge = Math.min(20, Math.round(((progress.inspectedPartIds || []).length / partCount) * 20));
  const mechanicalGrasp = Math.min(20, Math.round(((progress.completedPredictIds || []).length / 5) * 20));
  const practiceScore = Math.min(20, Math.round(((progress.completedPracticeIds || []).length / 6) * 20));
  const safetyScore = Math.min(20, Math.round(((progress.completedExamIds || []).length / 4) * 20));
  return {
    partKnowledge,
    functionKnowledge,
    mechanicalGrasp,
    practiceScore,
    safetyScore,
    total: partKnowledge + functionKnowledge + mechanicalGrasp + practiceScore + safetyScore,
  };
}
