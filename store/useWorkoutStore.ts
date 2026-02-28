import { create } from 'zustand';

export type Exercise = {
  id: string;
  name: string;
  category: string;
  primary_muscle: string;
  equipment_required: string[];
};

export type Set = {
  id: string; // client-side id for tracking
  set_number: number;
  reps: string;
  weight_kg: string;
  completed: boolean;
  prev_reps?: string;
  prev_weight_kg?: string;
};

export type SessionExercise = {
  id: string; // client-side id
  exercise: Exercise;
  sets: Set[];
  ai_recommendation?: string;
};

interface WorkoutState {
  isSessionActive: boolean;
  startTime: number | null;
  planDayId: string | null;
  exercises: SessionExercise[];
  startSession: () => void;
  startRoutineSession: (exercises: SessionExercise[], planDayId?: string) => void;
  endSession: () => void;
  addExercise: (exercise: Exercise) => void;
  addSet: (exerciseId: string) => void;
  updateSet: (exerciseId: string, setId: string, field: keyof Set, value: string | boolean) => void;
  toggleSetComplete: (exerciseId: string, setId: string) => void;
  removeExercise: (exerciseId: string) => void;
  removeSet: (exerciseId: string, setId: string) => void;
}

export const useWorkoutStore = create<WorkoutState>((set) => ({
  isSessionActive: false,
  startTime: null,
  planDayId: null,
  exercises: [],
  startSession: () => set({ isSessionActive: true, startTime: Date.now(), planDayId: null, exercises: [] }),
  startRoutineSession: (exercises, planDayId) => set({ isSessionActive: true, startTime: Date.now(), planDayId: planDayId || null, exercises }),
  endSession: () => set({ isSessionActive: false, startTime: null, planDayId: null, exercises: [] }),
  addExercise: (exercise) => 
    set((state) => ({
      exercises: [
        ...state.exercises,
        {
          id: Math.random().toString(36).substring(7),
          exercise,
          sets: [{ id: Math.random().toString(36).substring(7), set_number: 1, reps: '', weight_kg: '', completed: false }]
        }
      ]
    })),
  removeExercise: (exerciseId) => 
    set((state) => ({
      exercises: state.exercises.filter((e) => e.id !== exerciseId)
    })),
  addSet: (exerciseId) =>
    set((state) => ({
      exercises: state.exercises.map((e) => {
        if (e.id === exerciseId) {
          const lastSet = e.sets[e.sets.length - 1];
          return {
            ...e,
            sets: [
              ...e.sets,
              {
                id: Math.random().toString(36).substring(7),
                set_number: e.sets.length + 1,
                reps: lastSet ? lastSet.reps : '',
                weight_kg: lastSet ? lastSet.weight_kg : '',
                completed: false,
              }
            ]
          };
        }
        return e;
      })
    })),
  updateSet: (exerciseId, setId, field, value) =>
    set((state) => ({
      exercises: state.exercises.map((e) => {
        if (e.id === exerciseId) {
          return {
            ...e,
            sets: e.sets.map((s) => s.id === setId ? { ...s, [field]: value } : s)
          };
        }
        return e;
      })
    })),
  toggleSetComplete: (exerciseId, setId) =>
    set((state) => ({
      exercises: state.exercises.map((e) => {
        if (e.id === exerciseId) {
          return {
            ...e,
            sets: e.sets.map((s) => s.id === setId ? { ...s, completed: !s.completed } : s)
          };
        }
        return e;
      })
    })),
  removeSet: (exerciseId, setId) =>
    set((state) => ({
      exercises: state.exercises.map((e) => {
        if (e.id === exerciseId) {
          const newSets = e.sets.filter((s) => s.id !== setId).map((s, index) => ({
            ...s,
            set_number: index + 1 // Re-index properly
          }));
          return { ...e, sets: newSets };
        }
        return e;
      })
    }))
}));
