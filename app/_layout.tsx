import '../global.css';
import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { supabase } from '@/utils/supabase';
import { useAuthStore } from '@/store/useAuthStore';
import { View, ActivityIndicator } from 'react-native';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const { session, initialized, onboardingCompleted, setSession, setInitialized, setOnboardingCompleted } = useAuthStore();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    const handleSession = async (session: any) => {
      setSession(session);
      if (session?.user?.id) {
        const { data } = await supabase.from('profiles').select('goals').eq('id', session.user.id).single();
        setOnboardingCompleted(!!(data && data.goals && data.goals.length > 0));
      } else {
        setOnboardingCompleted(null);
      }
      setInitialized(true);
    };

    supabase.auth.getSession().then(({ data: { session } }) => {
      handleSession(session);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      handleSession(session);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!initialized) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!session && !inAuthGroup) {
      // Redirect to login
      router.replace('/(auth)/login');
    } else if (session) {
      if (onboardingCompleted === false && segments[0] !== 'onboarding') {
        router.replace('/onboarding');
      } else if (onboardingCompleted === true && (inAuthGroup || segments[0] === 'onboarding')) {
        router.replace('/(tabs)');
      }
    }
  }, [session, initialized, onboardingCompleted, segments]);

  if (!initialized || (session && onboardingCompleted === null)) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#09090b' }}>
        <ActivityIndicator size="large" color="#34d399" />
      </View>
    );
  }

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="active-workout" options={{ presentation: 'fullScreenModal' }} />
        <Stack.Screen name="exercise-selector" options={{ presentation: 'modal' }} />
        <Stack.Screen name="report" options={{ presentation: 'modal' }} />
      </Stack>
      <StatusBar style="light" />
    </>
  );
}
