import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useAuthStore } from '@/stores/authStore';
import { supabase } from '@/services/supabase';
import { LogOut, Camera, User, Shield, Clock, CircleCheck as CheckCircle, CircleX } from 'lucide-react-native';

export default function ProfileScreen() {
  const profile = useAuthStore((state) => state.profile);
  const fetchProfile = useAuthStore((state) => state.fetchProfile);
  const signOut = useAuthStore((state) => state.signOut);
  const [isAdmin, setIsAdmin] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [signedOut, setSignedOut] = useState(false);

  useEffect(() => {
    checkAdminStatus();
  }, []);

  const checkAdminStatus = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.email === 'itrapidcn@gmail.com' || profile?.role === 'admin') {
        setIsAdmin(true);
      }
    } catch {}
  };

  const handlePickAvatar = async () => {
    if (Platform.OS !== 'web') {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
      base64: true,
    });

    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    if (!asset.base64) return;

    setAvatarUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const ext = asset.uri.split('.').pop()?.toLowerCase() || 'jpg';
      const fileName = `${user.id}/avatar.${ext}`;
      const contentType = ext === 'png' ? 'image/png' : 'image/jpeg';
      const byteArray = Uint8Array.from(atob(asset.base64), (c) => c.charCodeAt(0));

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, byteArray, { contentType, upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(fileName);

      const urlWithBust = `${publicUrl}?t=${Date.now()}`;
      await supabase.from('profiles').update({ avatar_url: urlWithBust }).eq('id', user.id);
      await fetchProfile();
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      setSignedOut(true);
    } catch {}
  };

  if (signedOut) {
    return <Redirect href="/(auth)/signin" />;
  }

  const statusConfig = {
    approved: { label: 'Aprobat', bg: '#dcfce7', color: '#166534', icon: CheckCircle },
    pending: { label: 'În așteptare', bg: '#fef3c7', color: '#92400e', icon: Clock },
    rejected: { label: 'Respins', bg: '#fee2e2', color: '#991b1b', icon: CircleX },
    unverified: { label: 'Neverificat', bg: '#fee2e2', color: '#991b1b', icon: CircleX },
  };

  const vs = (profile?.verification_status || 'unverified') as keyof typeof statusConfig;
  const sc = statusConfig[vs] || statusConfig.unverified;

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profilul meu</Text>
        {isAdmin && (
          <View style={styles.adminBadge}>
            <Shield size={12} color="#0284c7" />
            <Text style={styles.adminBadgeText}>Administrator</Text>
          </View>
        )}
      </View>

      {profile && (
        <>
          <View style={styles.avatarCard}>
            <TouchableOpacity
              onPress={handlePickAvatar}
              disabled={avatarUploading}
              style={styles.avatarWrapper}
            >
              {profile.avatar_url ? (
                <Image source={{ uri: profile.avatar_url }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <User size={44} color="#9ca3af" />
                </View>
              )}
              <View style={styles.avatarOverlay}>
                {avatarUploading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Camera size={15} color="#fff" />
                )}
              </View>
            </TouchableOpacity>
            <Text style={styles.avatarHint}>Apasă pentru a schimba fotografia</Text>
          </View>

          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Nume</Text>
              <Text style={styles.infoValue}>{profile.full_name}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Email</Text>
              <Text style={styles.infoValue}>{profile.email}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Specializare</Text>
              <Text style={[styles.infoValue, styles.specValue]}>{profile.specialization}</Text>
            </View>
          </View>

          <View style={styles.statusCard}>
            <Text style={styles.statusCardTitle}>Status verificare cont</Text>
            <View style={[styles.statusBadge, { backgroundColor: sc.bg }]}>
              <sc.icon size={16} color={sc.color} />
              <Text style={[styles.statusBadgeText, { color: sc.color }]}>{sc.label}</Text>
            </View>
            {vs === 'pending' && (
              <Text style={styles.statusHint}>
                Documentele tale sunt în curs de revizuire. Vei fi notificat după aprobare.
              </Text>
            )}
            {(vs === 'rejected' || vs === 'unverified') && (
              <Text style={styles.statusHint}>
                Accesează verificarea pentru a încărca documentele medicale.
              </Text>
            )}
          </View>
        </>
      )}

      <TouchableOpacity onPress={handleSignOut} style={styles.signOutButton}>
        <LogOut size={18} color="#fff" />
        <Text style={styles.signOutText}>Deconectare</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingVertical: 24,
    backgroundColor: '#f8fafc',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    gap: 10,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0f172a',
  },
  adminBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  adminBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#0284c7',
  },
  avatarCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 12,
  },
  avatarWrapper: {
    position: 'relative',
    width: 96,
    height: 96,
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 3,
    borderColor: '#e2e8f0',
  },
  avatarPlaceholder: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#f1f5f9',
    borderWidth: 3,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarOverlay: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#0284c7',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  avatarHint: {
    fontSize: 12,
    color: '#94a3b8',
  },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
  },
  infoLabel: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 14,
    color: '#0f172a',
    fontWeight: '600',
    maxWidth: '60%',
    textAlign: 'right',
  },
  specValue: {
    color: '#0284c7',
  },
  statusCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 12,
  },
  statusCardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#374151',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  statusBadgeText: {
    fontSize: 13,
    fontWeight: '700',
  },
  statusHint: {
    fontSize: 12,
    color: '#64748b',
    lineHeight: 18,
  },
  signOutButton: {
    flexDirection: 'row',
    backgroundColor: '#ef4444',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  signOutText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
});
