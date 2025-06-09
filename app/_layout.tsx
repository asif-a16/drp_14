import { useFonts } from 'expo-font';
import 'react-native-reanimated';

import Auth from '@/components/Auth';
import OnboardingScreen from '@/components/OnboardingScreen';
import { useColorScheme } from '@/hooks/useColorScheme';
import { supabase } from '@/lib/supabase';
import { DarkTheme, DefaultTheme, ThemeProvider as NavigationThemeProvider } from '@react-navigation/native';
import { Session } from '@supabase/supabase-js';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { OnboardingProvider, useOnboarding } from '../contexts/OnboardingContext';
import { ThemeProvider, useTheme } from '../contexts/ThemeContext';

function MainApp() {
  const colorScheme = useColorScheme();
  const { colors } = useTheme();
  const [session, setSession] = useState<Session | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const { hasCompletedOnboarding, completeOnboarding, isLoading: onboardingLoading } = useOnboarding();

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) console.error('Error signing out:', error.message);
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setSessionLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setSessionLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Show loading while checking session and onboarding status
  if (sessionLoading || onboardingLoading) {
    return null; // You could add a loading screen here
  }

  // User is not authenticated
  if (!session?.user) {
    return <Auth />;
  }

  // User is authenticated but hasn't completed onboarding
  if (!hasCompletedOnboarding) {
    return <OnboardingScreen onComplete={completeOnboarding} />;
  }

  // User is authenticated and has completed onboarding
  return (
    <NavigationThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen 
          name="(tabs)" 
          options={{ 
            headerShown: true,
            title: 'Undiet',
            headerStyle: {
              backgroundColor: colors.cardBackground,
              shadowColor: colors.primary,
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 8,
              elevation: 8,
              borderBottomWidth: 0,
            },
            headerTitleStyle: {
              color: colors.text,
              fontSize: 20,
              fontWeight: 'bold',
            },
            headerRight: () => (
              <TouchableOpacity style={[
                styles.signOutButton, 
                { 
                  backgroundColor: colors.primary, 
                  shadowColor: colors.primary,
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.3,
                  shadowRadius: 4,
                  elevation: 4,
                }
              ]} onPress={handleSignOut}>
                <Text style={styles.signOutText}>Sign Out</Text>
              </TouchableOpacity>
            ),
          }} 
        />
        <Stack.Screen name="+not-found" />
      </Stack>
      <StatusBar style="auto" />
    </NavigationThemeProvider>
  );
}

const styles = StyleSheet.create({
  signOutButton: {
    marginRight: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signOutText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 14,
  },
});

export default function RootLayout() {
  const [loaded] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  if (!loaded) {
    return null;
  }

  return (
    <ThemeProvider>
      <OnboardingProvider>
        <MainApp />
      </OnboardingProvider>
    </ThemeProvider>
  );
}
