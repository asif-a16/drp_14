import { ColorPalette, ColorPalettes, useTheme } from '@/contexts/ThemeContext';
import { debugShowRealAnalytics, trackScreenDuration } from '@/lib/supabase';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AnalyticsModal from '../../components/AnalyticsModal';
import CustomPopup from '../../components/CustomPopup';

const PALETTES: { name: string; key: ColorPalette; icon: string; description: string }[] = [
  { name: 'Light', key: 'light', icon: '☀️', description: 'Clean and bright' },
  { name: 'Dark', key: 'dark', icon: '🌙', description: 'Easy on the eyes' },
  { name: 'Purple', key: 'purple', icon: '💜', description: 'Royal and elegant' },
  { name: 'Ocean', key: 'ocean', icon: '🌊', description: 'Cool and calm' },
];

export default function SettingsScreen() {
  const { palette, colors, setPalette } = useTheme();
  const screenStartTime = useRef<number | null>(null);
  const [analyticsModalVisible, setAnalyticsModalVisible] = useState(false);
  const [debugLoading, setDebugLoading] = useState(false);
  const [popup, setPopup] = useState<{
    visible: boolean;
    message: string;
    type?: 'success' | 'error' | 'warning' | 'info';
  }>({
    visible: false,
    message: '',
  });

  const showPopup = (message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info') => {
    setPopup({ visible: true, message, type });
  };

  const hidePopup = () => {
    setPopup({ ...popup, visible: false });
  };

  // Track screen time using useFocusEffect for consistency
  useFocusEffect(
    useCallback(() => {
      // Start tracking time
      screenStartTime.current = Date.now();
      console.log('Settings screen focused, started tracking time');
      
      return () => {
        // Screen unfocused - end tracking
        if (screenStartTime.current !== null) {
          const duration = Math.round((Date.now() - screenStartTime.current) / 1000);
          console.log(`Settings screen unfocused after ${duration} seconds`);
          
          // Only track if duration is reasonable
          if (duration > 0 && duration < 3600) { // 0 seconds to 1 hour
            trackScreenDuration('settings', duration);
          }
          
          screenStartTime.current = null;
        }
      };
    }, [])
  );

  const handlePaletteSelect = (selectedPalette: ColorPalette) => {
    setPalette(selectedPalette);
  };

  const handleDebugUpdateMetrics = async () => {
    setDebugLoading(true);
    try {
      const result = await debugShowRealAnalytics();
      
      if (result.success) {
        showPopup(result.message, 'success');
        console.log('Real analytics details:', result.details);
      } else {
        showPopup(`${result.message}\n\nDetails: ${JSON.stringify(result.details, null, 2)}`, 'error');
        console.error('Analytics failure details:', result.details);
      }
    } catch (error) {
      console.error('Error calling debugShowRealAnalytics:', error);
      showPopup(`Unexpected error: ${error instanceof Error ? error.message : 'Unknown error'}`, 'error');
    } finally {
      setDebugLoading(false);
    }
  };

  const handleAnalyticsPress = async () => {
    if (__DEV__) {
      // In development, show debug info first, then open modal
      await handleDebugUpdateMetrics();
    }
    setAnalyticsModalVisible(true);
  };

  return (
    <ScrollView 
      style={[styles.container, { backgroundColor: colors.background }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Settings</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Customize your app experience
        </Text>
      </View>

      {/* Theme Section */}
      <View style={[
        styles.section, 
        { 
          backgroundColor: colors.cardBackground, 
          shadowColor: colors.primary,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.1,
          shadowRadius: 12,
          elevation: 8,
        }
      ]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>🎨 Theme Palette</Text>
        <Text style={[styles.sectionDescription, { color: colors.textSecondary }]}>
          Choose your preferred color scheme
        </Text>

        <View style={styles.paletteGrid}>
          {PALETTES.map((paletteOption) => (
            <TouchableOpacity
              key={paletteOption.key}
              onPress={() => handlePaletteSelect(paletteOption.key)}
              style={[
                styles.paletteCard,
                { 
                  backgroundColor: ColorPalettes[paletteOption.key].cardBackground, 
                  shadowColor: ColorPalettes[paletteOption.key].primary,
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.1,
                  shadowRadius: 6,
                  elevation: 4,
                },
                palette === paletteOption.key && styles.selectedCard,
                palette === paletteOption.key && { borderColor: colors.primary },
              ]}
            >
              <Text style={styles.paletteIcon}>{paletteOption.icon}</Text>
              <Text style={[
                styles.paletteName, 
                { color: ColorPalettes[paletteOption.key].text }
              ]}>
                {paletteOption.name}
              </Text>
              <Text style={[
                styles.paletteDescription, 
                { color: ColorPalettes[paletteOption.key].textSecondary }
              ]}>
                {paletteOption.description}
              </Text>
              {palette === paletteOption.key && (
                <View style={[styles.selectedBadge, { backgroundColor: colors.primary }]}>
                  <Text style={styles.selectedBadgeText}>✓</Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Current Palette Preview */}
      <View style={[
        styles.section, 
        { 
          backgroundColor: colors.cardBackground, 
          shadowColor: colors.primary,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.1,
          shadowRadius: 12,
          elevation: 8,
        }
      ]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>🖼️ Preview</Text>
        <View style={styles.previewContainer}>
          <View style={styles.colorRow}>
            <View style={[styles.colorSwatch, { backgroundColor: colors.primary }]} />
            <Text style={[styles.colorLabel, { color: colors.text }]}>Primary</Text>
          </View>
          <View style={styles.colorRow}>
            <View style={[styles.colorSwatch, { backgroundColor: colors.text }]} />
            <Text style={[styles.colorLabel, { color: colors.text }]}>Text</Text>
          </View>
          <View style={styles.colorRow}>
            <View style={[styles.colorSwatch, { backgroundColor: colors.cardBackground }]} />
            <Text style={[styles.colorLabel, { color: colors.text }]}>Cards</Text>
          </View>
        </View>
      </View>

      {/* Analytics Section */}
      <View style={[
        styles.section, 
        { 
          backgroundColor: colors.cardBackground, 
          shadowColor: colors.primary,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.1,
          shadowRadius: 12,
          elevation: 8,
        }
      ]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>📊 Analytics</Text>
        <Text style={[styles.sectionDescription, { color: colors.textSecondary }]}>
          {__DEV__ 
            ? 'View usage statistics with debug information' 
            : 'View your app usage statistics'
          }
        </Text>
        
        <TouchableOpacity
          style={[styles.actionButton, { 
            backgroundColor: colors.primary,
            shadowColor: colors.primary,
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
            elevation: 6,
          }]}
          onPress={handleAnalyticsPress}
          disabled={debugLoading}
        >
          <Text style={styles.actionButtonText}>
            {debugLoading ? 'Loading...' : (__DEV__ ? 'View Analytics + Debug' : 'View Analytics')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Debug Section - Only show in development */}
      {__DEV__ && (
        <View style={[
          styles.section, 
          { 
            backgroundColor: colors.cardBackground, 
            shadowColor: colors.warning,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.1,
            shadowRadius: 12,
            elevation: 8,
            borderWidth: 2,
            borderColor: colors.warning + '30',
          }
        ]}>
          <Text style={[styles.sectionTitle, { color: colors.warning }]}>🛠️ Debug Tools</Text>
          <Text style={[styles.sectionDescription, { color: colors.textSecondary }]}>
            Development mode active - debug info included in analytics above
          </Text>
        </View>
      )}

      <AnalyticsModal
        visible={analyticsModalVisible}
        onClose={() => setAnalyticsModalVisible(false)}
      />

      <CustomPopup
        visible={popup.visible}
        message={popup.message}
        type={popup.type}
        onClose={hidePopup}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
  },
  section: {
    margin: 20,
    borderRadius: 24,
    padding: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    marginBottom: 20,
  },
  paletteGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  paletteCard: {
    flex: 1,
    minWidth: 140,
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    position: 'relative',
  },
  selectedCard: {
    borderWidth: 3,
  },
  paletteIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  paletteName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  paletteDescription: {
    fontSize: 12,
    textAlign: 'center',
  },
  selectedBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedBadgeText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  previewContainer: {
    gap: 12,
  },
  colorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  colorSwatch: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  colorLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  actionButton: {
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
  },
  actionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});