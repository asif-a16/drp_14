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

export { deleteIntake, getAllFoodItems, getAllIntakes, getUserPoints, getUserStreak, registerIntake, searchFoodItems, supabase, updateIntake };
export type { FoodItem, IntakeData, IntakeItem, UserPoints };

