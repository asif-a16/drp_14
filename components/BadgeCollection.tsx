import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { getUserBadges, supabase } from '../lib/supabase';
import { IconSymbol } from './ui/IconSymbol';

interface BadgeCollectionProps {
  cs: number;
  ms: number;
}

interface BadgeItem {
  days: number;
  title: string;
  description: string;
  emoji: string;
  category: 'starter' | 'weekly' | 'monthly' | 'quarterly' | 'yearly' | 'milestone' | 'legendary';
}

interface BadgeWithLikes extends BadgeItem {
  likes?: number;
  hasLiked?: boolean;
  isLiking?: boolean;
  dateAchieved?: string;
}

const BADGES: BadgeWithLikes[] = [
  // Starter Badges (1-7 days)
  { days: 1, title: 'First Step', description: 'Log your very first meal', emoji: '👶', category: 'starter' },
  { days: 3, title: 'Getting Started', description: 'Three days of tracking', emoji: '🌿', category: 'starter' },
  { days: 5, title: 'Work Week', description: 'Five days of dedication', emoji: '💼', category: 'starter' },
  { days: 7, title: 'Week Warrior', description: 'One full week of tracking', emoji: '🏆', category: 'weekly' },

  // Weekly Badges (1-4 weeks)
  { days: 14, title: 'Two Week Champion', description: 'Fortnight of dedication', emoji: '👑', category: 'weekly' },
  { days: 21, title: 'Three Weeks', description: 'Habit formation complete', emoji: '🧠', category: 'weekly' },

  // Monthly Badges (1 month and beyond)
  { days: 28, title: 'February Complete', description: 'Leap year or not', emoji: '📅', category: 'weekly' },
  { days: 31, title: 'January Champion', description: 'Longest month mastered', emoji: '🎊', category: 'monthly' },

  // Extended Monthly (30-60 days)
  { days: 32, title: 'Chess Master', description: '32 pieces, 32 days', emoji: '♟️', category: 'monthly' },
  { days: 33, title: 'Double Trouble', description: 'Thirty-three and free', emoji: '🎸', category: 'monthly' },
  { days: 35, title: 'Five Weeks', description: 'Work week times seven', emoji: '📊', category: 'monthly' },
  { days: 37, title: 'Prime Achiever', description: 'Mathematically perfect', emoji: '🔢', category: 'monthly' },
  { days: 40, title: 'Forty Days', description: 'Biblical dedication', emoji: '⛰️', category: 'monthly' },
  { days: 42, title: 'Answer to Everything', description: 'The ultimate answer', emoji: '🌌', category: 'monthly' },
  { days: 45, title: 'Six Weeks Plus', description: 'A month and a half', emoji: '📈', category: 'monthly' },
  { days: 50, title: 'Half Century', description: 'Golden milestone reached', emoji: '🏅', category: 'milestone' },
  { days: 55, title: 'Speed Limit', description: 'Highway to success', emoji: '🛣️', category: 'monthly' },
  { days: 60, title: 'Two Months', description: 'Sixty days of glory', emoji: '🥇', category: 'milestone' },

  // Quarterly Achievements (60-100 days)
  { days: 65, title: 'Retirement Age', description: 'Senior streak status', emoji: '👴', category: 'quarterly' },
  { days: 70, title: 'Septuagenarian', description: 'Seventy days strong', emoji: '🎭', category: 'quarterly' },
  { days: 75, title: 'Three Quarters', description: 'Diamond anniversary', emoji: '💎', category: 'quarterly' },
  { days: 77, title: 'Lucky Sevens', description: 'Jackpot achievement', emoji: '🎰', category: 'quarterly' },
  { days: 80, title: 'Octogenarian', description: 'Eighty days around the world', emoji: '🌍', category: 'quarterly' },
  { days: 85, title: 'Speed of Light', description: 'Einstein would be proud', emoji: '⚡', category: 'quarterly' },
  { days: 88, title: 'Piano Keys', description: 'Musical mastery', emoji: '🎹', category: 'quarterly' },
  { days: 90, title: 'Three Months', description: 'Quarterly champion', emoji: '📊', category: 'quarterly' },
  { days: 95, title: 'Nearly Century', description: 'Almost at 100', emoji: '🏁', category: 'quarterly' },
  { days: 99, title: 'One Away', description: 'So close to greatness', emoji: '🤏', category: 'quarterly' },
  { days: 100, title: 'Century Club', description: 'Triple digit mastery', emoji: '💯', category: 'milestone' },

  // Milestone Achievements (100-365 days)
  { days: 111, title: 'Triple Ones', description: 'Lucky number sequence', emoji: '🎯', category: 'milestone' },
  { days: 120, title: 'Four Months', description: 'Third of a year', emoji: '🗓️', category: 'milestone' },
  { days: 125, title: 'Cube of Five', description: '5³ mathematical beauty', emoji: '📐', category: 'milestone' },
  { days: 150, title: 'Sesquicentennial', description: 'Five months achieved', emoji: '🎊', category: 'milestone' },
  { days: 175, title: 'Almost Six Months', description: 'Getting closer to half year', emoji: '⏳', category: 'milestone' },
  { days: 180, title: 'Half Year Hero', description: 'Six months of dedication', emoji: '🦸‍♂️', category: 'milestone' },
  { days: 200, title: 'Double Century', description: 'Two hundred days strong', emoji: '🏏', category: 'milestone' },
  { days: 222, title: 'Triple Twos', description: 'Perfect symmetry', emoji: '⚖️', category: 'milestone' },
  { days: 250, title: 'Quarter Millennium', description: 'Ancient achievement', emoji: '🏛️', category: 'milestone' },
  { days: 270, title: 'Nine Months', description: 'Full term commitment', emoji: '👶', category: 'milestone' },
  { days: 300, title: 'Triple Century', description: 'Spartan dedication', emoji: '⚔️', category: 'milestone' },
  { days: 333, title: 'Triple Threes', description: 'Divine perfection', emoji: '👼', category: 'milestone' },

  // Yearly Achievements (365+ days)
  { days: 365, title: 'Annual Legend', description: 'One full year mastered', emoji: '🏆', category: 'yearly' },
  { days: 400, title: 'Quad Century', description: 'Four hundred days strong', emoji: '💪', category: 'yearly' },
  { days: 444, title: 'Quad Fours', description: 'Quadruple perfection', emoji: '🍀', category: 'yearly' },
  { days: 500, title: 'Half Millennium', description: 'Legendary status achieved', emoji: '👑', category: 'yearly' },
  { days: 555, title: 'Quintuple Fives', description: 'Five-fold excellence', emoji: '⭐', category: 'yearly' },
  { days: 600, title: 'Sexcentennial', description: 'Six hundred days supreme', emoji: '🌟', category: 'yearly' },
  { days: 666, title: 'Beast Mode', description: 'Devilishly dedicated', emoji: '😈', category: 'yearly' },
  { days: 700, title: 'Magnificent Seven', description: 'Seven hundred strong', emoji: '🤠', category: 'yearly' },
  { days: 730, title: 'Two Years', description: 'Biennial champion', emoji: '🥇', category: 'yearly' },
  { days: 777, title: 'Lucky Sevens Max', description: 'Ultimate luck achievement', emoji: '🎰', category: 'yearly' },
  { days: 800, title: 'Octocentennial', description: 'Eight hundred days elite', emoji: '🐙', category: 'yearly' },
  { days: 888, title: 'Infinite Eights', description: 'Eternal prosperity', emoji: '♾️', category: 'yearly' },
  { days: 900, title: 'Nine Hundred', description: 'Almost to the grand', emoji: '🔥', category: 'yearly' },
  { days: 999, title: 'Triple Nines', description: 'One day from perfection', emoji: '🎯', category: 'yearly' },
  { days: 1000, title: 'Millennium Master', description: 'One thousand days legend', emoji: '🌍', category: 'legendary' },

  // Legendary Achievements (1000+ days)
  { days: 1095, title: 'Three Year Titan', description: 'Triple year mastery', emoji: '🦾', category: 'legendary' },
  { days: 1111, title: 'Quad Ones', description: 'Perfect alignment', emoji: '🎭', category: 'legendary' },
  { days: 1200, title: 'Dozen Centuries', description: 'Twelve hundred days', emoji: '📊', category: 'legendary' },
  { days: 1365, title: 'Leap Year Plus', description: 'Beyond annual mastery', emoji: '🐸', category: 'legendary' },
  { days: 1460, title: 'Four Year Olympian', description: 'Olympic dedication', emoji: '🏅', category: 'legendary' },
  { days: 1500, title: 'Sesquimillennial', description: 'Fifteen hundred strong', emoji: '🏰', category: 'legendary' },
  { days: 1600, title: 'Sweet Sixteen Hundreds', description: 'Coming of age in thousands', emoji: '🎂', category: 'legendary' },
  { days: 1700, title: 'Seventeen Hundreds', description: 'Revolutionary achievement', emoji: '🗽', category: 'legendary' },
  { days: 1800, title: 'Eighteen Hundreds', description: 'Industrial strength streak', emoji: '⚙️', category: 'legendary' },
  { days: 1825, title: 'Five Year Hero', description: 'Half decade mastery', emoji: '🦸‍♀️', category: 'legendary' },
  { days: 1900, title: 'Nineteen Hundreds', description: 'Turn of century dedication', emoji: '🕰️', category: 'legendary' },
  { days: 2000, title: 'New Millennium', description: 'Y2K survivor streak', emoji: '💻', category: 'legendary' },
  { days: 2222, title: 'Quad Twos Supreme', description: 'Ultimate symmetry master', emoji: '⚖️', category: 'legendary' },
  { days: 2500, title: 'Quarter of Ten K', description: 'Twenty-five hundred legend', emoji: '🏔️', category: 'legendary' },
  { days: 2737, title: 'Lucky Seven Years', description: 'Seven and a half years', emoji: '🍀', category: 'legendary' },
  { days: 3000, title: 'Three Millennia', description: 'Three thousand days god', emoji: '⚡', category: 'legendary' },
  { days: 3333, title: 'Triple Threes Max', description: 'Divine trinity perfection', emoji: '😇', category: 'legendary' },
  { days: 3650, title: 'Decade Destroyer', description: 'Ten years of perfection', emoji: '💥', category: 'legendary' },
  { days: 4000, title: 'Four Millennia', description: 'Eleven years strong', emoji: '🗿', category: 'legendary' },
  { days: 4444, title: 'Quad Fours Max', description: 'Quadruple luck incarnate', emoji: '🍀', category: 'legendary' },
  { days: 5000, title: 'Five Millennia', description: 'Nearly fourteen years', emoji: '🌌', category: 'legendary' },
  { days: 5555, title: 'Quintuple Fives Max', description: 'Fifteen year legend', emoji: '⭐', category: 'legendary' },
  { days: 6000, title: 'Six Millennia', description: 'Sixteen and a half years', emoji: '🎆', category: 'legendary' },
  { days: 6666, title: 'Beast Mode Maximum', description: 'Eighteen year demon', emoji: '👹', category: 'legendary' },
  { days: 7000, title: 'Seven Millennia', description: 'Nineteen year master', emoji: '🔱', category: 'legendary' },
  { days: 7300, title: 'Twenty Year Titan', description: 'Two decades supreme', emoji: '👑', category: 'legendary' },
  { days: 7777, title: 'Lucky Sevens Infinity', description: 'Twenty-one year luck god', emoji: '🎰', category: 'legendary' },
  { days: 8000, title: 'Eight Millennia', description: 'Twenty-two year legend', emoji: '🐉', category: 'legendary' },
  { days: 8888, title: 'Infinite Eights Max', description: 'Twenty-four year immortal', emoji: '♾️', category: 'legendary' },
  { days: 9000, title: 'Over Nine Thousand', description: 'Dragon Ball Z reference', emoji: '🐲', category: 'legendary' },
  { days: 9999, title: 'Nines Perfection', description: 'Twenty-seven year master', emoji: '👑', category: 'legendary' },
  { days: 10000, title: 'Ten Thousand Days', description: 'The ultimate achievement', emoji: '🌟', category: 'legendary' },
];

export default function BadgeCollection({ cs, ms }: BadgeCollectionProps) {
  const { colors } = useTheme();
  const [badgesWithLikes, setBadgesWithLikes] = useState<BadgeWithLikes[]>(BADGES);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  let currentStreak = cs || 0;
  let maxStreak = ms || 0;

  // Get current user ID
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUserId(session?.user?.id || null);
    });
  }, []);

  // Set up real-time likes subscription
  useEffect(() => {
    if (!userId) return;
    // Channel for regular INSERT events on badge_likes
    const badgeLikesChannel = supabase
      .channel('badge_likes_inserts')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'badge_likes',
        },
        (payload) => {
          console.log('Badge like inserted:', payload);
          const payloadData = payload.new;
          const { badge_owner_id, badge, badge_date } = payloadData as any;

          if (badge_owner_id === userId) {
            // Someone liked our badge, update the UI
            setBadgesWithLikes(prev => prev.map(badgeItem => {
              if (badgeItem.title === badge && badgeItem.dateAchieved === badge_date) {
                return {
                  ...badgeItem,
                  likes: (badgeItem.likes || 0) + 1
                };
              }
              return badgeItem;
            }));
          }
        }
      )
      .subscribe();

    // Channel for DELETE events via the log table
    const deleteLogChannel = supabase
      .channel('badge_likes_deletes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT', // We're listening for INSERTs to the log table
          schema: 'public',
          table: 'deleted_rows_log',
        },
        (payload) => {
          console.log('Delete log entry:', payload);
          const logData = payload.new;

          // Only process if this log entry is for badge_likes table
          if (logData.table_name === 'badge_likes') {
            const deletedRowData = logData.row_data;
            const { badge_owner_id, badge, badge_date } = deletedRowData as any;

            console.log('Badge like deleted:', deletedRowData);

            if (badge_owner_id === userId) {
              // Someone unliked our badge, update the UI
              setBadgesWithLikes(prev => prev.map(badgeItem => {
                if (badgeItem.title === badge && badgeItem.dateAchieved === badge_date) {
                  return {
                    ...badgeItem,
                    likes: Math.max((badgeItem.likes || 0) - 1, 0)
                  };
                }
                return badgeItem;
              }));
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(badgeLikesChannel);
      supabase.removeChannel(deleteLogChannel);
    };
  }, [userId]);

  // Fetch likes data for earned badges
  useEffect(() => {
    const fetchLikesData = async () => {
      try {
        // Get user's actual badges from database
        const userBadges = await getUserBadges();

        // Create a map of earned badges with their achievement dates
        const earnedBadgesMap = new Map(
          userBadges.map(badge => [badge.title, badge.date_achieved])
        );
        // console.log('Earned badges map:', earnedBadgesMap);

        // Update badges with likes data for earned ones
        const updatedBadges = await Promise.all(
          BADGES.map(async (badge) => {
            const dateAchieved = earnedBadgesMap.get(badge.title);
            if (dateAchieved && maxStreak >= badge.days) {
              // This badge is earned, fetch likes data
              try {
                // console.log(`Fetching likes for badge: ${badge.title}, date: ${dateAchieved}, userId: ${userId}`);
                // Get actual likes count from database using correct table name
                const { data: likesData, error } = await supabase
                  .from('badge_likes')
                  .select('*')
                  .eq('badge_owner_id', userId)
                  .eq('badge', badge.title)
                  .eq('badge_date', dateAchieved);

                if (error) {
                  console.error('Error fetching likes:', error);
                  throw error;
                }

                // console.log(`Likes data for ${badge.title}:`, likesData);
                const likes = likesData?.length || 0;
                const hasLiked = false; // Can't like own badges

                return {
                  ...badge,
                  likes,
                  hasLiked,
                  dateAchieved,
                  isLiking: false
                };
              } catch (error) {
                console.error('Error fetching likes for badge:', badge.title, error);
                return {
                  ...badge,
                  dateAchieved,
                  likes: 0,
                  hasLiked: false,
                  isLiking: false
                };
              }
            }
            return badge;
          })
        );

        // console.log('Final updated badges:', updatedBadges.filter(b => b.dateAchieved));
        setBadgesWithLikes(updatedBadges);
      } catch (error) {
        console.error('Error fetching badges data:', error);
      } finally {
        setLoading(false);
      }
    };

    if (maxStreak > 0 && userId) {
      fetchLikesData();
    } else {
      setLoading(false);
    }
  }, [maxStreak, userId]);

  const getCategoryColor = (category: BadgeItem['category']) => {
    switch (category) {
      case 'starter': return '#10b981'; // green
      case 'weekly': return '#3b82f6'; // blue
      case 'monthly': return '#8b5cf6'; // purple
      case 'quarterly': return '#f59e0b'; // amber
      case 'yearly': return '#ef4444'; // red
      case 'milestone': return '#ec4899'; // pink
      case 'legendary': return '#fbbf24'; // gold
      default: return colors.primary;
    }
  };

  const getProgressColor = (progress: number, isEarned: boolean, category: BadgeItem['category']) => {
    if (isEarned) return getCategoryColor(category);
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
  const earnedCount = BADGES.filter(badge => maxStreak >= badge.days).length;

  // Show only limited badges with ellipses
  const earnedBadges = BADGES.filter(badge => maxStreak >= badge.days);
  const upcomingBadges = BADGES.filter(badge => maxStreak < badge.days);
  // Show last 3 earned and next 5 upcoming
  const recentEarned = earnedBadges.slice(-3); // Remove .reverse() to show in correct order
  const nextUpcoming = upcomingBadges.slice(0, 5);

  const showEarnedEllipses = earnedBadges.length > 3;
  const showUpcomingEllipses = upcomingBadges.length > 5;

  return (
    <View style={[styles.container, { backgroundColor: colors.cardBackground }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>
          🏅 Badges
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {earnedCount}/{BADGES.length} unlocked • Best streak: {maxStreak} days
        </Text>
      </View>

      <View style={styles.achievementsList}>
        {/* Show ellipses for older earned achievements */}
        {showEarnedEllipses && (
          <View style={[styles.ellipsesContainer, { backgroundColor: colors.background }]}>
            <Text style={[styles.ellipsesText, { color: colors.textSecondary }]}>
              ••• {earnedBadges.length - 3} more badges earned
            </Text>
          </View>
        )}

        {/* Recent earned achievements - now in correct chronological order */}
        {recentEarned.map((badge) => {
          const progressColor = getCategoryColor(badge.category);
          const statusMessage = 'Achieved! 🎉';
          const badgeWithLikes = badgesWithLikes.find(b => b.title === badge.title);

          return (
            <View key={`earned-${badge.days}`} style={[
              styles.achievementCard,
              {
                borderColor: getCategoryColor(badge.category) + '30',
                backgroundColor: getCategoryColor(badge.category) + '10'
              }
            ]}>
              <View style={styles.achievementHeader}>
                <View style={styles.achievementInfo}>
                  <Text style={styles.achievementEmoji}>
                    {badge.emoji}
                  </Text>
                  <View style={styles.achievementText}>
                    <Text style={[
                      styles.achievementTitle,
                      {
                        color: colors.text,
                        fontWeight: 'bold'
                      }
                    ]}>
                      {badge.title}
                    </Text>
                    <Text style={[
                      styles.achievementDescription,
                      { color: colors.textSecondary }
                    ]}>
                      {badge.description}
                    </Text>
                    <Text style={[
                      styles.categoryText,
                      { color: getCategoryColor(badge.category) }
                    ]}>
                      {badge.category.toUpperCase()}
                    </Text>
                  </View>
                </View>
                <View style={styles.achievementStatus}>
                  <Text style={[
                    styles.daysText,
                    { color: getCategoryColor(badge.category) }
                  ]}>
                    {badge.days} days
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
                      width: '100%',
                      backgroundColor: progressColor,
                    }
                  ]} />
                </View>
                <Text style={[
                  styles.progressText,
                  {
                    color: getCategoryColor(badge.category),
                    fontWeight: 'bold'
                  }
                ]}>
                  {statusMessage}
                </Text>
              </View>

              {/* Likes Section for Earned Badges */}
              <View style={styles.likesSection}>
                <View style={styles.likesContainer}>
                  <IconSymbol
                    size={20}
                    name="heart.fill"
                    color={colors.warning}
                  />
                  <Text style={[styles.likesText, { color: colors.text }]}>
                    {badgeWithLikes!.likes || 0} like{(badgeWithLikes!.likes || 0) !== 1 ? 's' : ''}
                  </Text>
                </View>
                {badgeWithLikes!.dateAchieved && (
                  <Text style={[styles.achievedDateText, { color: colors.textSecondary }]}>
                    Earned {new Date(badgeWithLikes!.dateAchieved).toLocaleDateString()}
                  </Text>
                )}
              </View>
            </View>
          );
        })}

        {/* Upcoming badges */}
        {nextUpcoming.map((badge) => {
          const isEarned = false;
          const progress = getProgressPercentage(badge.days) / 100;
          const progressColor = getProgressColor(progress, isEarned, badge.category);
          const statusMessage = getStatusMessage(badge.days, isEarned, progress);

          return (
            <View key={`upcoming-${badge.days}`} style={[
              styles.achievementCard,
              { borderColor: getCategoryColor(badge.category) + '30' }
            ]}>
              <View style={styles.achievementHeader}>
                <View style={styles.achievementInfo}>
                  <Text style={[
                    styles.achievementEmoji,
                    { opacity: 0.4 }
                  ]}>
                    {badge.emoji}
                  </Text>
                  <View style={styles.achievementText}>
                    <Text style={[
                      styles.achievementTitle,
                      {
                        color: colors.textSecondary,
                        fontWeight: '600'
                      }
                    ]}>
                      {badge.title}
                    </Text>
                    <Text style={[
                      styles.achievementDescription,
                      { color: colors.textSecondary }
                    ]}>
                      {badge.description}
                    </Text>
                    <Text style={[
                      styles.categoryText,
                      { color: getCategoryColor(badge.category) }
                    ]}>
                      {badge.category.toUpperCase()}
                    </Text>
                  </View>
                </View>
                <View style={styles.achievementStatus}>
                  <Text style={[
                    styles.daysText,
                    { color: colors.textSecondary }
                  ]}>
                    {badge.days} days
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
                    color: colors.textSecondary,
                    fontWeight: '500'
                  }
                ]}>
                  {statusMessage}
                </Text>
              </View>

              {/* Current Progress Info */}
              {maxStreak > 0 && (
                <View style={styles.currentProgress}>
                  <Text style={[styles.currentProgressText, { color: colors.textSecondary }]}>
                    Progress: {maxStreak}/{badge.days} days ({Math.round(progress * 100)}%)
                  </Text>
                </View>
              )}
            </View>
          );
        })}

        {/* Show ellipses for future achievements */}
        {showUpcomingEllipses && (
          <View style={[styles.ellipsesContainer, { backgroundColor: colors.background }]}>
            <Text style={[styles.ellipsesText, { color: colors.textSecondary }]}>
              ••• {upcomingBadges.length - 5} more badges to discover
            </Text>
          </View>
        )}
      </View>

      {/* Overall Progress Summary */}
      <View style={[styles.summaryCard, { backgroundColor: colors.background }]}>
        <Text style={[styles.summaryTitle, { color: colors.text }]}>
          🎯 Overall Progress
        </Text>
        <Text style={[styles.summaryText, { color: colors.textSecondary }]}>
          {earnedCount > 0
            ? `You've unlocked ${earnedCount} badge${earnedCount !== 1 ? 's' : ''}! ${BADGES.length - earnedCount} more to discover.`
            : `Start your streak journey! Your first badge is just ${BADGES[0].days} day away.`
          }
        </Text>
        {(currentStreak > 0 && currentStreak !== maxStreak) && (
          <Text style={[styles.currentStreakText, { color: colors.primary }]}>
            Current streak: {currentStreak} day{currentStreak !== 1 ? 's' : ''}
          </Text>
        )}
        {nextUpcoming.length > 0 && (
          <Text style={[styles.nextGoalText, { color: colors.primary }]}>
            Next goal: {nextUpcoming[0]?.title} ({nextUpcoming[0]?.days} days)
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
  categoryText: {
    fontSize: 10,
    fontWeight: 'bold',
    marginTop: 2,
  },
  nextGoalText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 4,
  },
  ellipsesContainer: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderStyle: 'dashed',
  },
  ellipsesText: {
    fontSize: 14,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  likesSection: {
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingTop: 8,
  },
  likesContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  likesText: {
    fontSize: 18,
    marginLeft: 6,
    fontWeight: '600',
    color: 'black',
  },
  achievedDateText: {
    fontSize: 12,
    marginTop: 4,
    fontStyle: 'italic',
  },
});
