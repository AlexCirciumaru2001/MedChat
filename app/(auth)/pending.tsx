import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Image,
  Linking,
  Platform,
} from 'react-native';
import { useEffect, useState } from 'react';
import { Redirect, router } from 'expo-router';
import { useAuthStore } from '@/stores/authStore';
import { supabase } from '@/services/supabase';
import {
  Clock,
  LogOut,
  RefreshCw,
  CircleCheck as CheckCircle,
  Circle as XCircle,
  Upload,
  FileText,
  Camera,
  ExternalLink,
} from 'lucide-react-native';

interface VerificationDoc {
  id: string;
  document_type: string;
  document_url: string;
  status: string;
  created_at: string;
}

export default function PendingScreen() {
  const profile = useAuthStore((state) => state.profile);
  const fetchProfile = useAuthStore((state) => state.fetchProfile);
  const signOut = useAuthStore((state) => state.signOut);
  const [refreshing, setRefreshing] = useState(false);
  const [signedOut, setSignedOut] = useState(false);
  const [docs, setDocs] = useState<VerificationDoc[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(false);

  const status = profile?.verification_status;

  const fetchDocs = async () => {
    setLoadingDocs(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from('verification_documents')
        .select('id, document_type, document_url, status, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (data) {
        const seen = new Set<string>();
        const latest: VerificationDoc[] = [];
        for (const doc of data) {
          if (!seen.has(doc.document_type)) {
            seen.add(doc.document_type);
            latest.push(doc);
          }
        }
        setDocs(latest);
      }
    } finally {
      setLoadingDocs(false);
    }
  };

  useEffect(() => {
    if (status && status !== 'unverified') {
      fetchDocs();
    }
  }, [status]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchProfile();
    await fetchDocs();
    setRefreshing(false);
  };

  const handleSignOut = async () => {
    await signOut();
    setSignedOut(true);
  };

  const openDoc = (url: string) => {
    if (Platform.OS === 'web') {
      window.open(url, '_blank');
    } else {
      Linking.openURL(url);
    }
  };

  if (signedOut) {
    return <Redirect href="/(auth)/signin" />;
  }

  if (status === 'approved') {
    return <Redirect href="/(tabs)/feed" />;
  }

  const isRejected = status === 'rejected';
  const isUnverified = status === 'unverified';

  const diplomaDoc = docs.find((d) => d.document_type === 'diploma');
  const selfieDoc = docs.find((d) => d.document_type === 'selfie');
  const hasDocs = diplomaDoc || selfieDoc;

  const isImageUrl = (url: string) => {
    const lower = url.toLowerCase();
    return lower.includes('.jpg') || lower.includes('.jpeg') || lower.includes('.png') || lower.includes('.webp');
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <View style={[styles.iconCircle, isRejected ? styles.iconRed : isUnverified ? styles.iconBlue : styles.iconYellow]}>
          {isRejected ? (
            <XCircle size={40} color="#dc2626" />
          ) : isUnverified ? (
            <Upload size={40} color="#0284c7" />
          ) : (
            <Clock size={40} color="#d97706" />
          )}
        </View>

        <Text style={styles.title}>
          {isRejected
            ? 'Verificare respinsă'
            : isUnverified
            ? 'Verificare necesară'
            : 'Cont în așteptare'}
        </Text>

        <Text style={styles.subtitle}>
          {isRejected
            ? 'Documentele tale nu au fost acceptate. Te rugăm să încarci documente valide.'
            : isUnverified
            ? 'Trebuie să încarci documentele medicale pentru a putea accesa platforma.'
            : 'Documentele tale sunt în curs de verificare. Vei primi acces după aprobarea de către administrator.'}
        </Text>

        {!isRejected && !isUnverified && (
          <View style={styles.statusRow}>
            <View style={styles.dot} />
            <Text style={styles.statusText}>Aștepți aprobarea adminului</Text>
          </View>
        )}

        <View style={styles.actions}>
          {(isRejected || isUnverified) && (
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => router.push('/(auth)/verify')}
            >
              <Upload size={18} color="#fff" />
              <Text style={styles.primaryButtonText}>
                {isRejected ? 'Reîncarcă documente' : 'Încarcă documente'}
              </Text>
            </TouchableOpacity>
          )}

          {!isRejected && !isUnverified && (
            <>
              <TouchableOpacity
                style={styles.refreshButton}
                onPress={handleRefresh}
                disabled={refreshing}
              >
                {refreshing ? (
                  <ActivityIndicator size="small" color="#0284c7" />
                ) : (
                  <RefreshCw size={18} color="#0284c7" />
                )}
                <Text style={styles.refreshButtonText}>
                  {refreshing ? 'Se verifică...' : 'Verifică statusul'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.resubmitButton}
                onPress={() => router.push('/(auth)/verify')}
              >
                <Upload size={16} color="#64748b" />
                <Text style={styles.resubmitText}>
                  Considerați că documentele nu au fost introduse corect? Vă rugăm să le reîncărcați apăsând acest buton.
                </Text>
              </TouchableOpacity>
            </>
          )}

          <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
            <LogOut size={16} color="#64748b" />
            <Text style={styles.signOutText}>Deconectare</Text>
          </TouchableOpacity>
        </View>
      </View>

      {!isUnverified && (
        <View style={styles.docsCard}>
          <Text style={styles.docsTitle}>Documentele tale trimise</Text>
          <Text style={styles.docsSubtitle}>
            Verificați mai jos dacă documentele au fost încărcate corect.
          </Text>

          {loadingDocs ? (
            <ActivityIndicator size="small" color="#0284c7" style={{ marginTop: 16 }} />
          ) : hasDocs ? (
            <View style={styles.docsList}>
              {diplomaDoc && (
                <View style={styles.docItem}>
                  <View style={styles.docHeader}>
                    <View style={styles.docIconWrap}>
                      <FileText size={18} color="#0284c7" />
                    </View>
                    <View style={styles.docInfo}>
                      <Text style={styles.docLabel}>Diplomă medicală</Text>
                      <Text style={styles.docDate}>
                        Trimis la {new Date(diplomaDoc.created_at).toLocaleDateString('ro-RO')}
                      </Text>
                    </View>
                    <View style={[styles.docBadge, diplomaDoc.status === 'rejected' ? styles.badgeRed : styles.badgeYellow]}>
                      <Text style={[styles.docBadgeText, diplomaDoc.status === 'rejected' ? styles.badgeTextRed : styles.badgeTextYellow]}>
                        {diplomaDoc.status === 'pending' ? 'în verificare' : diplomaDoc.status === 'approved' ? 'aprobat' : 'respins'}
                      </Text>
                    </View>
                  </View>

                  {isImageUrl(diplomaDoc.document_url) ? (
                    <TouchableOpacity onPress={() => openDoc(diplomaDoc.document_url)}>
                      <Image
                        source={{ uri: diplomaDoc.document_url }}
                        style={styles.docPreviewImage}
                        resizeMode="cover"
                      />
                      <View style={styles.docPreviewOverlay}>
                        <ExternalLink size={14} color="#fff" />
                        <Text style={styles.docPreviewOverlayText}>Deschide în browser</Text>
                      </View>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity style={styles.docPdfRow} onPress={() => openDoc(diplomaDoc.document_url)}>
                      <FileText size={20} color="#0284c7" />
                      <Text style={styles.docPdfText}>Deschide documentul PDF</Text>
                      <ExternalLink size={14} color="#0284c7" />
                    </TouchableOpacity>
                  )}
                </View>
              )}

              {selfieDoc && (
                <View style={styles.docItem}>
                  <View style={styles.docHeader}>
                    <View style={styles.docIconWrap}>
                      <Camera size={18} color="#0284c7" />
                    </View>
                    <View style={styles.docInfo}>
                      <Text style={styles.docLabel}>Selfie cu legitimație</Text>
                      <Text style={styles.docDate}>
                        Trimis la {new Date(selfieDoc.created_at).toLocaleDateString('ro-RO')}
                      </Text>
                    </View>
                    <View style={[styles.docBadge, selfieDoc.status === 'rejected' ? styles.badgeRed : styles.badgeYellow]}>
                      <Text style={[styles.docBadgeText, selfieDoc.status === 'rejected' ? styles.badgeTextRed : styles.badgeTextYellow]}>
                        {selfieDoc.status === 'pending' ? 'în verificare' : selfieDoc.status === 'approved' ? 'aprobat' : 'respins'}
                      </Text>
                    </View>
                  </View>

                  <TouchableOpacity onPress={() => openDoc(selfieDoc.document_url)}>
                    <Image
                      source={{ uri: selfieDoc.document_url }}
                      style={styles.docPreviewImage}
                      resizeMode="cover"
                    />
                    <View style={styles.docPreviewOverlay}>
                      <ExternalLink size={14} color="#fff" />
                      <Text style={styles.docPreviewOverlayText}>Deschide în browser</Text>
                    </View>
                  </TouchableOpacity>
                </View>
              )}

              {!diplomaDoc && (
                <View style={styles.docMissing}>
                  <FileText size={16} color="#94a3b8" />
                  <Text style={styles.docMissingText}>Diploma medicală nu a fost trimisă</Text>
                </View>
              )}

              {!selfieDoc && (
                <View style={styles.docMissing}>
                  <Camera size={16} color="#94a3b8" />
                  <Text style={styles.docMissingText}>Selfie-ul nu a fost trimis</Text>
                </View>
              )}
            </View>
          ) : (
            <View style={styles.noDocsBox}>
              <Text style={styles.noDocsText}>Nu au fost găsite documente trimise.</Text>
            </View>
          )}
        </View>
      )}

      <View style={styles.infoBox}>
        <Text style={styles.infoTitle}>Cum functioneaza verificarea?</Text>
        <View style={styles.step}>
          <View style={styles.stepNum}><Text style={styles.stepNumText}>1</Text></View>
          <Text style={styles.stepText}>Incarci diploma medicala si un selfie</Text>
        </View>
        <View style={styles.step}>
          <View style={styles.stepNum}><Text style={styles.stepNumText}>2</Text></View>
          <Text style={styles.stepText}>Adminul revizuieste documentele tale</Text>
        </View>
        <View style={styles.step}>
          <View style={styles.stepNum}><Text style={styles.stepNumText}>3</Text></View>
          <Text style={styles.stepText}>Primesti acces complet la platforma</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#f8fafc',
    paddingHorizontal: 24,
    paddingVertical: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    width: '100%',
    maxWidth: 400,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 24,
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  iconYellow: {
    backgroundColor: '#fef3c7',
  },
  iconRed: {
    backgroundColor: '#fef2f2',
  },
  iconBlue: {
    backgroundColor: '#eff6ff',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0f172a',
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fef3c7',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 28,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#d97706',
  },
  statusText: {
    fontSize: 13,
    color: '#92400e',
    fontWeight: '600',
  },
  actions: {
    width: '100%',
    gap: 12,
  },
  primaryButton: {
    backgroundColor: '#0284c7',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 10,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  refreshButton: {
    backgroundColor: '#eff6ff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  refreshButtonText: {
    color: '#0284c7',
    fontSize: 15,
    fontWeight: '600',
  },
  resubmitButton: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
  },
  resubmitText: {
    flex: 1,
    fontSize: 13,
    color: '#475569',
    lineHeight: 20,
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
  },
  signOutText: {
    color: '#64748b',
    fontSize: 14,
  },
  docsCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 24,
  },
  docsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 4,
  },
  docsSubtitle: {
    fontSize: 13,
    color: '#64748b',
    lineHeight: 20,
    marginBottom: 16,
  },
  docsList: {
    gap: 16,
  },
  docItem: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    overflow: 'hidden',
  },
  docHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    backgroundColor: '#f8fafc',
  },
  docIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#eff6ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  docInfo: {
    flex: 1,
  },
  docLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  docDate: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  docBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
  },
  badgeYellow: {
    backgroundColor: '#fef3c7',
  },
  badgeRed: {
    backgroundColor: '#fef2f2',
  },
  docBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  badgeTextYellow: {
    color: '#92400e',
  },
  badgeTextRed: {
    color: '#dc2626',
  },
  docPreviewImage: {
    width: '100%',
    height: 160,
    backgroundColor: '#f1f5f9',
  },
  docPreviewOverlay: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  docPreviewOverlayText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  docPdfRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    backgroundColor: '#f0f9ff',
  },
  docPdfText: {
    flex: 1,
    fontSize: 13,
    color: '#0284c7',
    fontWeight: '600',
  },
  docMissing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    backgroundColor: '#f8fafc',
  },
  docMissingText: {
    fontSize: 13,
    color: '#94a3b8',
  },
  noDocsBox: {
    padding: 16,
    alignItems: 'center',
  },
  noDocsText: {
    fontSize: 13,
    color: '#94a3b8',
  },
  infoBox: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    width: '100%',
    maxWidth: 400,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 14,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 4,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepNum: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#0284c7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  stepText: {
    fontSize: 13,
    color: '#374151',
    flex: 1,
  },
});
