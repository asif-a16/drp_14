import { useFonts } from 'expo-font';
import 'react-native-reanimated';

import Auth from '@/components/Auth';
import OnboardingScreen from '@/components/OnboardingScreen';
import { useColorScheme } from '@/hooks/useColorScheme';
import { supabase } from '@/lib/supabase';
import { DarkTheme, DefaultTheme, ThemeProvider as NavigationThemeProvider } from '@react-navigation/native';
import { Session } from '@supabase/supabase-js';
import { router, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { IconSymbol } from '../components/ui/IconSymbol';
import { OnboardingProvider, useOnboarding } from '../contexts/OnboardingContext';
import { ThemeProvider, useTheme } from '../contexts/ThemeContext';

const addTimestampToUrl = (url: string) => {
  const timestamp = new Date().getTime();
  return `${url}?t=${timestamp}`;
};

function MainApp() {
  const colorScheme = useColorScheme();
  const { colors } = useTheme();
  const [session, setSession] = useState<Session | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [showDropdown, setShowDropdown] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const { hasCompletedOnboarding, completeOnboarding, isLoading: onboardingLoading } = useOnboarding();
  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) console.error('Error signing out:', error.message);
    setAvatarUrl(null);
    setShowDropdown(false);
  };

  const handleAccountPress = () => {
    router.push('/account');
    setShowDropdown(false);
  };

  const handleSettingsPress = () => {
    router.push('/settings');
    setShowDropdown(false);
  };

  const handleInfoPress = () => {
    router.push('/info');
    setShowDropdown(false);
  };

  const toggleDropdown = () => {
    setShowDropdown(!showDropdown);
  };

  const closeDropdown = () => {
    setShowDropdown(false);
  };

  const fetchProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('avatar_url')
        .eq('id', userId)
        .single();

      if (error) throw error;      if (data?.avatar_url) {
        setAvatarUrl(addTimestampToUrl(data.avatar_url));
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  };
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session?.user?.id) {
        fetchProfile(session.user.id);
      } else {
        setAvatarUrl(null);
      }
      setSessionLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setSessionLoading(false);
      if (session?.user?.id) {
        fetchProfile(session.user.id);
      } else {
        setAvatarUrl(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session?.user?.id) return;

    // Subscribe to changes in the profiles table for the current user
    const subscription = supabase
      .channel('profile-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${session.user.id}`,
        },        (payload: { new: { avatar_url?: string } }) => {
          console.log('Profile changed:', payload);
          const newAvatarUrl = payload.new?.avatar_url;
          if (newAvatarUrl) {
            setAvatarUrl(addTimestampToUrl(newAvatarUrl));
          }
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [session?.user?.id]);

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
      {showDropdown && (
        <Pressable style={styles.overlay} onPress={closeDropdown} />
      )}
      <Stack>
        <Stack.Screen 
          name="(tabs)" 
          options={{ 
            headerShown: true,
            title: 'Undiet',
            headerStyle: {
              backgroundColor: colors.cardBackground,
            },
            headerTitleStyle: {
              color: colors.text,
              fontSize: 20,
              fontWeight: 'bold',
            },
            headerRight: () => (
              <View style={styles.headerRightContainer}>
                <TouchableOpacity 
                  style={[
                    styles.profileButton, 
                    { 
                      backgroundColor: colors.primary,
                      shadowColor: colors.primary,
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.3,
                      shadowRadius: 4,
                      elevation: 4,
                    }
                  ]} 
                  onPress={toggleDropdown}
                  activeOpacity={0.7}
                >
                  {avatarUrl ? (
                    <Image 
                      source={{ uri: avatarUrl }}
                      style={styles.profileImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <Text style={styles.profileInitial}>
                      {(session?.user?.email?.charAt(0) || 'U').toUpperCase()}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            ),
          }} 
        />
        <Stack.Screen 
          name="account" 
          options={{ 
            headerShown: false,
          }} 
        />
        <Stack.Screen 
          name="info" 
          options={{ 
            headerShown: false,
          }} 
        />
        <Stack.Screen 
          name="settings" 
          options={{ 
            headerShown: false,
          }} 
        />
        <Stack.Screen name="+not-found" />
      </Stack>
      
      {showDropdown && (
        <View style={[
          styles.dropdown,
          {
            backgroundColor: colors.cardBackground,
            shadowColor: colors.primary,
            borderColor: colors.primaryLight,
          }
        ]}>
          {/* Arrow pointing to profile button */}
          <View style={[styles.arrow, { borderBottomColor: colors.cardBackground }]} />
          
          <TouchableOpacity 
            style={[styles.dropdownItem, { borderBottomColor: colors.primaryLight }]}
            onPress={handleAccountPress}
            activeOpacity={0.7}
          >
            <View style={styles.dropdownItemContent}>
              <IconSymbol name="person" size={16} color={colors.text} />
              <Text style={[styles.dropdownText, { color: colors.text }]}>Account</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.dropdownItem, { borderBottomColor: colors.primaryLight }]}
            onPress={handleInfoPress}
            activeOpacity={0.7}
          >
            <View style={styles.dropdownItemContent}>
              <IconSymbol name="info.circle" size={16} color={colors.text} />
              <Text style={[styles.dropdownText, { color: colors.text }]}>Info</Text>
            </View>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.dropdownItem, { borderBottomColor: colors.primaryLight }]}
            onPress={handleSettingsPress}
            activeOpacity={0.7}
          >
            <View style={styles.dropdownItemContent}>
              <IconSymbol name="cog" size={16} color={colors.text} />
              <Text style={[styles.dropdownText, { color: colors.text }]}>Settings</Text>
            </View>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.dropdownItem}
            onPress={handleSignOut}
            activeOpacity={0.7}
          >
            <View style={styles.dropdownItemContent}>
              <IconSymbol name="rectangle.portrait.and.arrow.right" size={16} color={colors.warning} />
              <Text style={[styles.dropdownText, { color: colors.warning }]}>Sign Out</Text>
            </View>
          </TouchableOpacity>
        </View>
      )}
      
      <StatusBar style="auto" />
    </NavigationThemeProvider>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'transparent',
    zIndex: 999,
  },
  headerRightContainer: {
    marginRight: 16,
  },  profileButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  profileImage: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
  },
  profileInitial: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  dropdown: {
    position: 'absolute',
    top: 90, // Position below header
    right: 16,
    borderRadius: 16,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 20,
    minWidth: 160,
    zIndex: 1000,
    overflow: 'visible',
  },
  arrow: {
    position: 'absolute',
    top: -8,
    right: 20,
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderBottomWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    zIndex: 1001,
  },
  dropdownItem: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  dropdownItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dropdownText: {
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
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
    <SafeAreaProvider>
      <ThemeProvider>
        <OnboardingProvider>
          <MainApp />
        </OnboardingProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
