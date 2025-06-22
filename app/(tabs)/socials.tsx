import { IconSymbol } from '@/components/ui/IconSymbol';
import { useTheme } from '@/contexts/ThemeContext';
import { getFriendBadgeActivity, likeBadge, supabase, unlikeBadge } from '@/lib/supabase';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface Profile {
  id: string;
  username: string;
  full_name?: string;
  avatar_url?: string;
}

interface FriendRequest {
  id: string;
  user_id: string;
  friend_id: string;
  is_accepted: boolean;
  created_at: string;
  profiles?: Profile;
  direction?: 'incoming' | 'outgoing';
}

interface BadgeActivity {
  username: string;
  badge: string;
  date: string;
  user_id: string;
  likes: number;
  isLiking?: boolean;
  hasLiked: boolean;
  badge_info: {
    days: number;
    title: string;
    description: string;
    emoji: string;
    category: string;
  };
}

interface GroupedActivity {
  date: string;
  activities: BadgeActivity[];
}

const MENU = [
  { key: 'activity', label: 'Activity' },
  { key: 'friends', label: 'Friends' },
  { key: 'add', label: 'Add Friend' },
];

export default function SocialsScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState('activity');
  const [activityFeed, setActivityFeed] = useState<BadgeActivity[]>([]);
  // Add Friend state
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sentRequests, setSentRequests] = useState<Set<string>>(new Set());
  const [userId, setUserId] = useState<string | null>(null);
  const [pendingRequests, setPendingRequests] = useState<FriendRequest[]>([]);
  const [acceptedFriends, setAcceptedFriends] = useState<FriendRequest[]>([]);
  const refreshIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUserId(session?.user?.id || null);
    });
  }, []);

  const fetchFriendsData = async () => {
    if (!userId) return;
    
    try {
      // Fetch incoming pending requests (where user is the receiver)
      const { data: incomingPending, error: incomingError } = await supabase
        .from('friends')
        .select('*')
        .eq('friend_id', userId)
        .eq('is_accepted', false)
        .order('created_at', { ascending: false });

      if (incomingError) throw incomingError;

      // Fetch outgoing pending requests (where user is the sender)
      const { data: outgoingPending, error: outgoingError } = await supabase
        .from('friends')
        .select('*')
        .eq('user_id', userId)
        .eq('is_accepted', false)
        .order('created_at', { ascending: false });

      if (outgoingError) throw outgoingError;

      // Get profiles for incoming pending requests
      const incomingProfiles = incomingPending ? await Promise.all(
        incomingPending.map(async (request) => {
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', request.user_id)
            .single();
          
          return {
            ...request,
            profiles: profile,
            direction: 'incoming' as const
          };
        })
      ) : [];

      // Get profiles for outgoing pending requests
      const outgoingProfiles = outgoingPending ? await Promise.all(
        outgoingPending.map(async (request) => {
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', request.friend_id)
            .single();
          
          return {
            ...request,
            profiles: profile,
            direction: 'outgoing' as const
          };
        })
      ) : [];

      setPendingRequests([...incomingProfiles, ...outgoingProfiles]);

      // Fetch accepted friends (both directions)
      const { data: accepted, error: acceptedError } = await supabase
        .from('friends')
        .select('*')
        .or(`and(user_id.eq.${userId},is_accepted.eq.true),and(friend_id.eq.${userId},is_accepted.eq.true)`);

      if (acceptedError) throw acceptedError;

      // Get profiles for accepted friends
      const acceptedProfiles = accepted ? await Promise.all(
        accepted.map(async (friend) => {
          const profileId = friend.user_id === userId ? friend.friend_id : friend.user_id;
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', profileId)
            .single();
          
          return {
            ...friend,
            profiles: profile
          };
        })
      ) : [];

      setAcceptedFriends(acceptedProfiles);
    } catch (e: any) {
      console.error('Error fetching friends data:', e);
    }
  };

  // Fetch friends data when userId changes or when a friend request is sent
  useEffect(() => {
    if (userId) {
      fetchFriendsData();
    }
  }, [userId, sentRequests]);

  // Set up real-time subscription for friend requests
  useEffect(() => {
    if (!userId) return;

    const subscription = supabase
      .channel('friend-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'friends',
          filter: `friend_id=eq.${userId}`
        },
        () => {
          fetchFriendsData();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [userId]);

  // Fetch all sent requests when component mounts or when new requests are sent
  useEffect(() => {
    const fetchSentRequests = async () => {
      if (!userId) return;
      
      try {
        const { data, error } = await supabase
          .from('friends')
          .select('friend_id')
          .eq('user_id', userId)
          .eq('is_accepted', false);

        if (error) throw error;

        setSentRequests(new Set(data?.map(req => req.friend_id) || []));
      } catch (e) {
        console.error('Error fetching sent requests:', e);
      }
    };

    fetchSentRequests();
  }, [userId]);

  // Add Friend search handler
  async function handleSearch() {
    if (!userId || !search.trim()) {
      setResults([]);
      setError('Please enter a username to search');
      return;
    }

    setLoading(true);
    setError('');
    setResults([]);

    try {
      // First, get all friend relationships for the current user
      const { data: relationships, error: relError } = await supabase
        .from('friends')
        .select('*')
        .or(`user_id.eq.${userId},friend_id.eq.${userId}`);

      if (relError) throw relError;

      // Get the IDs of all users we're connected with (friends or pending)
      const connectedUserIds = new Set(
        (relationships || []).map(rel => 
          rel.user_id === userId ? rel.friend_id : rel.user_id
        )
      );

      // Search for users by username
      const { data: searchResults, error: searchError } = await supabase
        .from('profiles')
        .select('id, username, full_name, avatar_url')
        .ilike('username', `%${search.trim()}%`);

      if (searchError) throw searchError;

      // Filter out:
      // 1. Current user
      // 2. Users who are already friends
      // 3. Users with pending requests
      const filtered = (searchResults || []).filter(user => 
        user.id !== userId && !connectedUserIds.has(user.id)
      );

      setResults(filtered);
      
      if (filtered.length === 0) {
        if (searchResults?.length === 0) {
          setError('No users found with that username.');
        } else {
          setError('No new users found. Users who are already friends or have pending requests are not shown.');
        }
      }
    } catch (e: any) {
      console.error('Search error:', e);
      setError(e.message || 'Error searching for users.');
    } finally {
      setLoading(false);
    }
  }  // Send friend request
  async function handleAddFriend(friendId: string) {
    if (!userId) return;
    try {
      // Check for any existing friend relationship or request in either direction
      const { data: existing, error: checkError } = await supabase
        .from('friends')
        .select('*')
        .or(`user_id.eq.${userId},friend_id.eq.${userId}`)
        .or(`user_id.eq.${friendId},friend_id.eq.${friendId}`);

      if (checkError) throw checkError;

      if (existing && existing.length > 0) {
        const existingRelation = existing.find(rel => 
          (rel.user_id === userId && rel.friend_id === friendId) || 
          (rel.user_id === friendId && rel.friend_id === userId)
        );

        if (existingRelation) {
          if (existingRelation.is_accepted) {
            setError('You are already friends with this user');
          } else if (existingRelation.user_id === userId) {
            setError('You have already sent a friend request to this user');
          } else {
            setError('This user has already sent you a friend request');
          }
          return;
        }
      }

      // No existing relationship found, create new friend request
      const { error: insertError } = await supabase
        .from('friends')
        .insert({
          user_id: userId,
          friend_id: friendId,
          is_accepted: false
        });
      
      if (insertError) throw insertError;
      
      // Update the sent requests set
      setSentRequests(prev => new Set([...prev, friendId]));
      setError(''); // Clear any previous errors
      fetchFriendsData(); // Refresh friends list
    } catch (e: any) {
      console.error('Error handling friend request:', e);
      setError(e.message || 'Error sending friend request');
    }
  }

  // Accept/Decline logic
  async function handleAcceptRequest(requestUserId: string) {
    if (!userId) return;
    try {
      const { error } = await supabase
        .from('friends')
        .update({ is_accepted: true })
        .eq('user_id', requestUserId)
        .eq('friend_id', userId);
      
      if (error) throw error;
      await fetchFriendsData(); // Refresh immediately
    } catch (e: any) {
      console.error('Error accepting friend request:', e.message);
      // You could add a state for error messages and show them in the UI
    }
  }

  async function handleDeclineRequest(requestUserId: string) {
    if (!userId) return;
    try {
      const { error } = await supabase
        .from('friends')
        .delete()
        .eq('user_id', requestUserId)
        .eq('friend_id', userId);
      
      if (error) throw error;
      await fetchFriendsData(); // Refresh immediately
    } catch (e: any) {
      console.error('Error declining friend request:', e.message);
      // You could add a state for error messages and show them in the UI
    }
  }

  // Remove friend logic
  async function handleRemoveFriend(friendId: string | undefined) {
    if (!userId || !friendId) return;
    try {
      const { error } = await supabase
        .from('friends')
        .delete()
        .or(`and(user_id.eq.${userId},friend_id.eq.${friendId}),and(user_id.eq.${friendId},friend_id.eq.${userId})`);
      
      if (error) throw error;
      setAcceptedFriends((prev) => prev.filter((f) => (f.profiles?.id !== friendId)));
    } catch (e: any) {
      console.error('Error removing friend:', e.message);
      // You could add a state for error messages and show them in the UI
    }
  }

  // Retract a sent friend request
  async function handleRetractRequest(friendId: string) {
    if (!userId) return;
    try {
      const { error } = await supabase
        .from('friends')
        .delete()
        .eq('user_id', userId)
        .eq('friend_id', friendId);
      
      if (error) throw error;
      
      // Remove the friend ID from sentRequests
      setSentRequests(prev => {
        const newSet = new Set(prev);
        newSet.delete(friendId);
        return newSet;
      });
      
      await fetchFriendsData(); // Refresh immediately
    } catch (e: any) {
      console.error('Error retracting friend request:', e.message);
    }
  }

  const fetchActivityFeed = async () => {
    if (selected === 'activity') {
      try {
        const activity = await getFriendBadgeActivity();
        setActivityFeed(activity as any);
      } catch (error) {
        console.error('Error fetching activity feed:', error);
      }
    }
  };

  useEffect(() => {
    // Fetch activity feed when component mounts or selected tab changes
    fetchActivityFeed();
    
    // Clear any existing interval when tab changes
    if (refreshIntervalRef.current) {
      clearInterval(refreshIntervalRef.current);
      refreshIntervalRef.current = null;
    }
  }, [selected]);

  // Add useFocusEffect to refresh data when screen is focused
  useFocusEffect(
    useCallback(() => {
      console.log('Socials screen focused, refreshing activity feed');
      
      // Refresh activity feed when screen is focused
      if (selected === 'activity') {
        fetchActivityFeed();
      }
      
      // Set up periodic refresh every 30 seconds when screen is active
      if (selected === 'activity') {
        refreshIntervalRef.current = setInterval(() => {
          console.log('Periodic refresh of activity feed');
          fetchActivityFeed();
        }, 30000); // Refresh every 30 seconds
      }
      
      return () => {
        // Clear interval when screen loses focus
        if (refreshIntervalRef.current) {
          clearInterval(refreshIntervalRef.current);
          refreshIntervalRef.current = null;
        }
      };
    }, [selected])
  );

  // Cleanup interval on component unmount
  useEffect(() => {
    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
        refreshIntervalRef.current = null;
      }
    };
  }, []);
  const groupActivitiesByDate = (activities: BadgeActivity[]): GroupedActivity[] => {
    const groups: { [key: string]: BadgeActivity[] } = {};
    
    activities.forEach(activity => {
      const date = activity.date;
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(activity);
    });

    // Sort activities within each date group by days required (descending - more days first)
    Object.keys(groups).forEach(date => {
      groups[date].sort((a, b) => {
        // Sort by badge days (descending - higher days first)
        return b.badge_info.days - a.badge_info.days;
      });
    });

    return Object.entries(groups)
      .map(([date, activities]) => ({ date, activities }))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString('en-US', { 
        weekday: 'long',
        month: 'long', 
        day: 'numeric'
      });
    }
  };

  const renderActivity = () => {
    return (
      <ScrollView 
        style={styles.activityScrollContainer} 
        contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.activityContainer}>
          {/* Refresh Button */}
          <TouchableOpacity
            style={[styles.refreshButton, { 
              backgroundColor: colors.primary,
              shadowColor: colors.primary,
            }]}
            onPress={() => {
              console.log('Manual refresh triggered');
              fetchActivityFeed();
            }}
          >
            <IconSymbol name="paperplane.fill" size={16} color="white" />
            <Text style={[styles.refreshButtonText, { color: 'white' }]}>Refresh Feed</Text>
          </TouchableOpacity>

          {activityFeed.length === 0 ? (
            <View style={[styles.emptyState, { backgroundColor: colors.cardBackground }]}>
              <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>
                No recent badge activity.{'\n'}Earn some badges by maintaining your streaks, or add friends to see their achievements!
              </Text>
            </View>
          ) : (
            groupActivitiesByDate(activityFeed).map(({ date, activities }) => (
              <View key={date} style={[styles.dayCard, { backgroundColor: colors.cardBackground }]}>
                <Text style={[styles.dayHeader, { color: colors.primary }]}>
                  {formatDate(date)}
                </Text>
                {activities.map((activity, index) => (
                  <View 
                    key={`${activity.user_id}-${activity.badge}-${activity.date}-${index}`}
                    style={[
                      styles.activityCard,
                      { backgroundColor: colors.background },
                      index === activities.length - 1 && { marginBottom: 0 }
                    ]}
                  >
                    <View style={styles.activityHeader}>
                      <Text style={[styles.emoji]}>{activity.badge_info.emoji}</Text>
                      <View style={styles.activityInfo}>
                        <View style={styles.usernameContainer}>
                          <Text style={[styles.username, { color: activity.user_id === userId ? colors.success : colors.primary }]}>
                            {activity.user_id === userId ? 'You' : activity.username}
                          </Text>
                          {activity.user_id === userId && (
                            <View style={[styles.selfBadge, { backgroundColor: colors.success }]}>
                              <Text style={styles.selfBadgeText}>ME</Text>
                            </View>
                          )}
                        </View>
                        <Text style={[styles.badgeText, { color: colors.text }]}>
                          <Text>earned the </Text>
                          <Text style={{ fontWeight: 'bold' }}>{activity.badge_info.title}</Text>
                          <Text> badge!</Text>
                        </Text>
                      </View>
                    </View>
                    
                  <Text style={[styles.description, { color: colors.textSecondary }]}>
                    {activity.badge_info.description}
                  </Text>
                  
                  <TouchableOpacity
                    style={[
                      styles.likeButton, 
                      { 
                        backgroundColor: activity.hasLiked ? colors.primary : colors.cardBackground,
                        borderColor: activity.hasLiked ? colors.primary : colors.textSecondary,
                        opacity: activity.isLiking || activity.user_id === userId ? 0.5 : 1 
                      }
                    ]}
                    onPress={async () => {
                      if (activity.isLiking || activity.user_id === userId) return; // Prevent double-clicks and self-likes

                      try {
                        // Set temporary loading state
                        setActivityFeed(prev => prev.map(act => 
                          act.user_id === activity.user_id && 
                          act.badge === activity.badge && 
                          act.date === activity.date
                            ? { ...act, isLiking: true }
                            : act
                        ));

                        let success;
                        if (activity.hasLiked) {
                          // Unlike the badge
                          success = await unlikeBadge(activity.user_id, activity.badge, activity.date);
                          if (success) {
                            // Update locally first for immediate feedback
                            setActivityFeed(prev => prev.map(act => 
                              act.user_id === activity.user_id && 
                              act.badge === activity.badge && 
                              act.date === activity.date
                                ? { ...act, likes: Math.max((act.likes || 0) - 1, 0), hasLiked: false, isLiking: false }
                                : act
                            ));
                          }
                        } else {
                          // Like the badge
                          success = await likeBadge(activity.user_id, activity.badge, activity.date);
                          if (success) {
                            // Update locally first for immediate feedback
                            setActivityFeed(prev => prev.map(act => 
                              act.user_id === activity.user_id && 
                              act.badge === activity.badge && 
                              act.date === activity.date
                                ? { ...act, likes: (act.likes || 0) + 1, hasLiked: true, isLiking: false }
                                : act
                            ));
                          }
                        }

                        if (success) {
                          // Then refresh from server in the background
                          const updatedActivity = await getFriendBadgeActivity();
                          setActivityFeed(updatedActivity as any);
                        } else {
                          // Reset loading state if action failed
                          setActivityFeed(prev => prev.map(act => 
                            act.user_id === activity.user_id && 
                            act.badge === activity.badge && 
                            act.date === activity.date
                              ? { ...act, isLiking: false }
                              : act
                          ));
                        }
                      } catch (error) {
                        console.error('Error toggling badge like:', error);
                        // Reset loading state on error
                        setActivityFeed(prev => prev.map(act => 
                          act.user_id === activity.user_id && 
                          act.badge === activity.badge && 
                          act.date === activity.date
                            ? { ...act, isLiking: false }
                            : act
                        ));
                      }
                    }}
                  >
                    <IconSymbol 
                      size={16} 
                      name="heart.fill" 
                      color={activity.hasLiked ? '#fff' : colors.textSecondary}
                    />
                    <Text style={[
                      styles.likeCount, 
                      { color: activity.hasLiked ? '#fff' : colors.textSecondary }
                    ]}>
                      {activity.likes || 0}
                    </Text>
                  </TouchableOpacity>
                </View>
              ))}
          </View>
        ))
          )}
        </View>
      </ScrollView>
    );
  };

  let content;
  if (selected === 'activity') {
    content = renderActivity();
  } else if (selected === 'friends') {    
    content = (
      <ScrollView 
        style={styles.friendsScrollContainer} 
        contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.friendsListContainer}>
          <Text style={[styles.pageText, { color: colors.text, marginBottom: 16 }]}>Friends</Text>
          
          {/* Pending Requests Section */}
          {pendingRequests.length > 0 && (
            <View style={{ width: '100%', marginBottom: 24 }}>
              <Text style={[styles.sectionTitle, { color: colors.warning }]}>Pending Requests</Text>
              {pendingRequests.map((request, x) => (
                <View key={`pending-${x}`} style={[styles.friendRow, { backgroundColor: colors.cardBackground }]}>
                  <View style={styles.friendInfo}>
                    <Text style={[styles.friendUsername, { color: colors.text }]}>
                      @{request.profiles?.username || 'Unknown User'}
                    </Text>
                    {request.profiles?.full_name && (
                      <Text style={[styles.friendFullName, { color: colors.textSecondary }]}>
                        {request.profiles.full_name}
                      </Text>
                    )}
                    <Text style={[styles.requestStatus, { color: colors.textSecondary }]}>
                      {request.direction === 'outgoing' ? 'Request sent' : 'Wants to be friends'}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row' }}>
                    {request.direction === 'incoming' ? (
                      <>
                        <TouchableOpacity
                          style={[styles.actionButton, { backgroundColor: colors.success, marginRight: 8 }]}
                          onPress={() => handleAcceptRequest(request.user_id)}
                        >
                          <Text style={{ color: '#fff', fontWeight: 'bold' }}>Accept</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.actionButton, { backgroundColor: colors.warning }]}
                          onPress={() => handleDeclineRequest(request.user_id)}
                        >
                          <Text style={{ color: '#fff', fontWeight: 'bold' }}>Decline</Text>
                        </TouchableOpacity>
                      </>
                    ) : (
                      <TouchableOpacity
                        style={[styles.actionButton, { backgroundColor: colors.warning }]}
                        onPress={() => handleRetractRequest(request.friend_id)}
                      >
                        <Text style={{ color: '#fff', fontWeight: 'bold' }}>Retract</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Friends List Section */}
          <View style={{ width: '100%' }}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Your Friends</Text>
            {acceptedFriends.length === 0 ? (
              <Text style={{ color: colors.textSecondary, textAlign: 'center', marginTop: 16 }}>
                <Text>No friends yet.</Text>
              </Text>
            ) : (
              <>
                {acceptedFriends.map((friend) => (
                  <View key={`friend-${friend.profiles?.id || friend.id}`} style={[styles.friendRow, { backgroundColor: colors.cardBackground }]}>
                    <View style={styles.friendInfo}>
                      <Text style={[styles.friendUsername, { color: colors.text }]}>
                        @{friend.profiles?.username || 'Unknown User'}
                      </Text>
                      {friend.profiles?.full_name && (
                        <Text style={[styles.friendFullName, { color: colors.textSecondary }]}>
                          {friend.profiles.full_name}
                        </Text>
                      )}
                    </View>
                    <TouchableOpacity
                      style={[styles.actionButton, { backgroundColor: colors.warning }]}
                      onPress={() => handleRemoveFriend(friend.profiles?.id)}
                      disabled={!friend.profiles?.id}
                    >
                      <Text style={{ color: '#fff', fontWeight: 'bold' }}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </>
            )}
          </View>
        </View>
      </ScrollView>
    );
  } else {
    content = (
      <ScrollView 
        style={styles.addFriendScrollContainer} 
        contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.addFriendContainer}>
          <Text style={[styles.pageText, { color: colors.text, marginBottom: 16 }]}>Add a Friend</Text>
          <View style={styles.searchRow}>
            <TextInput
              style={[styles.searchInput, { backgroundColor: colors.cardBackground, color: colors.text }]}
              placeholder="Search by username"
              placeholderTextColor={colors.textSecondary}
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              autoCorrect={false}
              onSubmitEditing={handleSearch}
              returnKeyType="search"
            />
            <TouchableOpacity
              style={[styles.searchButton, { backgroundColor: colors.primary }]}
              onPress={handleSearch}
              disabled={loading || !search.trim()}
            >
              <Text style={{ color: '#fff', fontWeight: 'bold' }}>Search</Text>
            </TouchableOpacity>
          </View>
          {error ? (
            <Text style={[styles.errorText, { color: colors.warning }]}>{error}</Text>
          ) : (
            <View style={styles.searchResults}>
              {results.map((user) => (
                <View key={`search-${user.id}`} style={[styles.searchResultRow, { backgroundColor: colors.cardBackground }]}>
                  <View style={styles.resultInfo}>
                    <Text style={[styles.resultUsername, { color: colors.text }]}>
                      @{user.username}
                    </Text>
                    {user.full_name && (
                      <Text style={[styles.resultFullName, { color: colors.textSecondary }]}>
                        {user.full_name}
                      </Text>
                    )}
                  </View>
                  <TouchableOpacity
                    style={[
                      styles.addButton,
                      {
                        backgroundColor: sentRequests.has(user.id) ? colors.success : colors.primary,
                        opacity: loading ? 0.5 : 1,
                      },
                    ]}
                    onPress={() => handleAddFriend(user.id)}
                    disabled={loading || sentRequests.has(user.id)}
                  >
                    <Text style={{ color: '#fff', fontWeight: 'bold' }}>
                      {sentRequests.has(user.id) ? 'Requested' : 'Add'}
                    </Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}> 
      <View style={styles.menuContainer}>
        {MENU.map((item) => (
          <TouchableOpacity
            key={item.key}
            style={[
              styles.menuButton,
              selected === item.key && { backgroundColor: colors.primary }
            ]}
            onPress={() => setSelected(item.key)}
            activeOpacity={0.8}
          >
            <Text style={[
              styles.menuText,
              { color: selected === item.key ? '#fff' : colors.text }
            ]}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={styles.contentContainer}>{content}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
    marginLeft: 8,
  },
  actionButton: {
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    flex: 1,
    paddingTop: 32,
  },
  menuContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  menuButton: {
    flex: 1,
    marginHorizontal: 4,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  menuText: {
    fontSize: 16,
    fontWeight: '600',
  },
  contentContainer: {
    flex: 1,
  },
  pageText: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  friendsListContainer: {
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 32,
    paddingBottom: 32,
    width: '100%',
  },
  friendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    padding: 14,
    marginBottom: 10,
    width: '100%',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  friendInfo: {
    flex: 1,
  },
  friendUsername: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  friendFullName: {
    fontSize: 14,
    marginTop: 2,
  },
  removeButton: {
    marginLeft: 12,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addFriendContainer: {
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 32,
    paddingBottom: 32,
    width: '100%',
  },
  searchRow: {
    flexDirection: 'row',
    width: '100%',
    marginBottom: 8,
  },
  searchInput: {
    flex: 1,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontSize: 16,
    marginRight: 8,
  },
  searchButton: {
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    padding: 14,
    marginBottom: 10,
    width: '100%',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  resultInfo: {
    flex: 1,
  },
  resultUsername: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  resultFullName: {
    fontSize: 14,
    marginTop: 2,
  },
  addButton: {
    marginLeft: 12,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  requestStatus: {
    fontSize: 12,
    marginTop: 2,
    fontStyle: 'italic',
  },
  errorText: {
    marginTop: 12,
    textAlign: 'center',
  },
  searchResults: {
    marginTop: 16,
    width: '100%',
  },
  searchResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    padding: 14,
    marginBottom: 10,
    width: '100%',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  activityContainer: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 12,
  },
  activityCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  activityHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  emoji: {
    fontSize: 32,
    marginRight: 12,
  },
  activityInfo: {
    flex: 1,
  },
  username: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  badgeText: {
    fontSize: 14,
    marginBottom: 2,
  },
  description: {
    fontSize: 13,
    fontStyle: 'italic',
    marginTop: 4,
  },
  date: {
    fontSize: 12,
  },
  emptyState: {
    margin: 16,
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyStateText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  dayCard: {
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'hidden',
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  dayHeader: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  likeButton: {
    position: 'absolute',
    bottom: 8,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  likeIcon: {
    marginRight: 4,
  },
  likeCount: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
  activityScrollContainer: {
    flex: 1,
  },
  friendsScrollContainer: {
    flex: 1,
  },
  addFriendScrollContainer: {
    flex: 1,
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#7c3aed',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    marginBottom: 16,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  refreshButtonText: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  usernameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  selfBadge: {
    marginLeft: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    backgroundColor: '#10b981',
  },
  selfBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: 'white',
  },
});
