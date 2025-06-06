import { useFonts } from 'expo-font';
import 'react-native-reanimated';

import Auth from '@/components/Auth';
import OnboardingScreen from '@/components/OnboardingScreen';
import { useColorScheme } from '@/hooks/useColorScheme';
import { supabase } from '@/lib/supabase';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Session } from '@supabase/supabase-js';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { OnboardingProvider, useOnboarding } from '../contexts/OnboardingContext';

function MainApp() {
  const colorScheme = useColorScheme();
  const [session, setSession] = useState<Session | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const { hasCompletedOnboarding, completeOnboarding, isLoading: onboardingLoading } = useOnboarding();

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
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="+not-found" />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  if (!loaded) {
    return null;
  }

  return (
    <OnboardingProvider>
      <MainApp />
    </OnboardingProvider>
  );
}
