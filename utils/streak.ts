import { supabase } from './supabase';

export async function getUserStreak(userId: string) {
  const { data: sessions, error } = await supabase
    .from('workout_sessions')
    .select('completed_at')
    .eq('user_id', userId)
    .not('completed_at', 'is', null)
    .order('completed_at', { ascending: false });

  if (error || !sessions || sessions.length === 0) {
    return { current: 0, longest: 0 };
  }

  // Calculate unique days
  const uniqueDays = new Set<string>();
  sessions.forEach(session => {
    // Convert to local date string (YYYY-MM-DD)
    const date = new Date(session.completed_at!).toLocaleDateString('en-CA');
    uniqueDays.add(date);
  });

  const sortedDays = Array.from(uniqueDays).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
  
  let currentStreak = 0;
  let maxStreak = 0;
  let tempStreak = 0;
  
  const today = new Date().toLocaleDateString('en-CA');
  const yesterday = new Date(Date.now() - 86400000).toLocaleDateString('en-CA');
  
  // Check if current streak is active
  let isCurrentActive = sortedDays[0] === today || sortedDays[0] === yesterday;

  for (let i = 0; i < sortedDays.length; i++) {
    if (i === 0) {
      tempStreak = 1;
    } else {
      const prevDate = new Date(sortedDays[i - 1]);
      const currDate = new Date(sortedDays[i]);
      const diffDays = Math.round((prevDate.getTime() - currDate.getTime()) / 86400000);
      
      if (diffDays === 1) {
        tempStreak++;
      } else {
        if (tempStreak > maxStreak) maxStreak = tempStreak;
        tempStreak = 1;
      }
    }
  }
  
  if (tempStreak > maxStreak) maxStreak = tempStreak;
  
  if (isCurrentActive) {
    // If the latest workout is contiguous with today/yesterday, we can count the first tempStreak
    // We need to replay the loop just for current
    currentStreak = 1;
    for (let i = 1; i < sortedDays.length; i++) {
      const prevDate = new Date(sortedDays[i - 1]);
      const currDate = new Date(sortedDays[i]);
      const diffDays = Math.round((prevDate.getTime() - currDate.getTime()) / 86400000);
      if (diffDays === 1) {
        currentStreak++;
      } else {
        break;
      }
    }
  }

  return { current: currentStreak, longest: maxStreak };
}
