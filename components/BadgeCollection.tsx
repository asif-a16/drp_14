import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../contexts/ThemeContext';

interface BadgeCollectionProps {
  currentStreak: number;
  maxStreak: number;
}

interface Achievement {
  days: number;
  title: string;
  description: string;
  emoji: string;
}

const ACHIEVEMENTS: Achievement[] = [
  { days: 3, title: 'Getting Started', description: 'Log food for 3 consecutive days', emoji: '🌱' },
  { days: 7, title: 'Week Warrior', description: 'Maintain a 7-day streak', emoji: '💪' },
  { days: 14, title: 'Two Week Champion', description: 'Keep it up for 2 weeks straight', emoji: '🏆' },
  { days: 30, title: 'Monthly Master', description: 'One full month of consistency', emoji: '👑' },
  { days: 50, title: 'Dedication Expert', description: '50 days of commitment', emoji: '⭐' },
  { days: 100, title: 'Century Club', description: '100 days of tracking mastery', emoji: '🎯' },
];

export default function BadgeCollection({ currentStreak, maxStreak }: BadgeCollectionProps) {
  const { colors } = useTheme();

  const getProgressColor = (progress: number, isEarned: boolean) => {
    if (isEarned) return colors.primary;
    if (progress > 0.7) return '#fbbf24'; // amber
    if (progress > 0.3) return '#f59e0b'; // orange
    return colors.textSecondary + '40';
  };

  const getProgressPercentage = (targetDays: number) => {
    return Math.min((maxStreak / targetDays) * 100, 100);
  };

  const getStatusMessage = (targetDays: number, isEarned: boolean, progress: number) => {
    if (isEarned) return 'Achieved! 🎉';
    
    const remaining = targetDays - maxStreak;
    if (remaining === 1) return `${remaining} day to go!`;
    if (remaining <= 5) return `Only ${remaining} days left!`;
    if (progress > 0.5) return `${remaining} days remaining`;
    return `${remaining} days to unlock`;
  };

  const earnedCount = ACHIEVEMENTS.filter(achievement => maxStreak >= achievement.days).length;

  return (
    <View style={[styles.container, { backgroundColor: colors.cardBackground }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>
          🏅 Achievements
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {earnedCount}/{ACHIEVEMENTS.length} unlocked • Best streak: {maxStreak} days
        </Text>
      </View>

      <View style={styles.achievementsList}>
        {ACHIEVEMENTS.map((achievement, index) => {
          const isEarned = maxStreak >= achievement.days;
          const progress = getProgressPercentage(achievement.days) / 100;
          const progressColor = getProgressColor(progress, isEarned);
          const statusMessage = getStatusMessage(achievement.days, isEarned, progress);

          return (
            <View key={achievement.days} style={styles.achievementCard}>
              <View style={styles.achievementHeader}>
                <View style={styles.achievementInfo}>
                  <Text style={[
                    styles.achievementEmoji,
                    { opacity: isEarned ? 1 : 0.4 }
                  ]}>
                    {achievement.emoji}
                  </Text>
                  <View style={styles.achievementText}>
                    <Text style={[
                      styles.achievementTitle,
                      { 
                        color: isEarned ? colors.text : colors.textSecondary,
                        fontWeight: isEarned ? 'bold' : '600'
                      }
                    ]}>
                      {achievement.title}
                    </Text>
                    <Text style={[
                      styles.achievementDescription,
                      { color: colors.textSecondary }
                    ]}>
                      {achievement.description}
                    </Text>
                  </View>
                </View>
                <View style={styles.achievementStatus}>
                  <Text style={[
                    styles.daysText,
                    { color: isEarned ? colors.primary : colors.textSecondary }
                  ]}>
                    {achievement.days} days
                  </Text>
                </View>
              </View>

              {/* Progress Bar */}
              <View style={styles.progressContainer}>
                <View style={[
                  styles.progressBackground,
                  { backgroundColor: colors.background }
                ]}>
                  <View style={[
                    styles.progressBar,
                    {
                      width: `${Math.min(progress * 100, 100)}%`,
                      backgroundColor: progressColor,
                    }
                  ]} />
                </View>
                <Text style={[
                  styles.progressText,
                  { 
                    color: isEarned ? colors.primary : colors.textSecondary,
                    fontWeight: isEarned ? 'bold' : '500'
                  }
                ]}>
                  {statusMessage}
                </Text>
              </View>

              {/* Current Progress Info */}
              {!isEarned && maxStreak > 0 && (
                <View style={styles.currentProgress}>
                  <Text style={[styles.currentProgressText, { color: colors.textSecondary }]}>
                    Progress: {maxStreak}/{achievement.days} days ({Math.round(progress * 100)}%)
                  </Text>
                </View>
              )}
            </View>
          );
        })}
      </View>

      {/* Overall Progress Summary */}
      <View style={[styles.summaryCard, { backgroundColor: colors.background }]}>
        <Text style={[styles.summaryTitle, { color: colors.text }]}>
          🎯 Overall Progress
        </Text>
        <Text style={[styles.summaryText, { color: colors.textSecondary }]}>
          {earnedCount > 0 
            ? `You've unlocked ${earnedCount} achievement${earnedCount !== 1 ? 's' : ''}! Keep going to unlock the rest.`
            : `Start your streak journey! Your first achievement is just ${ACHIEVEMENTS[0].days} days away.`
          }
        </Text>
        {currentStreak > 0 && currentStreak !== maxStreak && (
          <Text style={[styles.currentStreakText, { color: colors.primary }]}>
            Current streak: {currentStreak} day{currentStreak !== 1 ? 's' : ''}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 16,
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
  },
  achievementsList: {
    gap: 16,
  },
  achievementCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  achievementHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  achievementInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
  },
  achievementEmoji: {
    fontSize: 24,
    marginRight: 12,
    marginTop: 2,
  },
  achievementText: {
    flex: 1,
  },
  achievementTitle: {
    fontSize: 16,
    marginBottom: 2,
  },
  achievementDescription: {
    fontSize: 13,
    lineHeight: 18,
  },
  achievementStatus: {
    alignItems: 'flex-end',
  },
  daysText: {
    fontSize: 14,
    fontWeight: '600',
  },
  progressContainer: {
    marginBottom: 8,
  },
  progressBackground: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressBar: {
    height: '100%',
    borderRadius: 4,
    minWidth: 2,
  },
  progressText: {
    fontSize: 13,
    textAlign: 'center',
  },
  currentProgress: {
    marginTop: 4,
  },
  currentProgressText: {
    fontSize: 12,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  summaryCard: {
    marginTop: 20,
    padding: 16,
    borderRadius: 12,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  summaryText: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  currentStreakText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
});
