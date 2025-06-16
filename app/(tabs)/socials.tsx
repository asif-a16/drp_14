import { useTheme } from '@/contexts/ThemeContext';
import { supabase } from '@/lib/supabase';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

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
}

const MENU = [
  { key: 'activity', label: 'Activity' },
  { key: 'friends', label: 'Friends' },
  { key: 'add', label: 'Add Friend' },
];

export default function SocialsScreen() {
  const { colors } = useTheme();
  const [selected, setSelected] = useState('activity');
  // Add Friend state
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [requestSent, setRequestSent] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [pendingRequests, setPendingRequests] = useState<FriendRequest[]>([]);
  const [acceptedFriends, setAcceptedFriends] = useState<FriendRequest[]>([]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUserId(session?.user?.id || null);
    });
  }, []);

  const fetchFriendsData = async () => {
    if (!userId) return;
    
    try {
      // Fetch pending requests (where user is the receiver)
      const { data: pending, error: pendingError } = await supabase
        .from('friends')
        .select('*')
        .eq('friend_id', userId)
        .eq('is_accepted', false)
        .order('created_at', { ascending: false });

      if (pendingError) throw pendingError;

      // Get profiles for pending requests
      const pendingProfiles = pending ? await Promise.all(
        pending.map(async (request) => {
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', request.user_id)
            .single();
          
          return {
            ...request,
            profiles: profile
          };
        })
      ) : [];

      setPendingRequests(pendingProfiles);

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
  }, [userId, requestSent]);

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

  // Add Friend search handler
  async function handleSearch() {
    setLoading(true);
    setError('');
    setResults([]);
    setRequestSent(null);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, full_name, avatar_url')
        .ilike('username', `%${search.trim()}%`);
      if (error) throw error;
      // Exclude current user from results
      const filtered = (data || []).filter((user) => user.id !== userId);
      setResults(filtered);
      if (filtered.length === 0) setError('No users found.');
    } catch (e: any) {
      setError(e.message || 'Error searching.');
    } finally {
      setLoading(false);
    }
  }  // Send friend request
  async function handleAddFriend(friendId: string) {
    if (!userId) return;
    try {
      // First check if a request already exists
      const { data: existing } = await supabase
        .from('friends')
        .select('id')
        .or(`and(user_id.eq.${userId},friend_id.eq.${friendId}),and(user_id.eq.${friendId},friend_id.eq.${userId})`);

      if (existing && existing.length > 0) {
        setError('Friend request already exists or you are already friends');
        return;
      }

      const { error } = await supabase
        .from('friends')
        .insert({
          user_id: userId,
          friend_id: friendId,
          is_accepted: false
        });
      
      if (error) throw error;
      setRequestSent(friendId);
      fetchFriendsData(); // Refresh friends list
    } catch (e: any) {
      console.error('Error sending friend request:', e.message);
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

  let content;
  if (selected === 'activity') {
    content = <Text style={[styles.pageText, { color: colors.text }]}>Activity feed coming soon!</Text>;
  } else if (selected === 'friends') {    content = (
      <View style={styles.friendsListContainer}>
        <Text style={[styles.pageText, { color: colors.text, marginBottom: 16 }]}>Friends</Text>
        
        {/* Pending Requests Section */}
        {pendingRequests.length > 0 && (
          <View style={{ width: '100%', marginBottom: 24 }}>
            <Text style={[styles.sectionTitle, { color: colors.warning }]}>Pending Requests</Text>
            {pendingRequests.map((request) => (
              <View key={request.user_id} style={[styles.friendRow, { backgroundColor: colors.cardBackground }]}>
                <View style={styles.friendInfo}>                  <Text style={[styles.friendUsername, { color: colors.text }]}>
                    @{request.profiles?.username || 'Unknown User'}
                  </Text>
                  {request.profiles?.full_name && (
                    <Text style={[styles.friendFullName, { color: colors.textSecondary }]}>
                      {request.profiles.full_name}
                    </Text>
                  )}
                </View>
                <View style={{ flexDirection: 'row' }}>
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
              No friends yet.
            </Text>
          ) : (
            acceptedFriends.map((friend) => (              <View key={friend.profiles?.id || friend.id} style={[styles.friendRow, { backgroundColor: colors.cardBackground }]}>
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
            ))
          )}
        </View>
      </View>
    );
  } else {
    content = (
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
        {error ? <Text style={{ color: colors.warning, marginTop: 12 }}>{error}</Text> : null}
        <View style={{ marginTop: 16, width: '100%' }}>
          {results.map((user) => (
            <View key={user.id} style={[styles.resultRow, { backgroundColor: colors.cardBackground }]}> 
              <View style={styles.resultInfo}>
                <Text style={[styles.resultUsername, { color: colors.text }]}>@{user.username}</Text>
                {user.full_name ? (
                  <Text style={[styles.resultFullName, { color: colors.textSecondary }]}>{user.full_name}</Text>
                ) : null}
              </View>
              <TouchableOpacity
                style={[styles.addButton, { backgroundColor: colors.primary }]}
                onPress={() => handleAddFriend(user.id)}
                disabled={requestSent === user.id}
              >
                <Text style={{ color: '#fff', fontWeight: 'bold' }}>
                  {requestSent === user.id ? 'Requested' : 'Add'}
                </Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </View>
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageText: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  friendsListContainer: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 32,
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
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 32,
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
});
