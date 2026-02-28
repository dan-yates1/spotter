import { View, Text, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '@/utils/supabase';
import { useAuthStore } from '@/store/useAuthStore';
import { useState, useCallback } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { getUserStreak } from '@/utils/streak';
import { useWorkoutStore, SessionExercise } from '@/store/useWorkoutStore';

type PlanDay = {
  id: string;
  day_name: string;
  exercises: { exercise_id: string; target_sets: number; target_reps: string }[];
};

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuthStore();
  const [streak, setStreak] = useState({ current: 0, longest: 0 });
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [todaysPlan, setTodaysPlan] = useState<PlanDay | null>(null);
  const [activePlanName, setActivePlanName] = useState('');

  useFocusEffect(
    useCallback(() => {
      if (user?.id) {
        getUserStreak(user.id).then(setStreak);
        fetchRoutines();
      }
    }, [user?.id])
  );

  const fetchRoutines = async () => {
    if (!user?.id) return;
    setLoading(true);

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
      if (days.length > 0) {
        setTodaysPlan(days[0]);
      }
    } else {
      setTodaysPlan(null);
    }
    
    setLoading(false);
  };

  const handleStartRoutine = async (routine: PlanDay) => {
    setStarting(true);
    try {
      const { data: allExercises } = await supabase.from('exercises').select('*');
      if (!allExercises) throw new Error("Could not load exercises");

      const exerciseMap = new Map(allExercises.map((e: any) => [e.id, e]));

      // 1. Fetch AI Reports
      const { data: recentReports } = await supabase
        .from('ai_analysis_reports')
        .select('recommendations')
        .eq('user_id', user!.id)
        .order('generated_at', { ascending: false })
        .limit(3);

      // 2. Fetch Recent Sessions to get historical sets
      const { data: recentSessions } = await supabase
        .from('workout_sessions')
        .select('id')
        .eq('user_id', user!.id)
        .order('completed_at', { ascending: false })
        .limit(10);

      const sessionIds = recentSessions?.map(s => s.id) || [];
      let historicalSets: any[] = [];
      if (sessionIds.length > 0) {
        const { data: previousSets } = await supabase
          .from('session_sets')
          .select('exercise_id, set_number, weight_kg, reps, session_id')
          .in('session_id', sessionIds);
        historicalSets = previousSets || [];
      }

      const sessionExercises: SessionExercise[] = routine.exercises.map(def => {
        const fullExercise = exerciseMap.get(def.exercise_id);
        if (!fullExercise) return null;

        // Find AI Recommendation
        let recommendation = '';
        if (recentReports) {
          for (const report of recentReports) {
            const rec = report.recommendations?.find((r: any) => r.exercise === fullExercise.name);
            if (rec) {
              recommendation = rec.advice;
              break;
            }
          }
        }

        const exHistoricalSets = historicalSets.filter(s => s.exercise_id === def.exercise_id);

        const sets = Array.from({ length: def.target_sets }).map((_, i) => {
          let prevSet = null;
          for (const sId of sessionIds) {
            prevSet = exHistoricalSets.find(s => s.set_number === i + 1 && s.session_id === sId);
            if (prevSet) break;
          }

          return {
            id: Math.random().toString(36).substring(7),
            set_number: i + 1,
            reps: '',
            weight_kg: '',
            prev_reps: prevSet?.reps ? String(prevSet.reps) : def.target_reps,
            prev_weight_kg: prevSet?.weight_kg ? String(prevSet.weight_kg) : '',
            completed: false
          };
        });

        return {
          id: Math.random().toString(36).substring(7),
          exercise: fullExercise,
          ai_recommendation: recommendation,
          sets
        };
      }).filter(Boolean) as SessionExercise[];

      if (sessionExercises.length === 0) {
        throw new Error("This routine has no valid exercises.");
      }

      useWorkoutStore.getState().startRoutineSession(sessionExercises, routine.id);
      router.push('/active-workout');
      
    } catch (e: any) {
      alert("Error Starting Workout: " + e.message);
    } finally {
      setStarting(false);
    }
  };

  const handleStartWorkout = () => {
    useWorkoutStore.getState().startSession();
    router.push('/active-workout');
  };

  // Get initial or first part of email for the avatar letter
  const initial = user?.email?.charAt(0).toUpperCase() || 'S';

  return (
    <View style={{ paddingTop: insets.top }} className="flex-1 bg-zinc-950 px-4">
      <View className="mt-8 flex-row items-center justify-between">
        <View>
          <Text className="text-zinc-400 font-medium">Hello there,</Text>
          <Text className="text-white text-3xl font-bold mt-1">Ready to lift?</Text>
        </View>
        <TouchableOpacity 
          className="h-12 w-12 rounded-full bg-zinc-800 items-center justify-center"
          onPress={() => router.push('/(tabs)/profile')}
        >
          <Text className="text-emerald-400 text-lg font-bold">{initial}</Text>
        </TouchableOpacity>
      </View>

      <View className="mt-10 rounded-3xl bg-zinc-900 p-6">
        <Text className="text-emerald-400 font-bold mb-2 tracking-widest text-xs">CURRENT STREAK</Text>
        <Text className="text-white text-5xl font-black">{streak.current} {streak.current === 1 ? 'Day' : 'Days'}</Text>
        <Text className="text-zinc-400 mt-2 font-medium">Keep it up! Your longest streak is {streak.longest} {streak.longest === 1 ? 'day' : 'days'}.</Text>
      </View>

      <View className="flex-1 mt-8">
        {todaysPlan ? (
          <>
            <TouchableOpacity 
              className="rounded-3xl bg-emerald-500 p-6 h-36 justify-end relative overflow-hidden"
              onPress={() => handleStartRoutine(todaysPlan)}
              disabled={starting || loading}
            >
              <Text className="text-zinc-950 font-bold tracking-widest text-xs mb-1">UP NEXT • {activePlanName.toUpperCase()}</Text>
              <Text className="text-zinc-950 text-3xl font-black">{todaysPlan.day_name}</Text>
            </TouchableOpacity>

            <View className="flex-row mt-4 gap-x-4">
              <TouchableOpacity 
                className="flex-1 rounded-2xl bg-zinc-900 border border-zinc-800 p-5 items-center justify-center"
                onPress={handleStartWorkout}
                disabled={starting || loading}
              >
                <Text className="text-white font-bold">Freestyle Session</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                className="flex-1 rounded-2xl bg-zinc-900 border border-zinc-800 p-5 items-center justify-center"
                onPress={() => router.push('/(tabs)/workout')}
              >
                <Text className="text-white font-bold">View Plan</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <TouchableOpacity 
            className="rounded-full bg-emerald-400 h-16 items-center justify-center"
            onPress={handleStartWorkout}
            disabled={starting || loading}
          >
            <Text className="text-zinc-950 text-xl font-bold">Start Workout</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}
