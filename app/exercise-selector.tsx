import { View, Text, TextInput, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import { supabase } from '@/utils/supabase';
import { useWorkoutStore, Exercise } from '@/store/useWorkoutStore';

export default function ExerciseSelectorScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { addExercise } = useWorkoutStore();
  const [query, setQuery] = useState('');
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchExercises = async () => {
      setLoading(true);
      let queryBuilder = supabase.from('exercises').select('*').order('name');
      
      if (query.trim() !== '') {
        queryBuilder = queryBuilder.ilike('name', `%${query}%`);
      }
      
      const { data, error } = await queryBuilder;
      
      if (!error && data) {
        setExercises(data);
      }
      setLoading(false);
    };

    fetchExercises();
  }, [query]);

  const handleSelect = (exercise: Exercise) => {
    addExercise(exercise);
    router.back();
  };

  return (
    <View style={{ paddingTop: insets.top }} className="flex-1 bg-zinc-950 px-4">
      <View className="flex-row items-center justify-between mt-2 mb-4">
        <Text className="text-white text-2xl font-bold">Add Exercise</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text className="text-zinc-500 font-bold">Close</Text>
        </TouchableOpacity>
      </View>

      <View className="mb-4">
        <TextInput
          className="bg-zinc-900 text-white rounded-xl px-4 py-3 text-base font-medium border border-zinc-800"
          placeholder="Search exercises..."
          placeholderTextColor="#52525b"
          value={query}
          onChangeText={setQuery}
          autoFocus
        />
      </View>

      {loading ? (
        <ActivityIndicator size="small" color="#34d399" />
      ) : (
        <FlatList
          data={exercises}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <TouchableOpacity 
              className="py-4 border-b border-zinc-900 flex-row justify-between items-center"
              onPress={() => handleSelect(item)}
            >
              <View>
                <Text className="text-white font-bold text-lg">{item.name}</Text>
                <Text className="text-zinc-500 text-sm mt-1">{item.primary_muscle} • {item.category}</Text>
              </View>
              <Text className="text-emerald-400 font-black text-xl">+</Text>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <Text className="text-zinc-500 text-center mt-10">No exercises found.</Text>
          }
        />
      )}
    </View>
  );
}
