import { View, Text, TouchableOpacity, ScrollView, TextInput, Alert, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useWorkoutStore } from '@/store/useWorkoutStore';
import { useState, useEffect } from 'react';
import { supabase } from '@/utils/supabase';
import { useAuthStore } from '@/store/useAuthStore';

// Helper for formatting the time elapsed
const formatTime = (ms: number) => {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

export default function ActiveWorkoutScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuthStore();
  const { exercises, startTime, endSession, addSet, updateSet, toggleSetComplete, removeExercise, removeSet } = useWorkoutStore();
  const [elapsedTime, setElapsedTime] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!startTime) return;
    
    const interval = setInterval(() => {
      setElapsedTime(Date.now() - startTime);
    }, 1000);
    return () => clearInterval(interval);
  }, [startTime]);

  const handleFinish = async () => {
    if (exercises.length === 0) {
      Alert.alert("Empty Workout", "You haven't logged any exercises.", [
        { text: "Cancel", style: "cancel" },
        { text: "Discard Application", style: "destructive", onPress: () => {
          endSession();
          router.back();
        }}
      ]);
      return;
    }

    setSaving(true);
    
    try {
      const { planDayId } = useWorkoutStore.getState();

      // 1. Create a session
      const { data: sessionData, error: sessionError } = await supabase
        .from('workout_sessions')
        .insert([{
          user_id: user?.id,
          plan_day_id: planDayId,
          started_at: new Date(startTime!).toISOString(),
          completed_at: new Date().toISOString(),
        }])
        .select()
        .single();
        
      if (sessionError) throw sessionError;
      
      // 2. Insert all completed sets
      const setsToInsert = exercises.flatMap(e => 
        e.sets.filter(s => s.completed).map(s => ({
          session_id: sessionData.id,
          exercise_id: e.exercise.id,
          set_number: s.set_number,
          reps: parseInt(s.reps, 10) || 0,
          weight_kg: parseFloat(s.weight_kg) || 0,
          completed: true
        }))
      );
      
      if (setsToInsert.length > 0) {
        const { error: setsError } = await supabase.from('session_sets').insert(setsToInsert);
        if (setsError) throw setsError;

        // Process PRs automatically
        import('@/utils/prs').then(({ processPersonalRecords }) => {
          if (user?.id) {
            processPersonalRecords(user.id, setsToInsert);
          }
        });
      }
      
      // Clean up local store and go back
      endSession();
      router.back();
    } catch (e: any) {
      Alert.alert('Error Saving Workout', e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ paddingTop: insets.top, paddingBottom: Platform.OS === 'ios' ? 24 : 0 }} className="flex-1 bg-zinc-950">
      {/* Header */}
      <View className="flex-row items-center justify-between px-4 mt-6 mb-4">
        <View>
          <Text className="text-zinc-500 font-bold tracking-widest text-xs">TIMER</Text>
          <Text className="text-white text-xl font-bold">{formatTime(elapsedTime)}</Text>
        </View>
        <TouchableOpacity 
          className="bg-emerald-400 py-2 px-6 rounded-full"
          onPress={handleFinish}
          disabled={saving}
        >
          <Text className="text-zinc-950 font-bold">{saving ? 'Saving...' : 'Finish'}</Text>
        </TouchableOpacity>
      </View>

      {/* Main Routine area */}
      <ScrollView className="flex-1 px-4" keyboardShouldPersistTaps="handled">
        {exercises.map((sessionEx) => (
          <View key={sessionEx.id} className="mb-8">
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-emerald-400 font-bold text-xl">{sessionEx.exercise.name}</Text>
              <TouchableOpacity onPress={() => removeExercise(sessionEx.id)}>
                <Text className="text-zinc-500 font-bold text-sm">Remove</Text>
              </TouchableOpacity>
            </View>

            {sessionEx.ai_recommendation && (
              <View className="bg-emerald-400/10 border border-emerald-400/20 rounded-xl p-3 mb-4 flex-row items-start">
                <Text className="text-lg mr-2">🤖</Text>
                <Text className="text-emerald-300 font-medium text-sm flex-1 leading-relaxed">
                  {sessionEx.ai_recommendation}
                </Text>
              </View>
            )}
            
            <View className="flex-row mb-2 px-2">
              <Text className="text-zinc-500 font-bold text-xs w-10 text-center">SET</Text>
              <Text className="text-zinc-500 font-bold text-xs flex-1 text-center">KG</Text>
              <Text className="text-zinc-500 font-bold text-xs flex-1 text-center">REPS</Text>
              <Text className="text-zinc-500 font-bold text-xs w-10 text-center">DONE</Text>
            </View>

            {sessionEx.sets.map((set, index) => (
              <View 
                key={set.id} 
                className={`flex-row items-center mb-2 px-2 py-1 rounded-xl ${set.completed ? 'bg-emerald-400/10' : ''}`}
              >
                <Text className="text-white font-bold w-10 text-center">{index + 1}</Text>
                
                <View className="flex-1 px-1">
                  <TextInput 
                    className={`bg-zinc-900 text-white rounded-lg text-center h-10 font-bold ${set.completed ? 'text-emerald-400' : ''}`}
                    keyboardType="numeric"
                    placeholder={set.prev_weight_kg || "-"}
                    placeholderTextColor="#52525b"
                    value={set.weight_kg}
                    onChangeText={(val) => updateSet(sessionEx.id, set.id, 'weight_kg', val)}
                    editable={!set.completed}
                  />
                </View>

                <View className="flex-1 px-1">
                  <TextInput 
                    className={`bg-zinc-900 text-white rounded-lg text-center h-10 font-bold ${set.completed ? 'text-emerald-400' : ''}`}
                    keyboardType="numeric"
                    placeholder={set.prev_reps || "-"}
                    placeholderTextColor="#52525b"
                    value={set.reps}
                    onChangeText={(val) => updateSet(sessionEx.id, set.id, 'reps', val)}
                    editable={!set.completed}
                  />
                </View>

                <TouchableOpacity 
                  className={`w-10 h-10 rounded-lg ml-2 items-center justify-center ${set.completed ? 'bg-emerald-400' : 'bg-zinc-800'}`}
                  onPress={() => toggleSetComplete(sessionEx.id, set.id)}
                  onLongPress={() => !set.completed && removeSet(sessionEx.id, set.id)}
                >
                  {set.completed ? (
                    <Text className="text-zinc-950 font-bold">✓</Text>
                  ) : (
                    <Text className="text-zinc-500 font-medium">✕</Text>
                  )}
                </TouchableOpacity>
              </View>
            ))}

            <TouchableOpacity 
              className="mt-2 items-center py-2"
              onPress={() => addSet(sessionEx.id)}
            >
              <Text className="text-zinc-400 font-bold">+ Add Set</Text>
            </TouchableOpacity>
          </View>
        ))}

        <TouchableOpacity 
          className="mt-4 border border-emerald-400/50 rounded-2xl p-4 items-center mb-16"
          onPress={() => router.push('/exercise-selector')}
        >
          <Text className="text-emerald-400 font-bold text-lg">+ Add Exercise</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}
