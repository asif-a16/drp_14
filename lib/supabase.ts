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
async function trackScreenDuration(screen: 'homescreen' | 'streaks' | 'settings', duration: number): Promise<void> {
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

export { calculateStreakFromPastPoints, checkUserDataPermissions, createOrUpdateUserDataRecord, debugShowRealAnalytics, debugUpdateUserMetrics, deleteIntake, formatDateString, getAllFoodItems, getAllIntakes, getPastPoints, getTodayDateString, getUserAnalytics, getUserPoints, getUserStreak, registerIntake, searchFoodItems, supabase, trackLogFoodPressed, trackScreenDuration, updateIntake, validateUserDataTable };
export type { FoodItem, IntakeData, IntakeItem, PastPointsData, UserData, UserPoints };

