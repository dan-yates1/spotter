import { View, Text, TouchableOpacity, ScrollView, TextInput, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { supabase } from '@/utils/supabase';
import { useAuthStore } from '@/store/useAuthStore';

type Goals = 'Build Muscle' | 'Get Stronger' | 'Lose Weight' | 'General Fitness';
type Experience = 'Beginner' | 'Intermediate' | 'Advanced';
type Equipment = 'Commercial Gym' | 'Dumbbells Only' | 'Barbell & Rack' | 'Bodyweight Only';

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuthStore();
  
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  
  // Form State
  const [goal, setGoal] = useState<Goals>('Build Muscle');
  const [days, setDays] = useState(3);
  const [experience, setExperience] = useState<Experience>('Beginner');
  const [equipment, setEquipment] = useState<Equipment>('Commercial Gym');
  const [injuries, setInjuries] = useState('');

  const handleComplete = async () => {
    if (!user?.id) return;
    setLoading(true);

    try {
      // 1. Update Profile
      const { error: profileError } = await supabase
        .from('profiles')
        .upsert({
          id: user.id,
          goals: [goal],
          experience_level: experience,
          equipment_access: [equipment],
          days_per_week: days,
          injuries: injuries.trim() || null
        });

      if (profileError) throw profileError;

      // 2. Generate Plan
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch(`${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/generate_plan`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`,
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Plan Generation Failed:", errorText);
        throw new Error("We couldn't generate your plan at this time. Please try again.");
      }

      const { setOnboardingCompleted } = useAuthStore.getState();
      setOnboardingCompleted(true);
      router.replace('/(tabs)');
    } catch (e: any) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  };

  const renderStep1 = () => (
    <View className="flex-1 mt-8">
      <Text className="text-emerald-400 font-bold tracking-widest text-xs mb-2">STEP 1 OF 4</Text>
      <Text className="text-white text-3xl font-black mb-8">What is your primary goal?</Text>
      
      <View className="gap-y-4">
        {(['Build Muscle', 'Get Stronger', 'Lose Weight', 'General Fitness'] as Goals[]).map(g => (
          <TouchableOpacity 
            key={g} 
            className={`p-6 rounded-3xl border-2 ${goal === g ? 'border-emerald-400 bg-emerald-400/10' : 'border-zinc-800 bg-zinc-900'}`}
            onPress={() => setGoal(g)}
          >
            <Text className={`font-bold text-lg ${goal === g ? 'text-emerald-400' : 'text-white'}`}>{g}</Text>
          </TouchableOpacity>
        ))}
      </View>
      
      <View className="flex-1 justify-end mb-8">
        <TouchableOpacity 
          className="bg-emerald-400 h-16 rounded-full items-center justify-center"
          onPress={() => setStep(2)}
        >
          <Text className="text-zinc-950 text-xl font-bold">Continue</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderStep2 = () => (
    <View className="flex-1 mt-8">
      <Text className="text-emerald-400 font-bold tracking-widest text-xs mb-2">STEP 2 OF 4</Text>
      <Text className="text-white text-3xl font-black mb-8">What describes your experience?</Text>
      
      <View className="gap-y-4">
        {(['Beginner', 'Intermediate', 'Advanced'] as Experience[]).map(e => (
          <TouchableOpacity 
            key={e} 
            className={`p-6 rounded-3xl border-2 ${experience === e ? 'border-emerald-400 bg-emerald-400/10' : 'border-zinc-800 bg-zinc-900'}`}
            onPress={() => setExperience(e)}
          >
            <Text className={`font-bold text-lg ${experience === e ? 'text-emerald-400' : 'text-white'}`}>{e}</Text>
          </TouchableOpacity>
        ))}
      </View>
      
      <View className="flex-1 justify-end mb-8">
        <View className="flex-row gap-x-4">
          <TouchableOpacity 
            className="bg-zinc-800 h-16 w-16 rounded-full items-center justify-center"
            onPress={() => setStep(1)}
          >
            <Text className="text-white text-xl font-bold">←</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            className="bg-emerald-400 h-16 flex-1 rounded-full items-center justify-center"
            onPress={() => setStep(3)}
          >
            <Text className="text-zinc-950 text-xl font-bold">Continue</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  const renderStep3 = () => (
    <View className="flex-1 mt-8">
      <Text className="text-emerald-400 font-bold tracking-widest text-xs mb-2">STEP 3 OF 4</Text>
      <Text className="text-white text-3xl font-black mb-8">Where are you training?</Text>
      
      <View className="gap-y-4">
        {(['Commercial Gym', 'Dumbbells Only', 'Barbell & Rack', 'Bodyweight Only'] as Equipment[]).map(e => (
          <TouchableOpacity 
            key={e} 
            className={`p-6 rounded-3xl border-2 ${equipment === e ? 'border-emerald-400 bg-emerald-400/10' : 'border-zinc-800 bg-zinc-900'}`}
            onPress={() => setEquipment(e)}
          >
            <Text className={`font-bold text-lg ${equipment === e ? 'text-emerald-400' : 'text-white'}`}>{e}</Text>
          </TouchableOpacity>
        ))}
      </View>
      
      <View className="flex-1 justify-end mb-8">
        <View className="flex-row gap-x-4">
          <TouchableOpacity 
            className="bg-zinc-800 h-16 w-16 rounded-full items-center justify-center"
            onPress={() => setStep(2)}
          >
            <Text className="text-white text-xl font-bold">←</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            className="bg-emerald-400 h-16 flex-1 rounded-full items-center justify-center"
            onPress={() => setStep(4)}
          >
            <Text className="text-zinc-950 text-xl font-bold">Continue</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  const renderStep4 = () => (
    <ScrollView className="flex-1" keyboardShouldPersistTaps="handled">
      <View className="mt-8 mb-8">
        <Text className="text-emerald-400 font-bold tracking-widest text-xs mb-2">STEP 4 OF 4</Text>
        <Text className="text-white text-3xl font-black mb-2">The Final Details</Text>
        <Text className="text-zinc-400 font-medium leading-relaxed">Let's dial in the specifics so your AI Spotter can build the perfect plan.</Text>
      </View>
      
      <View className="mb-8">
        <Text className="text-white font-bold text-lg mb-4">Days per week ({days})</Text>
        <View className="flex-row gap-x-2">
          {[1, 2, 3, 4, 5, 6, 7].map(d => (
            <TouchableOpacity 
              key={d} 
              className={`h-12 flex-1 rounded-xl items-center justify-center border ${days === d ? 'border-emerald-400 bg-emerald-400/10' : 'border-zinc-800 bg-zinc-900'}`}
              onPress={() => setDays(d)}
            >
              <Text className={`font-bold ${days === d ? 'text-emerald-400' : 'text-white'}`}>{d}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View className="mb-8">
        <Text className="text-white font-bold text-lg mb-4">Any injuries or restrictions? (Optional)</Text>
        <TextInput
          className="bg-zinc-900 border border-zinc-800 text-white p-4 rounded-2xl font-medium min-h-[120px]"
          placeholder="e.g. Bad lower back, recovering from shoulder surgery, hate squats..."
          placeholderTextColor="#52525b"
          multiline
          textAlignVertical="top"
          value={injuries}
          onChangeText={setInjuries}
        />
      </View>
      
      <View className="flex-row gap-x-4 mb-8">
        <TouchableOpacity 
          className="bg-zinc-800 h-16 w-16 rounded-full items-center justify-center"
          onPress={() => setStep(3)}
          disabled={loading}
        >
          <Text className="text-white text-xl font-bold">←</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          className="bg-emerald-400 h-16 flex-1 rounded-full items-center justify-center"
          onPress={handleComplete}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#09090b" />
          ) : (
            <Text className="text-zinc-950 text-xl font-bold">Generate My Plan</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  return (
    <View style={{ paddingTop: insets.top }} className="flex-1 bg-zinc-950 px-4">
      {step === 1 && renderStep1()}
      {step === 2 && renderStep2()}
      {step === 3 && renderStep3()}
      {step === 4 && renderStep4()}
    </View>
  );
}
