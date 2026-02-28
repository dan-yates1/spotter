import { create } from 'zustand';
import { Session, User } from '@supabase/supabase-js';

interface AuthState {
  session: Session | null;
  user: User | null;
  initialized: boolean;
  onboardingCompleted: boolean | null;
  setSession: (session: Session | null) => void;
  setInitialized: (initialized: boolean) => void;
  setOnboardingCompleted: (val: boolean | null) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  user: null,
  initialized: false,
  onboardingCompleted: null,
  setSession: (session) => set({ session, user: session?.user ?? null }),
  setInitialized: (initialized) => set({ initialized }),
  setOnboardingCompleted: (onboardingCompleted) => set({ onboardingCompleted }),
}));
