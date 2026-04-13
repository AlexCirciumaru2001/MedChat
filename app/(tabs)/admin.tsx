import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  Modal,
} from 'react-native';
import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { supabase } from '@/services/supabase';
import { useAuthStore } from '@/stores/authStore';
import { Shield, CircleCheck as CheckCircle, Circle as XCircle, User, FileText, RefreshCw, UserPlus, X } from 'lucide-react-native';

interface VerificationRequest {
  userId: string;
  profile: {
    full_name: string;
    email: string;
    specialization: string;
    avatar_url: string | null;
  };
  diploma: { id: string; document_url: string; created_at: string } | null;
  selfie: { id: string; document_url: string; created_at: string } | null;
  submittedAt: string;
}

export default function AdminScreen() {
  const profile = useAuthStore((state) => state.profile);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [requests, setRequests] = useState<VerificationRequest[]>([]);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({ pending: 0, approved: 0, rejected: 0 });
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [showPromoteModal, setShowPromoteModal] = useState(false);
  const [promoteInput, setPromoteInput] = useState('');
  const [promoteLoading, setPromoteLoading] = useState(false);
  const [promoteError, setPromoteError] = useState('');
  const [promoteSuccess, setPromoteSuccess] = useState('');
  const isSuperAdmin = profile?.email === 'itrapidcn@gmail.com';

  useEffect(() => {
    checkAdmin();
  }, []);

  const checkAdmin = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const admin = user?.email === 'itrapidcn@gmail.com' || profile?.role === 'admin';
      setIsAdmin(admin);
      if (admin) fetchData();
    } catch {
      setIsAdmin(false);
    }
  };

  const fetchData = async () => {
    try {
      const { data: pendingDocs } = await supabase
        .from('verification_documents')
        .select('*')
        .eq('status', 'pending')
        .order('created_at', { ascending: true });

      if (pendingDocs && pendingDocs.length > 0) {
        const userIds = [...new Set(pendingDocs.map((d: any) => d.user_id))] as string[];
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('id, full_name, email, specialization, avatar_url')
          .in('id', userIds);

        const profileMap: Record<string, any> = {};
        (profilesData || []).forEach((p: any) => { profileMap[p.id] = p; });

        const grouped: Record<string, VerificationRequest> = {};
        pendingDocs.forEach((doc: any) => {
          if (!grouped[doc.user_id]) {
            grouped[doc.user_id] = {
              userId: doc.user_id,
              profile: profileMap[doc.user_id] || {},
              diploma: null,
              selfie: null,
              submittedAt: doc.created_at,
            };
          }
          const entry = { id: doc.id, document_url: doc.document_url, created_at: doc.created_at };
          if (doc.document_type === 'diploma') {
            grouped[doc.user_id].diploma = entry;
          } else if (doc.document_type === 'selfie') {
            grouped[doc.user_id].selfie = entry;
          }
          if (doc.created_at > grouped[doc.user_id].submittedAt) {
            grouped[doc.user_id].submittedAt = doc.created_at;
          }
        });

        setRequests(Object.values(grouped));
      } else {
        setRequests([]);
      }

      const { data: allProfiles } = await supabase.from('profiles').select('verification_status');
      if (allProfiles) {
        const s = { pending: 0, approved: 0, rejected: 0 };
        allProfiles.forEach((p: any) => {
          if (p.verification_status === 'pending') s.pending++;
          else if (p.verification_status === 'approved') s.approved++;
          else if (p.verification_status === 'rejected') s.rejected++;
        });
        setStats(s);
      }
    } catch {}
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const handleApprove = async (req: VerificationRequest) => {
    setActionLoading(req.userId);
    try {
      const docIds = [req.diploma?.id, req.selfie?.id].filter(Boolean) as string[];
      if (docIds.length > 0) {
        await supabase
          .from('verification_documents')
          .update({ status: 'approved', reviewed_at: new Date().toISOString() })
          .in('id', docIds);
      }
      await supabase
        .from('profiles')
        .update({ verification_status: 'approved' })
        .eq('id', req.userId);
      await fetchData();
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (req: VerificationRequest) => {
    setActionLoading(req.userId + '_reject');
    try {
      const docIds = [req.diploma?.id, req.selfie?.id].filter(Boolean) as string[];
      if (docIds.length > 0) {
        await supabase
          .from('verification_documents')
          .update({ status: 'rejected', reviewed_at: new Date().toISOString() })
          .in('id', docIds);
      }
      await supabase
        .from('profiles')
        .update({ verification_status: 'rejected' })
        .eq('id', req.userId);
      await fetchData();
    } finally {
      setActionLoading(null);
    }
  };

  const toggleExpand = (userId: string) => {
    setExpanded(prev => ({ ...prev, [userId]: !prev[userId] }));
  };

  const handlePromoteAdmin = async () => {
    const input = promoteInput.trim();
    if (!input) return;
    setPromoteLoading(true);
    setPromoteError('');
    setPromoteSuccess('');
    try {
      let query = supabase.from('profiles').select('id, full_name, email, role');
      if (input.includes('@')) {
        query = query.eq('email', input.toLowerCase());
      } else {
        query = query.eq('user_code', input.toUpperCase());
      }
      const { data, error } = await query.maybeSingle();
      if (error) throw error;
      if (!data) {
        setPromoteError('Utilizatorul nu a fost găsit. Verifică email-ul sau codul.');
        return;
      }
      if (data.role === 'admin') {
        setPromoteError(`${data.full_name || data.email} este deja admin.`);
        return;
      }
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ role: 'admin' })
        .eq('id', data.id);
      if (updateError) throw updateError;
      setPromoteSuccess(`${data.full_name || data.email} a fost promovat/ă ca admin.`);
      setPromoteInput('');
    } catch (err: any) {
      setPromoteError(err.message || 'Eroare la promovare.');
    } finally {
      setPromoteLoading(false);
    }
  };

  if (isAdmin === null) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#0284c7" />
      </View>
    );
  }

  if (!isAdmin) {
    return <Redirect href="/(tabs)/feed" />;
  }

  const renderRequest = ({ item }: { item: VerificationRequest }) => {
    const isProcessing = actionLoading === item.userId || actionLoading === item.userId + '_reject';
    const isExpanded = expanded[item.userId];
    const docCount = [item.diploma, item.selfie].filter(Boolean).length;

    return (
      <View style={styles.card}>
        <TouchableOpacity style={styles.cardHeader} onPress={() => toggleExpand(item.userId)} activeOpacity={0.8}>
          {item.profile?.avatar_url ? (
            <Image source={{ uri: item.profile.avatar_url }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <User size={18} color="#9ca3af" />
            </View>
          )}
          <View style={styles.cardInfo}>
            <Text style={styles.cardName}>{item.profile?.full_name || 'Necunoscut'}</Text>
            <Text style={styles.cardEmail}>{item.profile?.email}</Text>
            <Text style={styles.cardSpec}>{item.profile?.specialization}</Text>
          </View>
          <View style={styles.docCountBadge}>
            <FileText size={11} color="#0284c7" />
            <Text style={styles.docCountText}>{docCount}/2 doc.</Text>
          </View>
        </TouchableOpacity>

        {isExpanded && (
          <View style={styles.docsSection}>
            {item.diploma && (
              <View style={styles.docItem}>
                <View style={styles.docLabelRow}>
                  <View style={[styles.docTypeBadge, styles.badgeDiploma]}>
                    <FileText size={10} color="#16a34a" />
                    <Text style={[styles.docTypeText, styles.docTypeDiploma]}>Diploma / Atestat</Text>
                  </View>
                </View>
                <Image
                  source={{ uri: item.diploma.document_url }}
                  style={styles.docImage}
                  resizeMode="contain"
                />
              </View>
            )}

            {item.selfie && (
              <View style={styles.docItem}>
                <View style={styles.docLabelRow}>
                  <View style={[styles.docTypeBadge, styles.badgeSelfie]}>
                    <User size={10} color="#0284c7" />
                    <Text style={[styles.docTypeText, styles.docTypeSelfie]}>Selfie</Text>
                  </View>
                </View>
                <Image
                  source={{ uri: item.selfie.document_url }}
                  style={styles.docImage}
                  resizeMode="contain"
                />
              </View>
            )}

            {!item.diploma && (
              <View style={styles.missingDoc}>
                <FileText size={16} color="#d1d5db" />
                <Text style={styles.missingDocText}>Diploma/atestatul nu a fost încărcat</Text>
              </View>
            )}
            {!item.selfie && (
              <View style={styles.missingDoc}>
                <User size={16} color="#d1d5db" />
                <Text style={styles.missingDocText}>Selfie-ul nu a fost încărcat</Text>
              </View>
            )}
          </View>
        )}

        <View style={styles.submittedRow}>
          <Text style={styles.submittedText}>
            Depusă la {new Date(item.submittedAt).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' })}
          </Text>
          <TouchableOpacity onPress={() => toggleExpand(item.userId)}>
            <Text style={styles.expandToggle}>{isExpanded ? 'Ascunde doc.' : 'Vezi doc.'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.cardActions}>
          <TouchableOpacity
            onPress={() => handleApprove(item)}
            style={styles.approveBtn}
            disabled={isProcessing}
          >
            {isProcessing && actionLoading === item.userId ? (
              <ActivityIndicator size="small" color="#166534" />
            ) : (
              <>
                <CheckCircle size={15} color="#166534" />
                <Text style={styles.approveBtnText}>Aprobă cererea</Text>
              </>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handleReject(item)}
            style={styles.rejectBtn}
            disabled={isProcessing}
          >
            {isProcessing && actionLoading === item.userId + '_reject' ? (
              <ActivityIndicator size="small" color="#991b1b" />
            ) : (
              <>
                <XCircle size={15} color="#991b1b" />
                <Text style={styles.rejectBtnText}>Respinge</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Shield size={22} color="#0284c7" />
          <Text style={styles.headerTitle}>Panou Admin</Text>
        </View>
        <View style={styles.headerRight}>
          {isSuperAdmin && (
            <TouchableOpacity onPress={() => { setShowPromoteModal(true); setPromoteError(''); setPromoteSuccess(''); }} style={styles.promoteBtn}>
              <UserPlus size={16} color="#0284c7" />
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={handleRefresh} disabled={refreshing} style={styles.refreshBtn}>
            {refreshing ? (
              <ActivityIndicator size="small" color="#0284c7" />
            ) : (
              <RefreshCw size={18} color="#0284c7" />
            )}
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={[styles.statCard, styles.statPending]}>
          <Text style={styles.statNum}>{stats.pending}</Text>
          <Text style={styles.statLabel}>În așteptare</Text>
        </View>
        <View style={[styles.statCard, styles.statApproved]}>
          <Text style={[styles.statNum, styles.statNumGreen]}>{stats.approved}</Text>
          <Text style={styles.statLabel}>Aprobați</Text>
        </View>
        <View style={[styles.statCard, styles.statRejected]}>
          <Text style={[styles.statNum, styles.statNumRed]}>{stats.rejected}</Text>
          <Text style={styles.statLabel}>Respinși</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>
        Cereri în așteptare ({requests.length})
      </Text>

      {requests.length === 0 ? (
        <View style={styles.emptyState}>
          <CheckCircle size={48} color="#bbf7d0" />
          <Text style={styles.emptyTitle}>Totul e la zi</Text>
          <Text style={styles.emptyText}>Nu există cereri de verificat</Text>
        </View>
      ) : (
        <FlatList
          data={requests}
          renderItem={renderRequest}
          keyExtractor={(item) => item.userId}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#0284c7" />
          }
        />
      )}

      <Modal visible={showPromoteModal} transparent animationType="fade" onRequestClose={() => setShowPromoteModal(false)}>
        <View style={styles.promoteOverlay}>
          <View style={styles.promoteModal}>
            <View style={styles.promoteModalHeader}>
              <Text style={styles.promoteModalTitle}>Promovează Admin</Text>
              <TouchableOpacity onPress={() => setShowPromoteModal(false)}>
                <X size={20} color="#6b7280" />
              </TouchableOpacity>
            </View>
            <Text style={styles.promoteModalSubtitle}>
              Introdu email-ul sau codul de utilizator al persoanei pe care vrei să o promovezi ca admin.
            </Text>
            {promoteError ? (
              <View style={styles.promoteErrorBox}>
                <Text style={styles.promoteErrorText}>{promoteError}</Text>
              </View>
            ) : null}
            {promoteSuccess ? (
              <View style={styles.promoteSuccessBox}>
                <Text style={styles.promoteSuccessText}>{promoteSuccess}</Text>
              </View>
            ) : null}
            <TextInput
              placeholder="email@domeniu.ro sau COD123"
              value={promoteInput}
              onChangeText={setPromoteInput}
              autoCapitalize="none"
              style={styles.promoteInput}
              placeholderTextColor="#9ca3af"
            />
            <TouchableOpacity
              onPress={handlePromoteAdmin}
              disabled={promoteLoading || !promoteInput.trim()}
              style={[styles.promoteSubmitBtn, (promoteLoading || !promoteInput.trim()) && styles.promoteSubmitBtnDisabled]}
            >
              {promoteLoading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.promoteSubmitText}>Promovează</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f8fafc' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#0f172a' },
  promoteBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#eff6ff', alignItems: 'center', justifyContent: 'center',
  },
  refreshBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#eff6ff', alignItems: 'center', justifyContent: 'center',
  },
  statsRow: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 16, gap: 10 },
  statCard: { flex: 1, borderRadius: 12, padding: 14, alignItems: 'center', borderWidth: 1 },
  statPending: { backgroundColor: '#fefce8', borderColor: '#fde68a' },
  statApproved: { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' },
  statRejected: { backgroundColor: '#fef2f2', borderColor: '#fecaca' },
  statNum: { fontSize: 24, fontWeight: '800', color: '#d97706', marginBottom: 2 },
  statNumGreen: { color: '#16a34a' },
  statNumRed: { color: '#dc2626' },
  statLabel: { fontSize: 11, color: '#64748b', fontWeight: '500', textAlign: 'center' },
  sectionTitle: {
    fontSize: 13, fontWeight: '700', color: '#374151',
    paddingHorizontal: 20, paddingBottom: 10,
    textTransform: 'uppercase', letterSpacing: 0.5,
  },
  list: { paddingHorizontal: 16, paddingBottom: 24, gap: 14 },
  card: {
    backgroundColor: '#fff', borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: '#e2e8f0', gap: 12,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: '#e2e8f0' },
  avatarPlaceholder: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: '#f1f5f9',
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#e2e8f0',
  },
  cardInfo: { flex: 1 },
  cardName: { fontSize: 14, fontWeight: '700', color: '#0f172a', marginBottom: 2 },
  cardEmail: { fontSize: 12, color: '#64748b', marginBottom: 2 },
  cardSpec: { fontSize: 11, color: '#0284c7', fontWeight: '600' },
  docCountBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#eff6ff', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8,
  },
  docCountText: { fontSize: 11, fontWeight: '600', color: '#0284c7' },
  docsSection: { gap: 14 },
  docItem: { gap: 8 },
  docLabelRow: { flexDirection: 'row', alignItems: 'center' },
  docTypeBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12,
  },
  badgeDiploma: { backgroundColor: '#f0fdf4' },
  badgeSelfie: { backgroundColor: '#eff6ff' },
  docTypeText: { fontSize: 11, fontWeight: '600' },
  docTypeDiploma: { color: '#16a34a' },
  docTypeSelfie: { color: '#0284c7' },
  docImage: { width: '100%', height: 200, borderRadius: 10, backgroundColor: '#f1f5f9' },
  missingDoc: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#f9fafb', padding: 12, borderRadius: 8,
    borderWidth: 1, borderColor: '#e5e7eb',
  },
  missingDocText: { fontSize: 13, color: '#9ca3af' },
  submittedRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    borderTopWidth: 1, borderTopColor: '#f1f5f9', paddingTop: 10,
  },
  submittedText: { fontSize: 11, color: '#94a3b8' },
  expandToggle: { fontSize: 12, fontWeight: '600', color: '#0284c7' },
  cardActions: { flexDirection: 'row', gap: 10 },
  approveBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, backgroundColor: '#dcfce7', paddingVertical: 11, borderRadius: 10,
    borderWidth: 1, borderColor: '#86efac',
  },
  approveBtnText: { color: '#166534', fontSize: 13, fontWeight: '700' },
  rejectBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, backgroundColor: '#fee2e2', paddingVertical: 11, borderRadius: 10,
    borderWidth: 1, borderColor: '#fca5a5',
  },
  rejectBtnText: { color: '#991b1b', fontSize: 13, fontWeight: '700' },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingVertical: 60 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#374151' },
  emptyText: { fontSize: 14, color: '#9ca3af' },
  promoteOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24,
  },
  promoteModal: {
    backgroundColor: '#fff', borderRadius: 16, padding: 24,
    width: '100%', maxWidth: 400, gap: 14,
  },
  promoteModalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  promoteModalTitle: { fontSize: 18, fontWeight: '700', color: '#0f172a' },
  promoteModalSubtitle: { fontSize: 13, color: '#64748b', lineHeight: 19 },
  promoteErrorBox: {
    backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fecaca',
    borderRadius: 8, padding: 10,
  },
  promoteErrorText: { fontSize: 13, color: '#dc2626' },
  promoteSuccessBox: {
    backgroundColor: '#f0fdf4', borderWidth: 1, borderColor: '#bbf7d0',
    borderRadius: 8, padding: 10,
  },
  promoteSuccessText: { fontSize: 13, color: '#166534' },
  promoteInput: {
    borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, backgroundColor: '#f8fafc',
  },
  promoteSubmitBtn: {
    backgroundColor: '#0284c7', paddingVertical: 13,
    borderRadius: 10, alignItems: 'center',
  },
  promoteSubmitBtnDisabled: { backgroundColor: '#94a3b8' },
  promoteSubmitText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
