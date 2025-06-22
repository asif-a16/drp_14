import { supabase } from "@/lib/supabase";
import { StatusBar } from 'expo-status-bar';
import { useState } from "react";
import { AppState, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from 'react-native-safe-area-context';
import { useOnboarding } from "../contexts/OnboardingContext";
import CustomPopup from "./CustomPopup";

AppState.addEventListener('change', async (state) => {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    if (state === 'active') {
      supabase.auth.startAutoRefresh()
    } else {
      supabase.auth.stopAutoRefresh()
    }
  }
})

export default function Auth() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [loading, setLoading] = useState(false)
  const [isSignUp, setIsSignUp] = useState(false)
  const { resetOnboarding } = useOnboarding()
  const [popup, setPopup] = useState<{
    visible: boolean;
    title?: string;
    message: string;
    type?: 'success' | 'error' | 'warning' | 'info';
  }>({
    visible: false,
    message: '',
  })

  const showPopup = (message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info', title?: string) => {
    setPopup({
      visible: true,
      message,
      type,
      title,
    })
  }

  const hidePopup = () => {
    setPopup({ ...popup, visible: false })
  }

  async function signInWithEmail() {
    if (!email.trim() || !password.trim()) {
      showPopup('Please enter both email and password.', 'warning', 'Missing Information')
      return
    }

    setLoading(true)
    setIsSignUp(false) // This is a sign in, not sign up
    const { error } = await supabase.auth.signInWithPassword({
      email: email,
      password: password,
    })
    
    if (error) {
      showPopup(error.message, 'error', 'Sign In Failed')
    } else {
      showPopup('Successfully signed in!', 'success', 'Welcome Back')
    }
    setLoading(false)
  }

  async function signUpWithEmail() {
    if (!email.trim() || !password.trim() || !username.trim()) {
      showPopup('Please enter email, password, and username.', 'warning', 'Missing Information')
      return
    }

    if (password.length < 6) {
      showPopup('Password must be at least 6 characters long.', 'warning', 'Weak Password')
      return
    }

    if (username.length < 3) {
      showPopup('Username must be at least 3 characters long.', 'warning', 'Invalid Username')
      return
    }

    setLoading(true)
    setIsSignUp(true)

    // First check if username is available
    const { data: existingUsers, error: checkError } = await supabase
      .from('profiles')
      .select('username')
      .eq('username', username)
      .single()

    if (checkError && checkError.code !== 'PGRST116') {
      showPopup('Error checking username availability', 'error', 'Sign Up Failed')
      setLoading(false)
      return
    }

    if (existingUsers) {
      showPopup('Username is already taken', 'error', 'Sign Up Failed')
      setLoading(false)
      return
    }

    // Proceed with sign up - the trigger will create the profile
    const { error } = await supabase.auth.signUp({
      email: email,
      password: password,
      options: {
        emailRedirectTo: undefined,
        data: {
          username: username
        }
      }
    })
    
    if (error) {
      showPopup(error.message, 'error', 'Sign Up Failed')
      setIsSignUp(false)
    } else {
      await resetOnboarding()
      showPopup('Account created successfully! Welcome to Undiet!', 'success', 'Welcome!')
    }
    setLoading(false)
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Header Section */}
          <View style={styles.header}>
            <View style={styles.levelBadge}>
              <Text style={styles.levelText}>Welcome</Text>
            </View>
            <Text style={styles.welcomeText}>Welcome to Undiet! 🍎</Text>
            <Text style={styles.subtitleText}>Track your nutrition journey</Text>
          </View>

          {/* Auth Card */}
          <View style={styles.authCard}>
            <Text style={styles.authTitle}>{isSignUp ? 'Create Account' : 'Sign In'}</Text>
            
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                style={styles.input}
                onChangeText={(text) => setEmail(text)}
                value={email}
                placeholder="email@address.com"
                placeholderTextColor="#9ca3af"
                autoCapitalize={'none'}
                keyboardType="email-address"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Password</Text>
              <TextInput
                style={styles.input}
                onChangeText={(text) => setPassword(text)}
                value={password}
                secureTextEntry={true}
                placeholder="Enter your password"
                placeholderTextColor="#9ca3af"
                autoCapitalize={'none'}
              />
            </View>

            {/* Show username field only during sign up */}
            {isSignUp ? (
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Username</Text>
                <TextInput
                  style={styles.input}
                  onChangeText={(text) => setUsername(text)}
                  value={username}
                  placeholder="Choose a username"
                  placeholderTextColor="#9ca3af"
                  autoCapitalize={'none'}
                />
              </View>
            ) : null}

            <View style={styles.buttonContainer}>
              {isSignUp ? (
                <>
                  <TouchableOpacity
                    style={[styles.button, styles.signUpButton]}
                    onPress={signUpWithEmail}
                    disabled={loading}
                  >
                    <Text style={[styles.buttonText, styles.signUpButtonText]}>
                      {loading ? 'Creating Account...' : 'Create Account'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.button, styles.signInButton]}
                    onPress={() => {
                      setIsSignUp(false)
                      setUsername('')
                    }}
                  >
                    <Text style={styles.buttonText}>
                      Already have an account? Sign In
                    </Text>
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <TouchableOpacity
                    style={[styles.button, styles.signInButton]}
                    onPress={signInWithEmail}
                    disabled={loading}
                  >
                    <Text style={styles.buttonText}>
                      {loading ? 'Signing In...' : 'Sign In'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.button, styles.signUpButton]}
                    onPress={() => setIsSignUp(true)}
                  >
                    <Text style={[styles.buttonText, styles.signUpButtonText]}>
                      New here? Create Account
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        </ScrollView>

        <CustomPopup
          visible={popup.visible}
          title={popup.title}
          message={popup.message}
          type={popup.type}
          onClose={hidePopup}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8f6ff",
  },
  header: {
    padding: 24,
    paddingTop: 32,
    alignItems: "center",
  },
  levelBadge: {
    backgroundColor: "#e8d5ff",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 12,
  },
  levelText: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#7c3aed",
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#374151",
    marginBottom: 4,
  },
  subtitleText: {
    fontSize: 16,
    color: "#9ca3af",
  },
  authCard: {
    backgroundColor: "white",
    margin: 20,
    borderRadius: 24,
    padding: 32,
    shadowColor: "#7c3aed",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 12,
  },
  authTitle: {
    fontSize: 28,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 32,
    color: "#374151",
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 8,
  },
  input: {
    borderWidth: 2,
    borderColor: "#e5e7eb",
    borderRadius: 16,
    padding: 16,
    fontSize: 16,
    color: "#374151",
    backgroundColor: "#f9fafb",
  },
  buttonContainer: {
    marginTop: 24,
    gap: 12,
  },
  button: {
    padding: 16,
    borderRadius: 16,
    alignItems: "center",
  },
  signInButton: {
    backgroundColor: "#7c3aed",
    shadowColor: "#7c3aed",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  signUpButton: {
    backgroundColor: "#f3f4f6",
    borderWidth: 2,
    borderColor: "#7c3aed",
  },
  buttonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "white",
  },
  signUpButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#7c3aed",
  },
})