import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL || "",
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "",
  {
    auth: {
      storage: AsyncStorage as any,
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

type UserData = {
  user_id: string;
  date: string;
  duration_homescreen: number;
  duration_streaks: number;
  duration_settings: number;
  number_of_times_log_food_pressed: number;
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

async function getUserStreak(): Promise<{ streak: number; maxStreak: number }> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) throw userError || new Error("User not logged in");

  const { data, error } = await supabase
    .from('user_stats')
    .select('streak, max_streak')
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) throw error;

  return {
    streak: data?.streak || 0,
    maxStreak: data?.max_streak || 0,
  };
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

    const today = getTodayDateString();
    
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

// User analytics tracking functions
async function trackScreenDuration(screen: 'homescreen' | 'streaks' | 'settings' | 'recent' | 'socials' | 'graph', duration: number): Promise<void> {
  // Only track if duration is positive and reasonable (less than 1 hour)
  if (duration <= 0 || duration > 3600) {
    console.warn(`Invalid duration for ${screen}: ${duration} seconds. Skipping tracking.`);
    return;
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) return; // Silently fail for analytics

  const today = getTodayDateString();
  
  try {
    console.log(`Tracking ${duration} seconds on ${screen} for date ${today}`);
    
    // Get current values to add to existing data
    const { data: existingData, error: fetchError } = await supabase
      .from('user_data')
      .select('*')
      .eq('user_id', user.id)
      .eq('date', today)
      .maybeSingle();

    if (fetchError) throw fetchError;

    // Calculate new values by adding to existing
    const currentValues = existingData || {
      duration_homescreen: 0,
      duration_streaks: 0,
      duration_settings: 0,
      number_of_times_log_food_pressed: 0
    };

    const newData = {
      user_id: user.id,
      date: today,
      duration_homescreen: currentValues.duration_homescreen + (screen === 'homescreen' ? duration : 0),
      duration_streaks: currentValues.duration_streaks + (screen === 'streaks' ? duration : 0),
      duration_settings: currentValues.duration_settings + (screen === 'settings' ? duration : 0),
      number_of_times_log_food_pressed: currentValues.number_of_times_log_food_pressed
    };

    // Use UPSERT for consistent data handling
    const result = await createOrUpdateUserDataRecord(newData);
    
    if (!result.success) {
      console.error('Failed to track screen duration:', result.message);
    }
  } catch (error) {
    console.error('Error tracking screen duration:', error);
    // Don't throw - analytics failures shouldn't break the app
  }
}

async function trackLogFoodPressed(): Promise<void> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) return; // Silently fail for analytics

  const today = getTodayDateString();
  
  try {
    // Get current values to increment
    const { data: existingData, error: fetchError } = await supabase
      .from('user_data')
      .select('*')
      .eq('user_id', user.id)
      .eq('date', today)
      .maybeSingle();

    if (fetchError) throw fetchError;

    const currentValues = existingData || {
      duration_homescreen: 0,
      duration_streaks: 0,
      duration_settings: 0,
      number_of_times_log_food_pressed: 0
    };

    const newData = {
      user_id: user.id,
      date: today,
      duration_homescreen: currentValues.duration_homescreen,
      duration_streaks: currentValues.duration_streaks,
      duration_settings: currentValues.duration_settings,
      number_of_times_log_food_pressed: currentValues.number_of_times_log_food_pressed + 1
    };

    // Use UPSERT for consistent data handling
    const result = await createOrUpdateUserDataRecord(newData);
    
    if (!result.success) {
      console.error('Failed to track log food pressed:', result.message);
    }
  } catch (error) {
    console.error('Error tracking log food pressed:', error);
    // Don't throw - analytics failures shouldn't break the app
  }
}

// Helper function to get today's date string
function getTodayDateString(): string {
  return new Date().toISOString().split('T')[0];
}

// Helper function to format date string
function formatDateString(date: Date): string {
  return date.toISOString().split('T')[0];
}

// Helper function to create or update user data record
async function createOrUpdateUserDataRecord(data: UserData): Promise<{ success: boolean; message: string }> {
  try {
    const { error } = await supabase
      .from('user_data')
      .upsert(data, {
        onConflict: 'user_id,date'
      });

    if (error) {
      console.error('Error upserting user data:', error);
      return { success: false, message: error.message };
    }

    return { success: true, message: 'User data updated successfully' };
  } catch (error) {
    console.error('Error in createOrUpdateUserDataRecord:', error);
    return { 
      success: false, 
      message: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

// Helper function to check user data permissions
async function checkUserDataPermissions(): Promise<{ success: boolean; message: string; details?: any }> {
  try {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return {
        success: false,
        message: 'Authentication failed',
        details: { error: userError?.message || 'User not logged in' }
      };
    }

    // Test basic read permission
    const { data: readTest, error: readError } = await supabase
      .from('user_data')
      .select('*')
      .eq('user_id', user.id)
      .limit(1);

    if (readError) {
      return {
        success: false,
        message: 'Read permission test failed',
        details: { error: readError.message, code: readError.code }
      };
    }

    // Test write permission
    const testData = {
      user_id: user.id,
      date: getTodayDateString(),
      duration_homescreen: 0,
      duration_streaks: 0,
      duration_settings: 0,
      number_of_times_log_food_pressed: 0
    };

    const { error: writeError } = await supabase
      .from('user_data')
      .upsert(testData, { onConflict: 'user_id,date' });

    if (writeError) {
      return {
        success: false,
        message: 'Write permission test failed',
        details: { error: writeError.message, code: writeError.code }
      };
    }

    return {
      success: true,
      message: 'All permissions working correctly',
      details: { userId: user.id, recordsFound: readTest?.length || 0 }
    };
  } catch (error) {
    return {
      success: false,
      message: 'Permission check failed',
      details: { error: error instanceof Error ? error.message : 'Unknown error' }
    };
  }
}

// Helper function to validate user data table
async function validateUserDataTable(): Promise<{ success: boolean; message: string; details?: any }> {
  try {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return {
        success: false,
        message: 'Authentication failed',
        details: { error: userError?.message || 'User not logged in' }
      };
    }

    // Check if table exists and is accessible
    const { data, error, count } = await supabase
      .from('user_data')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id);

    if (error) {
      return {
        success: false,
        message: 'Table validation failed',
        details: { 
          error: error.message, 
          code: error.code,
          hint: error.hint,
          details: error.details
        }
      };
    }

    return {
      success: true,
      message: 'User data table is valid and accessible',
      details: { 
        userId: user.id, 
        userRecordCount: count || 0,
        tableAccessible: true
      }
    };
  } catch (error) {
    return {
      success: false,
      message: 'Table validation error',
      details: { error: error instanceof Error ? error.message : 'Unknown error' }
    };
  }
}

// Get user analytics for a date range
async function getUserAnalytics(startDate: string, endDate: string): Promise<UserData[]> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) throw userError || new Error("User not logged in");

  const { data, error } = await supabase
    .from('user_data')
    .select('*')
    .eq('user_id', user.id)
    .gte('date', startDate)
    .lte('date', endDate)
    .order('date', { ascending: true });

  if (error) throw error;

  return data || [];
}

// Debug function to update user metrics
async function debugUpdateUserMetrics(): Promise<{ success: boolean; message: string }> {
  try {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return { success: false, message: 'User not authenticated' };
    }

    const today = getTodayDateString();
    
    // Create some test analytics data
    const testData = {
      user_id: user.id,
      date: today,
      duration_homescreen: Math.floor(Math.random() * 300) + 60, // 1-5 minutes
      duration_streaks: Math.floor(Math.random() * 180) + 30,    // 30s-3min
      duration_settings: Math.floor(Math.random() * 120) + 15,   // 15s-2min
      number_of_times_log_food_pressed: Math.floor(Math.random() * 5) + 1
    };

    const result = await createOrUpdateUserDataRecord(testData);
    
    if (result.success) {
      return { success: true, message: 'Debug metrics updated successfully' };
    } else {
      return { success: false, message: `Failed to update debug metrics: ${result.message}` };
    }
  } catch (error) {
    console.error('Error in debugUpdateUserMetrics:', error);
    return { 
      success: false, 
      message: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

// Real analytics debug function that shows actual tracked data
async function debugShowRealAnalytics(): Promise<{ success: boolean; message: string; details?: any }> {
  console.log('Starting debugShowRealAnalytics - displaying real tracked data...');
  
  try {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return {
        success: false,
        message: 'Authentication failed',
        details: { error: userError?.message || 'User not logged in' }
      };
    }

    const today = getTodayDateString();
    console.log('Fetching real analytics for date:', today);

    // Get today's actual tracked data
    const { data: todayData, error: todayError } = await supabase
      .from('user_data')
      .select('*')
      .eq('user_id', user.id)
      .eq('date', today)
      .maybeSingle();

    // Get last 7 days of data for trend analysis
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const weekStartDate = formatDateString(sevenDaysAgo);

    const { data: weekData, error: weekError } = await supabase
      .from('user_data')
      .select('*')
      .eq('user_id', user.id)
      .gte('date', weekStartDate)
      .order('date', { ascending: true });

    // Get total historical data count
    const { count: totalDays, error: countError } = await supabase
      .from('user_data')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id);

    if (todayError || weekError || countError) {
      return {
        success: false,
        message: 'Failed to fetch analytics data',
        details: {
          todayError: todayError?.message,
          weekError: weekError?.message,
          countError: countError?.message
        }
      };
    }

    const todayStats = todayData || {
      duration_homescreen: 0,
      duration_streaks: 0,
      duration_settings: 0,
      number_of_times_log_food_pressed: 0
    };

    // Calculate week totals and averages
    const weekTotals = (weekData || []).reduce((acc, day) => ({
      homescreen: acc.homescreen + (day.duration_homescreen || 0),
      streaks: acc.streaks + (day.duration_streaks || 0),
      settings: acc.settings + (day.duration_settings || 0),
      foodLogs: acc.foodLogs + (day.number_of_times_log_food_pressed || 0)
    }), { homescreen: 0, streaks: 0, settings: 0, foodLogs: 0 });

    const weekDays = weekData?.length || 0;
    const weekAverages = weekDays > 0 ? {
      homescreen: Math.round(weekTotals.homescreen / weekDays),
      streaks: Math.round(weekTotals.streaks / weekDays),
      settings: Math.round(weekTotals.settings / weekDays),
      foodLogs: Math.round(weekTotals.foodLogs / weekDays)
    } : { homescreen: 0, streaks: 0, settings: 0, foodLogs: 0 };

    const todayTotalTime = todayStats.duration_homescreen + todayStats.duration_streaks + todayStats.duration_settings;
    const weekTotalTime = weekTotals.homescreen + weekTotals.streaks + weekTotals.settings;

    return {
      success: true,
      message: `Real Analytics Data Retrieved`,
      details: {
        dataSource: 'Live database - no fake numbers',
        today: {
          date: today,
          hasData: !!todayData,
          screenTime: {
            homescreen: `${Math.floor(todayStats.duration_homescreen / 60)}:${String(todayStats.duration_homescreen % 60).padStart(2, '0')}`,
            streaks: `${Math.floor(todayStats.duration_streaks / 60)}:${String(todayStats.duration_streaks % 60).padStart(2, '0')}`,
            settings: `${Math.floor(todayStats.duration_settings / 60)}:${String(todayStats.duration_settings % 60).padStart(2, '0')}`,
            total: `${Math.floor(todayTotalTime / 60)}:${String(todayTotalTime % 60).padStart(2, '0')}`
          },
          foodLogPresses: todayStats.number_of_times_log_food_pressed,
          rawData: todayStats
        },
        week: {
          daysWithData: weekDays,
          totalTime: `${Math.floor(weekTotalTime / 60)}:${String(weekTotalTime % 60).padStart(2, '0')}`,
          averagePerDay: `${Math.floor((weekTotalTime / weekDays) / 60)}:${String(Math.round((weekTotalTime / weekDays) % 60)).padStart(2, '0')}`,
          totals: {
            homescreen: `${Math.floor(weekTotals.homescreen / 60)}:${String(weekTotals.homescreen % 60).padStart(2, '0')}`,
            streaks: `${Math.floor(weekTotals.streaks / 60)}:${String(weekTotals.streaks % 60).padStart(2, '0')}`,
            settings: `${Math.floor(weekTotals.settings / 60)}:${String(weekTotals.settings % 60).padStart(2, '0')}`,
            foodLogs: weekTotals.foodLogs
          },
          dailyAverages: {
            homescreen: `${Math.floor(weekAverages.homescreen / 60)}:${String(weekAverages.homescreen % 60).padStart(2, '0')}`,
            streaks: `${Math.floor(weekAverages.streaks / 60)}:${String(weekAverages.streaks % 60).padStart(2, '0')}`,
            settings: `${Math.floor(weekAverages.settings / 60)}:${String(weekAverages.settings % 60).padStart(2, '0')}`,
            foodLogs: weekAverages.foodLogs
          }
        },
        historical: {
          totalDaysTracked: totalDays || 0
        },
        insights: [
          todayTotalTime === 0 ? '📊 No screen time tracked today yet' : `📊 ${Math.floor(todayTotalTime / 60)} minutes tracked today`,
          todayStats.number_of_times_log_food_pressed === 0 ? '🍎 No food logged today yet' : `🍎 ${todayStats.number_of_times_log_food_pressed} food entries today`,
          weekDays === 0 ? '📈 No data for the past week' : `📈 Active ${weekDays} days this week`,
          weekTotalTime > 0 ? `⏱️ Average ${Math.floor((weekTotalTime / weekDays) / 60)} min/day this week` : '⏱️ No activity this week'
        ]
      }
    };

  } catch (error) {
    console.error('Error in debugShowRealAnalytics:', error);
    
    return {
      success: false,
      message: `Failed to fetch real analytics: ${error instanceof Error ? error.message : 'Unknown error'}`,
      details: {
        error: error instanceof Error ? error.message : 'Unknown error',
        type: error instanceof Error ? error.name : 'Unknown',
        suggestion: 'Check database connection and user permissions'
      }
    };
  }
}

// Badge types and definitions
interface BadgeDefinition {
  days: number;
  title: string;
  description: string;
  emoji: string;
  category: 'starter' | 'weekly' | 'monthly' | 'quarterly' | 'yearly' | 'milestone' | 'legendary';
}

interface StoredBadge {
  user_id: string;
  badge: string;  // This is the title of the badge
  date: string;   // ISO date string
}

// Badge definitions map - maps badge titles to their full definitions
const BADGE_DEFINITIONS: { [key: string]: BadgeDefinition } = {
  'First Step': { days: 1, title: 'First Step', description: 'Log your very first meal', emoji: '👶', category: 'starter' },
  'Getting Started': { days: 3, title: 'Getting Started', description: 'Three days of tracking', emoji: '🌿', category: 'starter' },
  'Work Week': { days: 5, title: 'Work Week', description: 'Five days of dedication', emoji: '💼', category: 'starter' },
  'Week Warrior': { days: 7, title: 'Week Warrior', description: 'One full week of tracking', emoji: '🏆', category: 'weekly' },
  'Two Week Champion': { days: 14, title: 'Two Week Champion', description: 'Fortnight of dedication', emoji: '👑', category: 'weekly' },
  'Three Weeks': { days: 21, title: 'Three Weeks', description: 'Habit formation complete', emoji: '🧠', category: 'weekly' },
  'February Complete': { days: 28, title: 'February Complete', description: 'Leap year or not', emoji: '📅', category: 'weekly' },
  'January Champion': { days: 31, title: 'January Champion', description: 'Longest month mastered', emoji: '🎊', category: 'monthly' }
  // Add more badges as needed
};

// Function to transform a stored badge into a full badge definition with achievement date
function transformBadge(storedBadge: StoredBadge): BadgeDefinition & { date_achieved: string } {
  const definition = BADGE_DEFINITIONS[storedBadge.badge];
  if (!definition) {
    throw new Error(`Unknown badge: ${storedBadge.badge}`);
  }
  return {
    ...definition,
    date_achieved: storedBadge.date
  };
}

// Function to get all badges for the current user
async function getUserBadges(): Promise<(BadgeDefinition & { date_achieved: string })[]> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) throw userError || new Error("User not logged in");

  const { data, error } = await supabase
    .from('badges')
    .select('*')
    .eq('user_id', user.id);

  if (error) throw error;

  return (data || []).map(badge => transformBadge(badge as StoredBadge));
}

// Function to check if a user has a specific badge
async function hasBadge(badgeTitle: string): Promise<boolean> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) throw userError || new Error("User not logged in");

  const { data, error } = await supabase
    .from('badges')
    .select('*')
    .eq('user_id', user.id)
    .eq('badge', badgeTitle)
    .maybeSingle();

  if (error) throw error;

  return !!data;
}

// Function to award a badge to a user
async function awardBadge(badgeTitle: string): Promise<void> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) throw userError || new Error("User not logged in");

  // Check if badge exists in definitions
  if (!BADGE_DEFINITIONS[badgeTitle]) {
    throw new Error(`Unknown badge: ${badgeTitle}`);
  }

  // Don't award if user already has this badge
  const hasExisting = await hasBadge(badgeTitle);
  if (hasExisting) return;

  // Award the badge
  const { error } = await supabase
    .from('badges')
    .insert({
      user_id: user.id,
      badge: badgeTitle,
      date: new Date().toISOString().split('T')[0] // Store just the date portion
    });

  if (error) throw error;
}

// Function to like a badge
async function likeBadge(userId: string, badge: string, date: string): Promise<boolean> {
  try {
    const { data, error } = await supabase.rpc('like_badge', {
      p_badge_owner_id: userId,
      p_badge: badge,
      p_badge_date: date
    });
    
    if (error) throw error;
    return !!data; // returns true if the like was added, false if already liked
  } catch (error) {
    console.error('Error liking badge:', error);
    throw error;
  }
}

// Function to unlike a badge
async function unlikeBadge(userId: string, badge: string, date: string): Promise<boolean> {
  try {
    const { data, error } = await supabase.rpc('unlike_badge', {
      p_badge_owner_id: userId,
      p_badge: badge,
      p_badge_date: date
    });
    
    if (error) throw error;
    return !!data; // returns true if the like was removed, false if it wasn't liked
  } catch (error) {
    console.error('Error unliking badge:', error);
    throw error;
  }
}

// Function to check if a user has liked a specific badge
async function hasLikedBadge(ownerId: string, badge: string, date: string): Promise<boolean> {
  try {
    const { data, error } = await supabase.rpc('has_liked_badge', {
      p_badge_owner_id: ownerId,
      p_badge: badge,
      p_badge_date: date
    });
    
    if (error) throw error;
    return !!data;
  } catch (error) {
    console.error('Error checking if badge is liked:', error);
    throw error;
  }
}

// Function to check and award badges based on streak
async function checkAndAwardBadges(streak: number): Promise<(BadgeDefinition & { date_achieved: string })[]> {
  const newBadges: (BadgeDefinition & { date_achieved: string })[] = [];

  // Get all badges that should be awarded for this streak
  const badgesToCheck = Object.values(BADGE_DEFINITIONS)
    .filter(def => def.days <= streak)
    .map(def => def.title);

  for (const badgeTitle of badgesToCheck) {
    const hasThisBadge = await hasBadge(badgeTitle);
    if (!hasThisBadge) {
      await awardBadge(badgeTitle);
      newBadges.push({
        ...BADGE_DEFINITIONS[badgeTitle],
        date_achieved: new Date().toISOString().split('T')[0]
      });
    }
  }

  return newBadges;
}

// Subscribe to user_stats changes to check for new badges when streaks update
async function subscribeToStreakUpdates(onUpdate: (streak: number) => void): Promise<() => void> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) throw userError || new Error("User not logged in");

  // Subscribe to changes in user_stats for this user
  const subscription = supabase
    .channel('user_stats_changes')
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'user_stats',
        filter: `user_id=eq.${user.id}`
      },
      async (payload: any) => {
        // Check if streak or max_streak changed
        const newStreak = payload.new.streak || 0;
        const newMaxStreak = payload.new.max_streak || 0;
        const maxStreakToCheck = Math.max(newStreak, newMaxStreak);
        
        // Check for new badges based on the new streak values
        if (maxStreakToCheck > 0) {
          await checkAndAwardBadges(maxStreakToCheck);
          onUpdate(maxStreakToCheck);
        }
      }
    )
    .subscribe();

  // Return an unsubscribe function
  return () => {
    subscription.unsubscribe();
  };
}

// Function to get friend badge activity (including user's own badges)
async function getFriendBadgeActivity(): Promise<Array<{
  username: string;
  badge: string;
  date: string;
  badge_info: BadgeDefinition;
  user_id: string;
  likes: number;
}>> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) throw userError || new Error("User not logged in");

  // Get all accepted friends
  const { data: friends, error: friendsError } = await supabase
    .from('friends')
    .select('user_id, friend_id')
    .eq('is_accepted', true)
    .or(`user_id.eq.${user.id},friend_id.eq.${user.id}`);

  if (friendsError) throw friendsError;

  // Get friend IDs (excluding current user)
  const friendIds = friends ? friends
    .map(f => f.user_id === user.id ? f.friend_id : f.user_id)
    .filter(Boolean) : [];

  // Include current user's ID along with friend IDs
  const allUserIds = [user.id, ...friendIds];

  if (allUserIds.length === 0) return [];
  
  // Get badge activity for all users (friends + current user)
  const { data: badgeActivity, error: badgeError } = await supabase
    .from('badges')
    .select('*')
    .in('user_id', allUserIds)
    .order('date', { ascending: false })
    .order('badge', { ascending: true })
    .order('user_id', { ascending: true });

  if (badgeError) throw badgeError;
  if (!badgeActivity) return [];

  // Get usernames for each user_id (including current user)
  const userIds = [...new Set(badgeActivity.map(b => b.user_id))];
  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('id, username')
    .in('id', userIds);

  if (profilesError) throw profilesError;
  if (!profiles) return [];

  // Create a map of user_id to username for quick lookup
  const usernameMap = Object.fromEntries(
    profiles.map(p => [p.id, p.username])
  );
  
  // Get like status for each badge
  const enrichedActivity = await Promise.all(
    badgeActivity.map(async (activity: any) => {
      const hasLiked = await hasLikedBadge(
        activity.user_id,
        activity.badge,
        activity.date
      );

      return {
        username: usernameMap[activity.user_id] || 'Unknown User',
        badge: activity.badge,
        date: activity.date,
        badge_info: BADGE_DEFINITIONS[activity.badge],
        user_id: activity.user_id,
        likes: activity.likes || 0,
        hasLiked
      };
    })
  );

  return enrichedActivity;
}

async function getIntakesInDateRange(startDate: string, endDate: string): Promise<IntakeItem[]> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) throw userError || new Error("User not logged in");

  console.log(`Database query: fetching intake from ${startDate} to ${endDate} for user ${user.id}`);

  const { data, error } = await supabase
    .from('intake')
    .select()
    .eq('user_id', user.id)
    .gte('date', startDate)
    .lt('date', endDate) // Use lt instead of lte to avoid edge cases
    .order('date', { ascending: false }); // Most recent first

  if (error) {
    console.error('Database query error:', error);
    throw error;
  }

  const mappedData = (data || []).map((item: any) => ({
    id: item.id,
    name: item.name,
    points: item.points,
    date: item.date,
  }));

  console.log(`Database returned ${mappedData.length} items:`, mappedData.map(item => ({ name: item.name, date: item.date })));

  return mappedData;
}

export { awardBadge, BADGE_DEFINITIONS, checkAndAwardBadges, getFriendBadgeActivity, getUserBadges, hasBadge, hasLikedBadge, likeBadge, subscribeToStreakUpdates, unlikeBadge };
export type { BadgeDefinition, FoodItem, IntakeData, IntakeItem, PastPointsData, StoredBadge, UserData, UserPoints };

  export {
    checkUserDataPermissions,
    createOrUpdateUserDataRecord,
    debugShowRealAnalytics,
    debugUpdateUserMetrics,
    deleteIntake,
    formatDateString,
    getAllFoodItems,
    getAllIntakes,
    getIntakesInDateRange,
    getPastPoints,
    getTodayDateString,
    getUserAnalytics,
    getUserPoints,
    getUserStreak,
    registerIntake,
    searchFoodItems,
    supabase,
    trackLogFoodPressed,
    trackScreenDuration,
    updateIntake,
    validateUserDataTable
  };

