import { View, Text, TextInput, TouchableOpacity, Alert, Platform } from 'react-native';
import { useState } from 'react';
import { supabase } from '@/utils/supabase';
import { Link } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Linking from 'expo-linking';
import { Image } from 'expo-image';
import { FontAwesome5 } from '@expo/vector-icons';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const insets = useSafeAreaInsets();

  const handleLogin = async () => {
    setErrorMsg('');
    if (!email || !password) {
      setErrorMsg('Please enter both email and password.');
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    
    setLoading(false);
    if (error) {
      setErrorMsg(error.message);
      if (Platform.OS !== 'web') Alert.alert('Error', error.message);
    }
  };

  const handleOAuth = async (provider: 'google' | 'apple') => {
    setLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: Linking.createURL('/'),
      },
    });

    if (error) {
      Alert.alert('Error', error.message);
      setLoading(false);
    }
  };

  return (
    <View style={{ paddingTop: insets.top }} className="flex-1 bg-zinc-950 px-6">
      <View className="flex-1 justify-center">
        <Text className="text-white text-5xl font-black mb-2 tracking-tighter">Spotter</Text>
        <Text className="text-emerald-400 text-lg mb-10 font-medium">Your AI spotter. Always watching.</Text>

        {errorMsg ? (
          <View className="bg-red-500/10 border border-red-500/30 p-4 rounded-xl mb-6">
            <Text className="text-red-400 font-bold">{errorMsg}</Text>
          </View>
        ) : null}

        <View className="gap-y-4">
          <View>
            <Text className="text-zinc-400 text-xs font-bold mb-2 ml-1 tracking-widest">EMAIL</Text>
            <TextInput
              className="bg-zinc-900/80 text-white px-5 py-4 rounded-2xl text-lg font-medium border border-zinc-800"
              placeholder="you@example.com"
              placeholderTextColor="#52525b"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />
          </View>

          <View>
            <Text className="text-zinc-400 text-xs font-bold mb-2 ml-1 tracking-widest mt-2">PASSWORD</Text>
            <TextInput
              className="bg-zinc-900/80 text-white px-5 py-4 rounded-2xl text-lg font-medium border border-zinc-800"
              placeholder="••••••••"
              placeholderTextColor="#52525b"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
          </View>

          <TouchableOpacity 
            className="bg-emerald-400 py-4 rounded-full items-center mt-8"
            onPress={handleLogin}
            disabled={loading}
          >
            <Text className="text-zinc-950 text-lg font-bold">
              {loading ? 'Logging in...' : 'Log In'}
            </Text>
          </TouchableOpacity>

          <View className="flex-row items-center my-4">
            <View className="flex-1 h-[1px] bg-zinc-800" />
            <Text className="text-zinc-500 font-bold px-4 tracking-widest text-xs">OR CONTINUE WITH</Text>
            <View className="flex-1 h-[1px] bg-zinc-800" />
          </View>

          <View className="flex-row gap-x-4">
            <TouchableOpacity 
              className="flex-1 bg-white border border-zinc-200 py-4 rounded-2xl items-center flex-row justify-center gap-x-3"
              onPress={() => handleOAuth('google')}
              disabled={loading}
            >
              <Image 
                source={{ uri: 'https://developers.google.com/identity/images/g-logo.png' }} 
                style={{ width: 22, height: 22 }} 
                contentFit="contain"
              />
              <Text className="text-zinc-950 font-bold text-lg">Google</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              className="flex-1 bg-white border border-zinc-200 py-4 rounded-2xl items-center flex-row justify-center gap-x-3"
              onPress={() => handleOAuth('apple')}
              disabled={loading}
            >
              <FontAwesome5 name="apple" size={20} color="#000000" />
              <Text className="text-zinc-950 font-bold text-lg">Apple</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View className="flex-row justify-center mt-12">
          <Text className="text-zinc-400 font-medium">Don't have an account? </Text>
          <Link href="/(auth)/register" asChild>
            <TouchableOpacity>
              <Text className="text-emerald-400 font-bold">Sign up</Text>
            </TouchableOpacity>
          </Link>
        </View>
      </View>
    </View>
  );
}
