import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator, Alert, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '@/utils/supabase';
import { useAuthStore } from '@/store/useAuthStore';
import { useState, useCallback } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';

type Profile = {
  goals: string[];
  days_per_week: number;
  level: string;
};

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, setOnboardingCompleted } = useAuthStore();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      fetchProfile();
    }, [user?.id])
  );

  const fetchProfile = async () => {
    if (!user?.id) return;
    setLoading(true);

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
        
      if (error) throw error;
      if (data) setProfile(data as Profile);
    } catch (e: any) {
      console.log('Error fetching profile:', e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    if (Platform.OS === 'web') {
      if (window.confirm("Are you sure you want to sign out?")) {
        await supabase.auth.signOut();
      }
    } else {
      Alert.alert(
        "Sign Out",
        "Are you sure you want to sign out?",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Sign Out", style: "destructive", onPress: async () => await supabase.auth.signOut() }
        ]
      );
    }
  };

  const handleRegeneratePlan = () => {
    if (Platform.OS === 'web') {
      if (window.confirm("This will take you back to the onboarding flow to set new goals and generate a new personalized routine. Your existing plan will be archived. Continue?")) {
        setOnboardingCompleted(false);
      }
    } else {
      Alert.alert(
        "Regenerate AI Plan",
        "This will take you back to the onboarding flow to set new goals and generate a new personalized routine. Your existing plan will be archived. Continue?",
        [
           { text: "Cancel", style: "cancel" },
           { text: "Generate", onPress: () => setOnboardingCompleted(false) }
        ]
      );
    }
  };

  const initial = user?.email?.charAt(0).toUpperCase() || 'S';

  return (
    <View style={{ paddingTop: insets.top }} className="flex-1 bg-zinc-950 px-4">
      <View className="mt-8 mb-6">
        <Text className="text-white text-3xl font-bold">Profile</Text>
        <Text className="text-zinc-400 font-medium mt-1">Manage your account and preferences.</Text>
      </View>

      {loading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#34d399" />
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
          <View className="items-center mt-6 mb-8">
            <View className="h-24 w-24 rounded-full bg-emerald-400/20 items-center justify-center border border-emerald-400/30 mb-4">
              <Text className="text-emerald-400 text-4xl font-bold">{initial}</Text>
            </View>
            <Text className="text-white text-xl font-bold">{user?.email}</Text>
            <Text className="text-zinc-500 font-medium mt-1">Spotter Athlete</Text>
          </View>

          <View className="bg-zinc-900 rounded-3xl p-6 border border-zinc-800 mb-6">
            <View className="flex-row items-center mb-6">
              <Text className="text-white font-bold text-lg flex-1">Fitness Profile</Text>
            </View>

            <View className="gap-y-5">
              <View>
                <Text className="text-zinc-500 font-bold tracking-widest text-xs mb-1">EXPERIENCE LEVEL</Text>
                <Text className="text-white text-lg font-medium capitalize">{profile?.level || 'Unknown'}</Text>
              </View>

              <View>
                <Text className="text-zinc-500 font-bold tracking-widest text-xs mb-1">DAYS PER WEEK</Text>
                <Text className="text-white text-lg font-medium">{profile?.days_per_week || 0} days</Text>
              </View>

              <View>
                <Text className="text-zinc-500 font-bold tracking-widest text-xs mb-1">CURRENT GOALS</Text>
                <View className="flex-row flex-wrap mt-2 gap-2">
                  {profile?.goals?.map((goal, idx) => (
                    <View key={idx} className="bg-zinc-800 px-3 py-1.5 rounded-lg">
                      <Text className="text-zinc-300 font-medium">{goal}</Text>
                    </View>
                  ))}
                  {!profile?.goals?.length && <Text className="text-white text-lg font-medium">None set</Text>}
                </View>
              </View>
            </View>
          </View>

          <View className="gap-y-4 mb-16">
            <TouchableOpacity 
              className="bg-zinc-900 border border-emerald-400/50 rounded-2xl p-5 items-center flex-row justify-between"
              onPress={handleRegeneratePlan}
            >
              <View>
                <Text className="text-emerald-400 font-bold text-lg">Regenerate AI Plan</Text>
                <Text className="text-zinc-400 text-sm mt-1">Update goals and get a new routine.</Text>
              </View>
              <Text className="text-emerald-400 text-xl font-bold">→</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 items-center"
              onPress={handleSignOut}
            >
              <Text className="text-red-400 font-bold text-lg">Sign Out</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}
    </View>
  );
}
