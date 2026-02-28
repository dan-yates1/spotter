import { supabase } from './supabase';

export type CompletedSet = {
  exercise_id: string;
  weight_kg: number;
  reps: number;
};

export async function processPersonalRecords(userId: string, newSets: CompletedSet[]) {
  if (!newSets || newSets.length === 0) return [];

  // Get current PRs for these exercises
  const uniqueExerciseIds = [...new Set(newSets.map(s => s.exercise_id))];
  
  const { data: currentPRs, error: prError } = await supabase
    .from('personal_records')
    .select('exercise_id, weight_kg, reps')
    .eq('user_id', userId)
    .in('exercise_id', uniqueExerciseIds);
    
  if (prError) {
    console.error('Error fetching PRs:', prError);
    return [];
  }

  // Create a map of current PRs by exercise ID
  const prMap = new Map<string, { weight_kg: number; reps: number }>();
  currentPRs?.forEach(pr => {
    const existing = prMap.get(pr.exercise_id);
    // Keep the absolute heaviest weight as the standard PR 
    // (V1 of Spotter just tracks max weight, can expand to 1RM/volume later)
    if (!existing || pr.weight_kg > existing.weight_kg) {
      prMap.set(pr.exercise_id, { weight_kg: pr.weight_kg, reps: pr.reps });
    }
  });

  const newPRsToInsert: { user_id: string; exercise_id: string; weight_kg: number; reps: number }[] = [];
  const brokenPRs: { exercise_id: string; weight_kg: number }[] = [];

  // Check new sets against current PRs
  for (const exerciseId of uniqueExerciseIds) {
    const setsForExercise = newSets.filter(s => s.exercise_id === exerciseId);
    
    // Find max weight hit in this session for this exercise
    const sessionMax = setsForExercise.reduce((max, set) => set.weight_kg > max.weight_kg ? set : max, setsForExercise[0]);
    
    const existingPr = prMap.get(exerciseId);
    
    // If no existing PR, or this is heavier than the current PR
    if (!existingPr || sessionMax.weight_kg > existingPr.weight_kg) {
      newPRsToInsert.push({
        user_id: userId,
        exercise_id: exerciseId,
        weight_kg: sessionMax.weight_kg,
        reps: sessionMax.reps,
      });
      brokenPRs.push({ exercise_id: exerciseId, weight_kg: sessionMax.weight_kg });
    }
  }

  // Insert the new PRs
  if (newPRsToInsert.length > 0) {
    const { error: insertError } = await supabase.from('personal_records').insert(newPRsToInsert);
    if (insertError) {
      console.error('Error inserting new PRs:', insertError);
    }
  }

  return brokenPRs;
}
