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
  calorie: number;
};

type IntakeItem = {
  id: string;
  title: string;
  points: number;
  date?: string;
};

async function registerIntake(intakeData: IntakeData): Promise<void> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) throw userError || new Error("User not logged in");

  const { error } = await supabase
    .from('intake')
    .insert([{ ...intakeData, user_id: user.id }]);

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
    title: item.name,
    points: item.calorie,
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

export { deleteIntake, getAllIntakes, registerIntake, supabase };
export type { IntakeData, IntakeItem };

