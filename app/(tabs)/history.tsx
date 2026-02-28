import { View, Text, ScrollView, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useState, useCallback } from 'react';
import { supabase } from '@/utils/supabase';
import { useAuthStore } from '@/store/useAuthStore';
import { useFocusEffect, Link } from 'expo-router';

type PR = {
  id: string;
  weight_kg: number;
  reps: number;
  achieved_at: string;
  exercises: { name: string; primary_muscle: string };
};

type Session = {
  id: string;
  started_at: string;
  completed_at: string;
  session_sets: { id: string }[];
};

const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  
  if (date.toDateString() === today.toDateString()) return `Today, ${date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`;
  if (date.toDateString() === yesterday.toDateString()) return `Yesterday, ${date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`;
  
  return `${date.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`;
};

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [prs, setPrs] = useState<PR[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);

  const fetchHistory = async () => {
    if (!user?.id) return;
    setLoading(true);

    try {
      // Fetch Recent PRs
      const { data: prData } = await supabase
        .from('personal_records')
        .select('*, exercises(name, primary_muscle)')
        .eq('user_id', user.id)
        .order('achieved_at', { ascending: false })
        .limit(5);

      if (prData) setPrs(prData as any);

      // Fetch Past Workouts
      const { data: sessionData } = await supabase
        .from('workout_sessions')
        .select(`
          id,
          started_at,
          completed_at,
          session_sets(id)
        `)
        .eq('user_id', user.id)
        .not('completed_at', 'is', null)
        .order('completed_at', { ascending: false })
        .limit(10);

      if (sessionData) setSessions(sessionData as any);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchHistory();
    }, [user?.id])
  );

  return (
    <View style={{ paddingTop: insets.top }} className="flex-1 bg-zinc-950 px-4">
      <View className="mt-8 mb-6">
        <Text className="text-white text-3xl font-bold">History & PRs</Text>
        <Text className="text-zinc-400 font-medium mt-1">Look back to move forward.</Text>
      </View>

      {loading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#34d399" />
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false}>
          <View className="gap-y-6">
            {prs.length > 0 && (
              <View>
                <View className="flex-row items-center mb-4">
                  <IconSymbol name="star.fill" size={20} color="#34d399" />
                  <Text className="text-white font-bold text-lg ml-2">Recent PRs</Text>
                </View>

                {prs.map(pr => (
                  <View key={pr.id} className="bg-zinc-900 rounded-2xl p-4 flex-row items-center border border-zinc-800 mb-2">
                    <View className="h-12 w-12 rounded-xl bg-zinc-800 items-center justify-center mr-4">
                      <Text className="text-emerald-400 font-bold tracking-tighter">
                        {pr.exercises.name.substring(0, 2).toUpperCase()}
                      </Text>
                    </View>
                    <View className="flex-1">
                      <Text className="text-white font-bold">{pr.exercises.name}</Text>
                      <Text className="text-zinc-500 text-sm">{formatDate(pr.achieved_at)}</Text>
                    </View>
                    <View className="items-end">
                      <Text className="text-white font-black text-xl">{pr.weight_kg} kg</Text>
                      <Text className="text-emerald-400 font-bold text-xs tracking-widest">{pr.reps} reps</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}

            <View>
              <View className="flex-row items-center mb-4 mt-2">
                <IconSymbol name="clock.fill" size={20} color="#34d399" />
                <Text className="text-white font-bold text-lg ml-2">Past Workouts</Text>
              </View>

              <View className="gap-y-3">
                {sessions.length === 0 ? (
                  <Text className="text-zinc-500 text-center py-4">No completed workouts yet.</Text>
                ) : (
                  sessions.map(session => (
                    <Link key={session.id} href={{ pathname: '/report', params: { sessionId: session.id } }} asChild>
                      <TouchableOpacity className="bg-zinc-900/60 rounded-2xl p-4 border border-zinc-800">
                        <View className="flex-row justify-between mb-2">
                          <Text className="text-white font-bold">Workout Session</Text>
                          <Text className="text-zinc-500 font-medium">
                            {formatDate(session.completed_at)}
                          </Text>
                        </View>
                        <Text className="text-zinc-400">
                          {session.session_sets.length} total sets • {Math.round((new Date(session.completed_at).getTime() - new Date(session.started_at).getTime()) / 60000)}m
                        </Text>
                      </TouchableOpacity>
                    </Link>
                  ))
                )}
              </View>
            </View>
          </View>
          <View className="h-32" />
        </ScrollView>
      )}
    </View>
  );
}
