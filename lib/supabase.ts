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

  console.log(error);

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

  console.log(data, error, user.id);

  if (error) throw error;

  // Return 0 if no records found, otherwise return the points from the first record
  return data && data.length > 0 ? data[0].points : 0;
}

async function getUserStreak(): Promise<number> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) throw userError || new Error("User not logged in");

  const { data, error } = await supabase
    .from('user_stats')
    .select('streak')
    .eq('user_id', user.id);

  console.log(data, error, user.id);

  if (error) throw error;

  // Return 0 if no records found, otherwise return the streak from the first record
  return data && data.length > 0 ? data[0].streak : 0;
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

export { deleteIntake, getAllIntakes, getUserPoints, getUserStreak, registerIntake, supabase, updateIntake };
export type { IntakeData, IntakeItem, UserPoints };

