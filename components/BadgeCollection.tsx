import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import Badge from './Badge';

interface BadgeCollectionProps {
  currentStreak: number;
  maxStreak: number;
}

const BADGE_THRESHOLDS = [3, 7, 14, 30];

export default function BadgeCollection({ currentStreak, maxStreak }: BadgeCollectionProps) {
  const { colors } = useTheme();

  const earnedBadges = BADGE_THRESHOLDS.filter(threshold => maxStreak >= threshold);
  const totalBadges = BADGE_THRESHOLDS.length;

  return (
    <View style={[styles.container, { backgroundColor: colors.cardBackground }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>
          Achievements
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {earnedBadges.length}/{totalBadges} badges earned
        </Text>
      </View>
      
      <FlatList
        data={BADGE_THRESHOLDS}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.badgesList}
        keyExtractor={(item) => item.toString()}
        renderItem={({ item }) => (
          <Badge
            days={item}
            earned={maxStreak >= item}
            currentStreak={currentStreak}
          />
        )}
      />
      
      {earnedBadges.length > 0 && (
        <View style={[styles.statsContainer, { backgroundColor: colors.background }]}>
          <Text style={[styles.statsText, { color: colors.text }]}>
            Latest achievement: {earnedBadges[earnedBadges.length - 1]} day streak! 🎉
          </Text>
          {maxStreak !== currentStreak && (
            <Text style={[styles.statsText, { color: colors.textSecondary, fontSize: 12, marginTop: 4 }]}>
              Best streak: {maxStreak} days
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 16,
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
  },
  badgesList: {
    paddingHorizontal: 8,
  },
  statsContainer: {
    marginTop: 16,
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  statsText: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
});
