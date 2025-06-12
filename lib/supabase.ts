import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL || "",
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "",
  {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);

type IntakeData = {
  date: string;
  name: string;
  points: number;
};

type IntakeItem = { id: string; } & IntakeData;

type UserPoints = {
  id: string;
  points: number;
};

type FoodItem = {
  id: string;
  food_name: string;
  cost: number;
};

type PastPointsData = {
  id: string;
  user_id: string;
  points: number;
  date: string;
};

async function registerIntake(intakeData: IntakeData): Promise<void> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) throw userError || new Error("User not logged in");

  const { error } = await supabase
    .from('intake')
    .insert([{ ...intakeData, user_id: user.id }])
    .select();

  if (error) throw error;
}

async function getAllIntakes(): Promise<IntakeItem[]> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) throw userError || new Error("User not logged in");

  const { data, error } = await supabase
    .from('intake')
    .select()
    .eq('user_id', user.id);

  if (error) throw error;

  return (data || []).map((item: any) => ({
    id: item.id,
    name: item.name,
    points: item.points,
    date: item.date,
  }));
}

async function deleteIntake(id: string): Promise<void> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) throw userError || new Error("User not logged in");

  const { error } = await supabase
    .from('intake')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) throw error;
}

async function getUserPoints(): Promise<number> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) throw userError || new Error("User not logged in");

  const { data, error } = await supabase
    .from('user_stats')
    .select('points')
    .eq('user_id', user.id);

  if (error) throw error;

  // Return 0 if no records found, otherwise return the points from the first record
  return data && data.length > 0 ? data[0].points : 0;
}

async function calculateStreakFromPastPoints(): Promise<{ currentStreak: number; maxStreak: number; streakWarning: boolean }> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) throw userError || new Error("User not logged in");

  const { data, error } = await supabase
    .from('past_points')
    .select('*')
    .eq('user_id', user.id)
    .order('date', { ascending: true });

  if (error) throw error;

  // Check if user has points today for messaging purposes only
  const todayPoints = await getCurrentDayPoints();
  const hasPositiveActivityToday = todayPoints > 0;
  const hasNegativePointsToday = todayPoints < 0;
  const hasZeroPointsToday = todayPoints === 0;
  
  // Create a set of dates with positive activity (points > 0) from past data only
  const activeDates = new Set(
    (data || [])
      .filter(item => item.points > 0)
      .map(item => item.date)
  );

  const sortedDates = Array.from(activeDates).sort();
  
  if (sortedDates.length === 0) {
    return { currentStreak: 0, maxStreak: 0, streakWarning: hasNegativePointsToday || hasZeroPointsToday };
  }

  // Calculate current streak (working backwards from yesterday using past data only)
  let currentStreak = 0;
  let currentDate = new Date();
  currentDate.setDate(currentDate.getDate() - 1); // Start from yesterday
  
  while (true) {
    const dateStr = currentDate.toISOString().split('T')[0];
    if (activeDates.has(dateStr)) {
      currentStreak++;
      currentDate.setDate(currentDate.getDate() - 1);
    } else {
      break;
    }
  }

  // Calculate max streak using past data only
  let maxStreak = 0;
  let tempStreak = 0;
  let lastDate: Date | null = null;

  for (const dateStr of sortedDates) {
    const currentDate = new Date(dateStr);
    
    if (lastDate === null) {
      tempStreak = 1;
    } else {
      const daysDiff = Math.floor((currentDate.getTime() - lastDate.getTime()) / (24 * 60 * 60 * 1000));
      if (daysDiff === 1) {
        tempStreak++;
      } else {
        maxStreak = Math.max(maxStreak, tempStreak);
        tempStreak = 1;
      }
    }
    
    lastDate = currentDate;
  }
  maxStreak = Math.max(maxStreak, tempStreak);

  // Determine warning based on what will happen at end of day
  // Warning if: streak will end (negative or zero points) OR no activity and had a streak
  const streakWarning = hasNegativePointsToday || (hasZeroPointsToday && currentStreak > 0) || 
                       (!hasPositiveActivityToday && currentStreak > 0);

  return { currentStreak, maxStreak, streakWarning };
}

async function getUserStreak(): Promise<number> {
  const { currentStreak } = await calculateStreakFromPastPoints();
  return currentStreak;
}

async function updateIntake(id: string, updateData: Partial<IntakeData>): Promise<void> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) throw userError || new Error("User not logged in");

  const { error } = await supabase
    .from('intake')
    .update(updateData)
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) throw error;
}

async function searchFoodItems(query: string): Promise<FoodItem[]> {
  console.log('Searching for food items with query:', query);
  
  try {
    const { data, error } = await supabase
      .from('food_items')
      .select('*')
      .ilike('food_name', `%${query}%`)
      .order('food_name')
      .limit(10);

    console.log('Search results:', { data, error, query });

    if (error) {
      console.error('Supabase error details:', {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code
      });
      throw error;
    }

    const mappedData = (data || []).map((item: any) => ({
      id: item.id,
      food_name: item.food_name,
      cost: item.cost,
    }));

    console.log('Mapped search results:', mappedData);
    return mappedData;
  } catch (err) {
    console.error('Error in searchFoodItems:', err);
    throw err;
  }
}

async function getAllFoodItems(): Promise<FoodItem[]> {
  console.log('Getting all food items for debugging...');
  
  try {
    const { data, error } = await supabase
      .from('food_items')
      .select('*')
      .order('food_name')
      .limit(20);

    console.log('All food items results:', { data, error });

    if (error) {
      console.error('Supabase error details:', {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code
      });
      throw error;
    }

    const mappedData = (data || []).map((item: any) => ({
      id: item.id,
      food_name: item.food_name,
      cost: item.cost,
    }));

    console.log('All food items mapped:', mappedData);
    return mappedData;
  } catch (err) {
    console.error('Error in getAllFoodItems:', err);
    throw err;
  }
}

async function getPastPoints(): Promise<PastPointsData[]> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) throw userError || new Error("User not logged in");

  const { data, error } = await supabase
    .from('past_points')
    .select('*')
    .eq('user_id', user.id)
    .order('date', { ascending: true });

  if (error) throw error;

  return data || [];
}

export async function getCurrentDayPoints(): Promise<number> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('No authenticated user');

    const today = new Date().toISOString().split('T')[0];
    
    // First try to get today's points from user_stats with date
    const { data: todayData, error: todayError } = await supabase
      .from('user_stats')
      .select('points')
      .eq('user_id', user.id)
      .eq('date', today)
      .maybeSingle();

    if (!todayError && todayData) {
      return todayData.points || 0;
    }

    // Fallback: get current points from user_stats without date filter
    const { data: currentData, error: currentError } = await supabase
      .from('user_stats')
      .select('points')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!currentError && currentData) {
      return currentData.points || 0;
    }

    // Final fallback: calculate from today's intake
    const { data: intakeData, error: intakeError } = await supabase
      .from('intake')
      .select('points')
      .eq('user_id', user.id)
      .eq('date', today);

    if (!intakeError && intakeData) {
      return intakeData.reduce((sum, item) => sum + (item.points || 0), 0);
    }

    // If all else fails, return 0
    return 0;
  } catch (error) {
    console.error('Error getting current day points:', error);
    return 0; // Return 0 instead of throwing to prevent chart from breaking
  }
}

export { calculateStreakFromPastPoints, deleteIntake, getAllFoodItems, getAllIntakes, getPastPoints, getUserPoints, getUserStreak, registerIntake, searchFoodItems, supabase, updateIntake };
export type { FoodItem, IntakeData, IntakeItem, PastPointsData, UserPoints };

