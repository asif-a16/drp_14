import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Account from '../components/Account';
import { IconSymbol } from '../components/ui/IconSymbol';
import { useTheme } from '../contexts/ThemeContext';
import { supabase } from '../lib/supabase';

export default function AccountScreen() {
  const { colors } = useTheme();
  const [session, setSession] = useState<any>(null);
  const insets = useSafeAreaInsets();

  // Hide status bar for this screen
  StatusBar.setHidden(true);

  // Get current session and handle auth changes
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        router.replace('/');
      } else {
        setSession(session);
      }
    });

    supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        router.replace('/');
      } else {
        setSession(session);
      }
    });
  }, []);

  if (!session) return null;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}
    >      <TouchableOpacity
        style={[styles.backButton, { backgroundColor: colors.cardBackground }]}
        onPress={() => router.replace('/(tabs)')}
      >
        <IconSymbol name="chevron.left" size={24} color={colors.text} />
      </TouchableOpacity>

      <ScrollView
        style={[styles.content, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.scrollContent}
      >
        <Account session={session} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  backButton: {
    position: 'absolute',
    top: 16,
    left: 16,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
});
