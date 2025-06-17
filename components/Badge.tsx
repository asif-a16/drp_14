import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../contexts/ThemeContext';

interface BadgeProps {
  days: number;
  earned: boolean;
  currentStreak: number;
}

const getBadgeEmoji = (days: number): string => {
  switch (days) {
    case 3: return '🔥';
    case 7: return '⭐';
    case 14: return '💎';
    case 30: return '👑';
    default: return '🏆';
  }
};

const getBadgeTitle = (days: number): string => {
  switch (days) {
    case 3: return 'Fire Starter';
    case 7: return 'Weekly Warrior';
    case 14: return 'Diamond Dedication';
    case 30: return 'Monthly Master';
    default: return 'Achievement';
  }
};

export default function Badge({ days, earned, currentStreak }: BadgeProps) {
  const { colors } = useTheme();

  return (
    <View style={[
      styles.badgeContainer,
      {
        backgroundColor: earned ? colors.primary + '20' : colors.background,
        borderColor: earned ? colors.primary : colors.primaryLight,
        opacity: earned ? 1 : 0.5,
      }
    ]}>
      <Text style={styles.badgeEmoji}>
        {getBadgeEmoji(days)}
      </Text>
      <Text style={[
        styles.badgeTitle,
        { color: earned ? colors.primary : colors.textSecondary }
      ]}>
        {getBadgeTitle(days)}
      </Text>
      <Text style={[
        styles.badgeDays,
        { color: earned ? colors.text : colors.textSecondary }
      ]}>
        {days} days
      </Text>
      {earned ? (
        <View style={[styles.earnedIndicator, { backgroundColor: colors.success }]}>
          <Text style={styles.earnedText}>✓</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  badgeContainer: {
    borderRadius: 16,
    padding: 16,
    margin: 8,
    alignItems: 'center',
    borderWidth: 2,
    minWidth: 120,
    position: 'relative',
  },
  badgeEmoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  badgeTitle: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 4,
  },
  badgeDays: {
    fontSize: 12,
    fontWeight: '500',
  },
  earnedIndicator: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  earnedText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
});
