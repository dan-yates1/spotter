import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { useWorkoutStore, SessionExercise } from '@/store/useWorkoutStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useState, useCallback } from 'react';
import { supabase } from '@/utils/supabase';

type PlanDay = {
  id: string;
  day_name: string;
  exercises: { exercise_id: string; target_sets: number; target_reps: string }[];
};

export default function WorkoutScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuthStore();
  
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [activePlanName, setActivePlanName] = useState('My Plan');
  const [routines, setRoutines] = useState<PlanDay[]>([]);
  const [todaysPlan, setTodaysPlan] = useState<PlanDay | null>(null);

  useFocusEffect(
    useCallback(() => {
      fetchRoutines();
    }, [user?.id])
  );

  const fetchRoutines = async () => {
    if (!user?.id) return;
    setLoading(true);

    // Fetch user's latest plan
    const { data: plans } = await supabase
      .from('workout_plans')
      .select('id, name, workout_plan_days ( id, day_name, exercises )')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1);

    if (plans && plans.length > 0) {
      const plan = plans[0];
      setActivePlanName(plan.name);
      
      const days = plan.workout_plan_days as unknown as PlanDay[];
      setRoutines(days);

      // Super simple logic: just set Today's Plan to the first day of the week
      // (Could be improved by checking the latest completed session)
      if (days.length > 0) {
        setTodaysPlan(days[0]);
      }
    }
    
    setLoading(false);
  };

  const handleStartRoutine = async (routine: PlanDay) => {
    setStarting(true);
    
    try {
      // 1. Fetch all exercises
      const { data: allExercises } = await supabase.from('exercises').select('*');
      if (!allExercises) throw new Error("Could not load exercises");

      const exerciseMap = new Map(allExercises.map(e => [e.id, e]));

      // 2. Build SessionExercises based on the routine definition
      const sessionExercises: SessionExercise[] = routine.exercises.map(def => {
        const fullExercise = exerciseMap.get(def.exercise_id);
        if (!fullExercise) return null;

        // Pre-fill sets based on target_sets
        const sets = Array.from({ length: def.target_sets }).map((_, i) => ({
          id: Math.random().toString(36).substring(7),
          set_number: i + 1,
          reps: def.target_reps, // Or leave empty and display target elsewhere
          weight_kg: '',
          completed: false
        }));

        return {
          id: Math.random().toString(36).substring(7),
          exercise: fullExercise,
          sets
        };
      }).filter(Boolean) as SessionExercise[];

      if (sessionExercises.length === 0) {
        throw new Error("This routine has no valid exercises.");
      }

      // 3. Start Session via Store
      useWorkoutStore.getState().startRoutineSession(sessionExercises, routine.id);
      
      // 4. Navigate
      router.push('/active-workout');
      
    } catch (e: any) {
      Alert.alert("Error Starting Workout", e.message);
    } finally {
      setStarting(false);
    }
  };

  const handleStartEmpty = () => {
    useWorkoutStore.getState().startSession();
    router.push('/active-workout');
  };

  return (
    <View style={{ paddingTop: insets.top }} className="flex-1 bg-zinc-950 px-4">
      <View className="mt-8 mb-6">
        <Text className="text-white text-3xl font-bold">Start Workout</Text>
        <Text className="text-zinc-400 font-medium mt-1">What are we hitting today?</Text>
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#34d399" />
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false}>
          <View className="gap-y-4">
            
            {todaysPlan && (
              <TouchableOpacity 
                className="bg-emerald-500 rounded-3xl p-6 h-32 justify-end"
                onPress={() => handleStartRoutine(todaysPlan)}
                disabled={starting}
              >
                <Text className="text-zinc-950 font-bold tracking-widest text-xs mb-1">UP NEXT • {activePlanName.toUpperCase()}</Text>
                <Text className="text-zinc-950 text-2xl font-black">{todaysPlan.day_name}</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity 
              className="bg-zinc-900 rounded-3xl p-6 h-32 justify-end border border-zinc-800"
              onPress={handleStartEmpty}
              disabled={starting}
            >
              <Text className="text-emerald-400 font-bold tracking-widest text-xs mb-1">EMPTY</Text>
              <Text className="text-white text-2xl font-black">Freestyle Session</Text>
            </TouchableOpacity>

            {routines.length > 0 && (
              <>
                <View className="mt-4 flex-row items-center justify-between">
                  <Text className="text-white text-lg font-bold">{activePlanName}</Text>
                  <TouchableOpacity>
                    <Text className="text-emerald-400 font-bold">Manage</Text>
                  </TouchableOpacity>
                </View>

                {routines.map(routine => (
                  <TouchableOpacity 
                    key={routine.id}
                    className="bg-zinc-900/60 rounded-3xl p-6 border border-zinc-800"
                    onPress={() => handleStartRoutine(routine)}
                    disabled={starting}
                  >
                    <View className="flex-row justify-between items-center mb-1">
                      <Text className="text-white font-bold text-lg">{routine.day_name}</Text>
                      <Text className="text-emerald-400 font-bold">+</Text>
                    </View>
                    <Text className="text-zinc-500">
                      {routine.exercises.length} exercises • Target: {routine.exercises.map(e => e.target_sets).reduce((a,b)=>a+b, 0)} sets
                    </Text>
                  </TouchableOpacity>
                ))}
              </>
            )}
          </View>
          <View className="h-24" />
        </ScrollView>
      )}
    </View>
  );
}
