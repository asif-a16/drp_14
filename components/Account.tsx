import { useTheme } from "@/contexts/ThemeContext"
import { supabase } from "@/lib/supabase"
import { Session } from "@supabase/supabase-js"
import { decode } from 'base64-arraybuffer'
import * as ImagePicker from 'expo-image-picker'
import { useEffect, useState } from "react"
import { Alert, Image, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native"
import CustomPopup from "./CustomPopup"

export default function Account({ session }: { session: Session }) {
  const { colors } = useTheme();
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [username, setUsername] = useState('')
  const [fullName, setFullName] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')

  // Popup states
  const [popup, setPopup] = useState({
    visible: false,
    type: 'info' as 'success' | 'error' | 'warning' | 'info',
    title: '',
    message: '',
    onConfirm: undefined as (() => void) | undefined,
    showCancel: false,
    confirmText: 'OK',
  });

  useEffect(() => {
    if (session) {
      getProfile()
    }
  }, [session])

  async function getProfile() {
    try {
      setLoading(true)
      if (!session?.user) throw new Error('No user on the session!')

      // First try to get the username from user metadata
      const metadata = session.user.user_metadata || {}
      if (metadata.username) {
        setUsername(metadata.username)
      }

      const { data, error, status } = await supabase
        .from('profiles')
        .select(`username, full_name, avatar_url`)
        .eq('id', session?.user.id)
        .single()
      if (error && status !== 406) {
        throw error
      }

      if (data) {
        setUsername(data.username)
        setFullName(data.full_name)
        setAvatarUrl(data.avatar_url)
      }
    } catch (error) {
      if (error instanceof Error) {
        setPopup({
          visible: true,
          type: 'error',
          title: 'Error',
          message: error.message,
          onConfirm: undefined,
          showCancel: false,
          confirmText: 'OK',
        });
      }
    } finally {
      setLoading(false)
    }
  }

  async function deleteOldAvatar(oldAvatarUrl: string) {
    try {
      // Extract the file path from the URL
      const filePathMatch = oldAvatarUrl.match(/avatars\/([^?]+)/);
      if (filePathMatch && filePathMatch[1]) {
        const oldFilePath = filePathMatch[1];
        // Delete the old file
        const { error } = await supabase.storage
          .from('avatars')
          .remove([oldFilePath]);
        
        if (error) {
          console.error('Error deleting old avatar:', error);
        } else {
          console.log('Old avatar deleted successfully');
        }
      }
    } catch (error) {
      console.error('Error in deleteOldAvatar:', error);
    }
  }

  async function uploadAvatar() {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
      
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Please grant permission to access your photos')
        return
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
        base64: true,
        exif: false,
      })

      if (!result.canceled && result.assets[0]) {
        const base64Size = result.assets[0].base64?.length || 0
        const fileSizeInMB = (base64Size * 0.75) / (1024 * 1024)

        if (fileSizeInMB > 5) {
          Alert.alert(
            'File too large',
            'Please choose an image under 5MB in size.'
          )
          return
        }
        
        setUploading(true)
        try {
          const base64FileData = result.assets[0].base64
          if (!base64FileData) {
            throw new Error('No image data available')
          }          const userId = session?.user.id
          if (!userId) {
            throw new Error('User ID not available')
          }

          const filePath = `${userId}.jpg` // Use user ID as filename
          
          const { error: uploadError } = await supabase.storage
            .from('avatars')
            .upload(filePath, decode(base64FileData), {
              contentType: 'image/jpeg',
              upsert: true // Use upsert to overwrite existing file
            })

          if (uploadError) throw uploadError
          
          console.log('Image uploaded successfully, getting public URL...')
          const { data: urlData } = supabase.storage
            .from('avatars')
            .getPublicUrl(filePath)
            
          if (!urlData?.publicUrl) {
            throw new Error('Failed to get public URL for uploaded image')
          }
            
          console.log('Got public URL:', urlData.publicUrl)
          console.log('Updating profile with new avatar URL...')

          const { error: updateError } = await supabase
            .from('profiles')
            .update({ avatar_url: urlData.publicUrl })
            .eq('id', session?.user.id)

          if (updateError) throw updateError

          console.log('Profile refresh complete')
          // Update local state and trigger real-time update
          setAvatarUrl(addTimestampToUrl(urlData.publicUrl))
          await getProfile() // Force a profile refetch to ensure real-time updates
          Alert.alert('Success', 'Profile picture updated!')
        } catch (error) {
          if (error instanceof Error) {
            console.error('Upload error:', error)
            Alert.alert(
              'Upload Error',
              'There was an error uploading your avatar. Please try again. ' +
              (error.message.includes('storage') ? 'Storage error: ' + error.message : '')
            )
          }
        }
      }
    } catch (error) {
      if (error instanceof Error) {
        console.error('Avatar selection error:', error)
        Alert.alert('Error', error.message)
      }
    } finally {
      setUploading(false)
    }
  }
  async function updateProfile({
    username,
    full_name,
    avatar_url,
  }: {
    username: string
    full_name: string
    avatar_url: string
  }) {
    try {
      setLoading(true)
      if (!session?.user) throw new Error('No user on the session!')

      const trimmedUsername = username.trim()
      if (!trimmedUsername) {
        Alert.alert('Error', 'Username is required')
        return
      }

      // First check username availability
      if (trimmedUsername !== session.user.user_metadata.username) {
        const { data: existingUser, error: usernameError } = await supabase
          .from('profiles')
          .select('username')
          .eq('username', trimmedUsername)
          .neq('id', session.user.id)
          .maybeSingle()

        if (usernameError) throw usernameError
        if (existingUser) {
          Alert.alert('Error', 'Username already taken')
          return
        }
      }

      // Update profile in the profiles table
      const updates = {
        id: session.user.id,
        username: trimmedUsername,
        full_name: full_name.trim(),
        avatar_url,
        updated_at: new Date().toISOString(),
      }

      const { error: profileError } = await supabase
        .from('profiles')
        .upsert(updates)

      if (profileError) throw profileError

      // Update user metadata
      const { error: metadataError } = await supabase.auth.updateUser({
        data: { username: trimmedUsername }
      })

      if (metadataError) throw metadataError

      setPopup({
        visible: true,
        type: 'success',
        title: 'Success',
        message: 'Profile updated successfully!',
        onConfirm: undefined,
        showCancel: false,
        confirmText: 'OK',
      });
    } catch (error) {
      if (error instanceof Error) {
        setPopup({
          visible: true,
          type: 'error',
          title: 'Error',
          message: error.message,
          onConfirm: undefined,
          showCancel: false,
          confirmText: 'OK',
        });
      }
    } finally {
      setLoading(false)
    }
  }

  const handleSignOut = () => {
    setPopup({
      visible: true,
      type: 'warning',
      title: 'Sign Out',
      message: 'Are you sure you want to sign out?',
      onConfirm: async () => {
        try {
          const { error } = await supabase.auth.signOut();
          if (error) throw error;
        } catch (error) {
          if (error instanceof Error) {
            setPopup({
              visible: true,
              type: 'error',
              title: 'Error',
              message: error.message,
              onConfirm: undefined,
              showCancel: false,
              confirmText: 'OK',
            });
          }
        }
      },
      showCancel: true,
      confirmText: 'Sign Out',
    });
  };

  const closePopup = () => {
    setPopup(prev => ({ ...prev, visible: false }));
  };

  const addTimestampToUrl = (url: string) => {
    const timestamp = new Date().getTime();
    return `${url}?t=${timestamp}`;
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}> 
      <View style={[styles.header, { backgroundColor: colors.cardBackground, borderBottomColor: colors.textSecondary + '20' }]}> 
        <TouchableOpacity 
          style={styles.avatarContainer} 
          onPress={uploadAvatar}
          disabled={uploading}
        >
          {avatarUrl ? (
            <>
              <Image 
                source={{ uri: addTimestampToUrl(avatarUrl) }}
                style={[styles.avatar, { opacity: uploading ? 0.5 : 1 }]}
                onLoadStart={() => console.log('Avatar image loading started')}
                onProgress={(e) => console.log('Loading progress:', e.nativeEvent)}
                onLoad={() => console.log('Avatar image loaded successfully')}
                onError={(error) => {
                  console.error('Avatar image failed to load:', error.nativeEvent);
                  console.log('Attempted URL:', avatarUrl);
                }}
              />
              {uploading && (
                <View style={[styles.avatar, styles.uploadingOverlay]}>
                  <Text style={[styles.uploadingText, { color: colors.text }]}>Uploading...</Text>
                </View>
              )}
            </>
          ) : (
            <View style={[styles.avatarPlaceholder, { backgroundColor: colors.cardBackground }]}>
              <Text style={[styles.avatarPlaceholderText, { color: colors.textSecondary }]}>
                {(() => {
                  const firstChar = fullName?.charAt(0) || username?.charAt(0) || '?';
                  return firstChar.toUpperCase();
                })()}
              </Text>
            </View>
          )}
          <View style={[styles.editAvatarBadge, { backgroundColor: colors.primary }]}>
            <Text style={[styles.editAvatarText, { color: '#FFFFFF' }]}>
              {uploading ? 'Uploading...' : 'Edit'}
            </Text>
          </View>
        </TouchableOpacity>
        
        <View style={styles.profileInfo}>
          <Text style={[styles.usernameTitle, { color: colors.text }]}>@{username}</Text>
          {fullName && <Text style={[styles.fullName, { color: colors.textSecondary }]}>{fullName}</Text>}
        </View>
      </View>

      <View style={[styles.form, { backgroundColor: colors.cardBackground }]}>
        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.text }]}>Username</Text>
          <TextInput
            style={[styles.input, { 
              backgroundColor: colors.background,
              borderColor: colors.textSecondary + '20',
              color: colors.text
            }]}
            value={username}
            onChangeText={setUsername}
            placeholder="Choose a username"
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="none"
          />
        </View>

        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.text }]}>Full Name</Text>
          <TextInput
            style={[styles.input, { 
              backgroundColor: colors.background,
              borderColor: colors.textSecondary + '20',
              color: colors.text
            }]}
            value={fullName}
            onChangeText={setFullName}
            placeholder="Enter your full name"
            placeholderTextColor={colors.textSecondary}
          />
        </View>
      </View>

      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[
            styles.button,
            styles.updateButton,
            { backgroundColor: colors.primary }
          ]}
          onPress={() => updateProfile({ username, full_name: fullName, avatar_url: avatarUrl })}
          disabled={loading}
        >
          <Text style={[styles.buttonText, { color: '#FFFFFF' }]}>
            {loading ? 'Loading ...' : 'Update Profile'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.button, styles.signOutButton]}
          onPress={handleSignOut}
        >
          <Text style={styles.signOutButtonText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      <CustomPopup
        visible={popup.visible}
        type={popup.type}
        title={popup.title}
        message={popup.message}
        onClose={closePopup}
        onConfirm={popup.onConfirm}
        showCancel={popup.showCancel}
        confirmText={popup.confirmText}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8f6ff",
  },
  header: {
    paddingVertical: 32,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    backgroundColor: 'white',
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#e5e7eb',
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#7c3aed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarPlaceholderText: {
    fontSize: 36,
    color: 'white',
    fontWeight: 'bold',
  },
  editAvatarBadge: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    backgroundColor: '#7c3aed',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  editAvatarText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  profileInfo: {
    alignItems: 'center',
  },
  usernameTitle: {
    fontSize: 24,
    color: '#374151',
    fontWeight: '600',
  },
  fullName: {
    fontSize: 16,
    color: '#6b7280',
    marginTop: 4,
  },
  form: {
    padding: 20,
    backgroundColor: 'white',
    marginTop: 12,
    borderRadius: 12,
    marginHorizontal: 16,
  },
  section: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: '#374151',
    backgroundColor: '#f9fafb',
  },
  buttonContainer: {
    padding: 16,
    gap: 12,
    marginTop: 'auto',
  },
  button: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },  updateButton: {
    backgroundColor: '#7c3aed',
    boxShadow: '0 4px 8px rgba(124, 58, 237, 0.2)',
  },
  signOutButton: {
    backgroundColor: '#fee2e2',
  },
  signOutButtonText: {
    color: '#dc2626',
    fontSize: 16,
    fontWeight: '600',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },  signOutText: {
    color: '#dc2626',
  },
  uploadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 50,
  },
  uploadingText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
})