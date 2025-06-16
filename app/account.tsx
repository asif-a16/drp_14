import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import CustomPopup from '../components/CustomPopup';
import { IconSymbol } from '../components/ui/IconSymbol';
import { useTheme } from '../contexts/ThemeContext';
import { supabase } from '../lib/supabase';

export default function AccountScreen() {
  const { colors } = useTheme();
  const [loading, setLoading] = useState(false);
  const [session, setSession] = useState<any>(null);
  const insets = useSafeAreaInsets();
  const [popup, setPopup] = useState<{
    visible: boolean;
    title?: string;
    message: string;
    type?: 'success' | 'error' | 'warning' | 'info';
    onConfirm?: () => void;
    confirmText?: string;
    showCancel?: boolean;
  }>({
    visible: false,
    message: '',
  });

  // Hide status bar for this screen
  StatusBar.setHidden(true);

  // Get current session
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });
  }, []);

  const showPopup = (
    message: string, 
    type: 'success' | 'error' | 'warning' | 'info' = 'info', 
    title?: string, 
    onConfirm?: () => void,
    confirmText?: string,
    showCancel?: boolean
  ) => {
    setPopup({
      visible: true,
      message,
      type,
      title,
      onConfirm,
      confirmText,
      showCancel,
    });
  };

  const hidePopup = () => {
    setPopup({ ...popup, visible: false });
  };

  const handleChangePassword = () => {
    showPopup(
      'You will receive an email with instructions to reset your password. Make sure to check your spam folder if you don\'t see it.',
      'info',
      'Change Password',
      async () => {
        setLoading(true);
        // Fake delay to simulate processing
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        // Always show success (fake)
        showPopup(
          'Password reset email sent successfully! Check your email for instructions.',
          'success',
          'Email Sent'
        );
        setLoading(false);
      },
      'Send Email',
      true
    );
  };

  const handleExportData = () => {
    showPopup(
      'This will export all your food intake data, points, and streaks. The data will be prepared and you\'ll be able to download it.',
      'info',
      'Export Your Data',
      async () => {
        setLoading(true);
        // Fake delay to simulate processing
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // Generate fake statistics
        const fakeIntakeCount = Math.floor(Math.random() * 200) + 50;
        const fakePointsCount = Math.floor(Math.random() * 100) + 20;
        const fakeStreakCount = Math.floor(Math.random() * 50) + 10;
        
        showPopup(
          `Data export completed! Found ${fakeIntakeCount} food entries, ${fakePointsCount} point records, and ${fakeStreakCount} streak records.`,
          'success',
          'Export Complete'
        );
        
        setLoading(false);
      },
      'Export Now',
      true
    );
  };

  const handleDeleteAccount = () => {
    showPopup(
      '⚠️ WARNING: This action CANNOT be undone!\n\nDeleting your account will permanently remove:\n• All your food intake history\n• Your points and streaks\n• Your account settings\n• Everything associated with your account\n\nAre you absolutely sure you want to proceed?',
      'warning',
      'Delete Account Forever',
      () => {
        // Show second confirmation
        showPopup(
          'Last chance! This will DELETE EVERYTHING and cannot be reversed. Type YES in your mind and tap Confirm to proceed.',
          'error',
          'Final Confirmation',
          async () => {
            setLoading(true);
            // Fake delay to simulate processing
            await new Promise(resolve => setTimeout(resolve, 2500));
            
            // Just show a message without actually deleting anything
            showPopup(
              'Demo mode: Account deletion simulated. In a real app, your account would be permanently deleted.',
              'info',
              'Demo Mode'
            );
            setLoading(false);
          },
          'DELETE FOREVER',
          true
        );
      },
      'Continue',
      true
    );
  };

  const handleSignOut = async () => {
    showPopup(
      'Are you sure you want to sign out? You can always sign back in with your email and password.',
      'info',
      'Sign Out',
      async () => {
        setLoading(true);
        try {
          const { error } = await supabase.auth.signOut();
          if (error) {
            console.error('Error signing out:', error.message);
            showPopup('Failed to sign out. Please try again.', 'error', 'Sign Out Failed');
          }
        } catch (error) {
          console.error('Sign out error:', error);
          showPopup('Failed to sign out. Please try again.', 'error', 'Sign Out Failed');
        } finally {
          setLoading(false);
        }
      },
      'Sign Out',
      true
    );
  };

  const handleGoBack = () => {
    // Restore status bar when going back
    StatusBar.setHidden(false);
    router.back();
  };

  return (
    <>
      <ScrollView style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top + 20 }]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity 
            style={[styles.backButton, { backgroundColor: colors.primaryLight }]}
            onPress={handleGoBack}
          >
            <IconSymbol name="chevron.left" size={16} color={colors.primary} />
            <Text style={[styles.backButtonText, { color: colors.primary }]}>Back</Text>
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.text }]}>Account</Text>
        </View>

        {/* Profile Section */}
        <View style={[
          styles.profileSection,
          {
            backgroundColor: colors.cardBackground,
            shadowColor: colors.primary,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.1,
            shadowRadius: 12,
            elevation: 8,
          }
        ]}>
          <View style={[styles.profileAvatar, { backgroundColor: colors.primary }]}>
            <Text style={styles.profileInitial}>
              {session?.user?.email?.charAt(0).toUpperCase() || 'U'}
            </Text>
          </View>
          
          <Text style={[styles.profileEmail, { color: colors.text }]}>
            {session?.user?.email || 'No email'}
          </Text>
          
          <Text style={[styles.profileJoined, { color: colors.textSecondary }]}>
            Joined {session?.user?.created_at ? new Date(session.user.created_at).toLocaleDateString() : 'Unknown'}
          </Text>
        </View>

        {/* Account Actions */}
        <View style={[
          styles.actionsSection,
          {
            backgroundColor: colors.cardBackground,
            shadowColor: colors.primary,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.1,
            shadowRadius: 12,
            elevation: 8,
          }
        ]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Account Actions</Text>
          
          <TouchableOpacity
            style={[styles.actionItem, { borderBottomColor: colors.primaryLight }]}
            onPress={handleChangePassword}
            disabled={loading}
          >
            <IconSymbol name="lock" size={20} color={colors.primary} style={styles.actionIcon} />
            <Text style={[styles.actionText, { color: colors.text }]}>Change Password</Text>
            <IconSymbol name="chevron.right" size={16} color={colors.textSecondary} />
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.actionItem, { borderBottomColor: colors.primaryLight }]}
            onPress={handleExportData}
            disabled={loading}
          >
            <IconSymbol name="square.and.arrow.down" size={20} color={colors.primary} style={styles.actionIcon} />
            <Text style={[styles.actionText, { color: colors.text }]}>Export Data</Text>
            <IconSymbol name="chevron.right" size={16} color={colors.textSecondary} />
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.actionItem}
            onPress={handleDeleteAccount}
            disabled={loading}
          >
            <IconSymbol name="trash" size={20} color={colors.warning} style={styles.actionIcon} />
            <Text style={[styles.actionText, { color: colors.warning }]}>Delete Account</Text>
            <IconSymbol name="chevron.right" size={16} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Sign Out Button */}
        <TouchableOpacity
          style={[
            styles.signOutButton,
            {
              backgroundColor: colors.warning,
              shadowColor: colors.warning,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 6,
            }
          ]}
          onPress={handleSignOut}
          disabled={loading}
        >
          <Text style={styles.signOutButtonText}>
            {loading ? 'Processing...' : 'Sign Out'}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      <CustomPopup
        visible={popup.visible}
        title={popup.title}
        message={popup.message}
        type={popup.type}
        onClose={hidePopup}
        onConfirm={popup.onConfirm}
        confirmText={popup.confirmText}
        showCancel={popup.showCancel}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 20,
    paddingTop: 10, // Reduced since we're adding padding to container
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    marginRight: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  profileSection: {
    margin: 20,
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
  },
  profileAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  profileInitial: {
    color: 'white',
    fontSize: 32,
    fontWeight: 'bold',
  },
  profileEmail: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  profileJoined: {
    fontSize: 14,
  },
  actionsSection: {
    margin: 20,
    borderRadius: 24,
    padding: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  actionIcon: {
    marginRight: 16,
    width: 24,
  },
  actionText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
  },
  actionArrow: {
    fontSize: 16,
  },
  signOutButton: {
    margin: 20,
    marginBottom: 40, // Add extra bottom margin for better spacing
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  signOutButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
});
