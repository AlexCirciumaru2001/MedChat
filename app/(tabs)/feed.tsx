import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  Modal,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useEffect, useState } from 'react';
import { useFeedStore, Comment } from '@/stores/feedStore';
import { useAuthStore } from '@/stores/authStore';
import { useActionGuard } from '@/hooks/useActionGuard';
import PaywallModal from '@/components/PaywallModal';
import { supabase } from '@/services/supabase';
import { Plus, MessageCircle, X, ChevronDown, Send, Building2, MoveVertical as MoreVertical, Pencil, Trash2 } from 'lucide-react-native';

const SPECIALIZATIONS = [
  'Pediatrie', 'Neonatologie', 'Cardiologie', 'Neurologie', 'Respirator',
  'Gastroenterologie', 'Boli Infecțioase', 'Oncologie', 'General',
];

export default function FeedScreen() {
  const globalPosts = useFeedStore((s) => s.globalPosts);
  const fetchGlobalPosts = useFeedStore((s) => s.fetchGlobalPosts);
  const createPost = useFeedStore((s) => s.createPost);
  const editPost = useFeedStore((s) => s.editPost);
  const deletePost = useFeedStore((s) => s.deletePost);
  const addComment = useFeedStore((s) => s.addComment);
  const editComment = useFeedStore((s) => s.editComment);
  const deleteComment = useFeedStore((s) => s.deleteComment);
  const fetchPostComments = useFeedStore((s) => s.fetchPostComments);
  const loading = useFeedStore((s) => s.loading);
  const isVerified = useAuthStore((s) => s.isVerified);
  const profile = useAuthStore((s) => s.profile);

  const { paywallVisible, setPaywallVisible, remaining, guard } = useActionGuard();

  const [showNewPost, setShowNewPost] = useState(false);
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postSpec, setPostSpec] = useState('Pediatrie');
  const [posting, setPosting] = useState(false);
  const [postError, setPostError] = useState('');

  const [editingPost, setEditingPost] = useState<any>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editingSaving, setEditingSaving] = useState(false);

  const [hospitals, setHospitals] = useState<any[]>([]);
  const [selectedHospitalId, setSelectedHospitalId] = useState<string | null>(null);
  const [selectedHospitalName, setSelectedHospitalName] = useState<string>('');
  const [showHospitalPicker, setShowHospitalPicker] = useState(false);
  const [hospitalSearch, setHospitalSearch] = useState('');

  const [selectedPost, setSelectedPost] = useState<any>(null);
  const [selectedPostHospital, setSelectedPostHospital] = useState<string>('');
  const [comments, setComments] = useState<Comment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [sendingComment, setSendingComment] = useState(false);

  const [editingComment, setEditingComment] = useState<Comment | null>(null);
  const [editCommentText, setEditCommentText] = useState('');
  const [savingCommentEdit, setSavingCommentEdit] = useState(false);

  useEffect(() => {
    if (isVerified()) {
      fetchGlobalPosts();
      fetchHospitals();
    }
  }, [isVerified()]);

  const fetchHospitals = async () => {
    const { data } = await supabase.from('hospitals').select('id, name, city').order('city');
    setHospitals(data || []);
  };

  const handleNewPost = () => {
    if (!isVerified()) return;
    guard(async () => { setShowNewPost(true); })();
  };

  const handleSubmitPost = guard(async () => {
    if (!postTitle.trim() || !postContent.trim()) {
      setPostError('Completează titlul și conținutul');
      return;
    }
    setPosting(true);
    setPostError('');
    try {
      await createPost(postTitle.trim(), postContent.trim(), postSpec, selectedHospitalId, true);
      setPostTitle('');
      setPostContent('');
      setPostSpec('Pediatrie');
      setSelectedHospitalId(null);
      setSelectedHospitalName('');
      setShowNewPost(false);
    } catch (err: any) {
      setPostError(err.message || 'Eroare la publicare');
    } finally {
      setPosting(false);
    }
  });

  const handleDeletePost = (post: any) => {
    Alert.alert('Șterge postarea', 'Ești sigur că vrei să ștergi această postare?', [
      { text: 'Anulează', style: 'cancel' },
      {
        text: 'Șterge', style: 'destructive', onPress: async () => {
          await deletePost(post.id);
          if (selectedPost?.id === post.id) setSelectedPost(null);
        }
      },
    ]);
  };

  const handleStartEditPost = (post: any) => {
    setEditingPost(post);
    setEditTitle(post.title);
    setEditContent(post.content);
    if (selectedPost?.id === post.id) setSelectedPost(null);
  };

  const handleSaveEditPost = async () => {
    if (!editTitle.trim() || !editContent.trim()) return;
    setEditingSaving(true);
    try {
      await editPost(editingPost.id, editTitle.trim(), editContent.trim());
      setEditingPost(null);
    } catch {
    } finally {
      setEditingSaving(false);
    }
  };

  const openPost = async (post: any) => {
    setSelectedPost(post);
    setSelectedPostHospital('');
    setLoadingComments(true);
    if (post.hospital_id) {
      const found = hospitals.find((h) => h.id === post.hospital_id);
      if (found) {
        setSelectedPostHospital(found.name);
      } else {
        const { data } = await supabase.from('hospitals').select('name').eq('id', post.hospital_id).maybeSingle();
        setSelectedPostHospital(data?.name || '');
      }
    }
    const c = await fetchPostComments(post.id);
    setComments(c);
    setLoadingComments(false);
  };

  const handleSendComment = guard(async () => {
    if (!commentText.trim() || !selectedPost) return;
    setSendingComment(true);
    try {
      await addComment(selectedPost.id, commentText.trim());
      setCommentText('');
      const c = await fetchPostComments(selectedPost.id);
      setComments(c);
    } finally {
      setSendingComment(false);
    }
  });

  const handleStartEditComment = (comment: Comment) => {
    setEditingComment(comment);
    setEditCommentText(comment.content);
  };

  const handleSaveEditComment = async () => {
    if (!editingComment || !editCommentText.trim()) return;
    setSavingCommentEdit(true);
    try {
      await editComment(editingComment.id, editCommentText.trim());
      setEditingComment(null);
      if (selectedPost) {
        const c = await fetchPostComments(selectedPost.id);
        setComments(c);
      }
    } finally {
      setSavingCommentEdit(false);
    }
  };

  const handleDeleteComment = (comment: Comment) => {
    Alert.alert('Șterge comentariul', 'Ești sigur?', [
      { text: 'Anulează', style: 'cancel' },
      {
        text: 'Șterge', style: 'destructive', onPress: async () => {
          await deleteComment(comment.id);
          if (selectedPost) {
            const c = await fetchPostComments(selectedPost.id);
            setComments(c);
          }
        }
      },
    ]);
  };

  const filteredHospitals = hospitals.filter(h =>
    h.name.toLowerCase().includes(hospitalSearch.toLowerCase()) ||
    h.city.toLowerCase().includes(hospitalSearch.toLowerCase())
  );

  if (!isVerified()) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Cazuri Medicale</Text>
        </View>
        <View style={styles.centerContent}>
          <View style={styles.verifyBadge}>
            <Text style={styles.verifyTitle}>Verificare în așteptare</Text>
            <Text style={styles.verifySubtext}>
              Contul tău este în curs de revizuire. Vei primi acces complet după aprobarea de către administrator.
            </Text>
          </View>
        </View>
      </View>
    );
  }

  const getCommentCount = (item: any) => {
    if (Array.isArray(item.comments)) {
      if (item.comments.length > 0 && typeof item.comments[0] === 'object' && 'count' in item.comments[0]) {
        return item.comments[0].count;
      }
      return item.comments.length;
    }
    return 0;
  };

  const renderPost = ({ item }: any) => {
    const isOwn = item.author_id === profile?.id;
    return (
      <TouchableOpacity style={styles.postCard} onPress={() => openPost(item)} activeOpacity={0.85}>
        <View style={styles.postSpecRow}>
          <View style={styles.postSpecBadge}>
            <Text style={styles.postSpecText}>{item.specialization}</Text>
          </View>
          {item.hospital_id && (
            <View style={styles.hospitalBadge}>
              <Building2 size={10} color="#16a34a" />
              <Text style={styles.hospitalBadgeText}>Spital</Text>
            </View>
          )}
          {isOwn && (
            <View style={styles.ownBadge}>
              <Text style={styles.ownBadgeText}>Al tău</Text>
            </View>
          )}
        </View>
        <Text style={styles.postTitle}>{item.title}</Text>
        <Text style={styles.postContent} numberOfLines={3}>{item.content}</Text>
        <View style={styles.postFooter}>
          <MessageCircle size={14} color="#9ca3af" />
          <Text style={styles.postMeta}>{getCommentCount(item)} comentarii</Text>
          <Text style={styles.postDate}>
            {new Date(item.created_at).toLocaleDateString('ro-RO')}
          </Text>
          {isOwn && (
            <View style={styles.postActions}>
              <TouchableOpacity
                onPress={(e) => { e.stopPropagation(); handleStartEditPost(item); }}
                style={styles.postActionBtn}
              >
                <Pencil size={13} color="#6b7280" />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={(e) => { e.stopPropagation(); handleDeletePost(item); }}
                style={styles.postActionBtn}
              >
                <Trash2 size={13} color="#ef4444" />
              </TouchableOpacity>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Cazuri Medicale</Text>
        <View style={styles.headerRight}>
          {remaining <= 10 && (
            <TouchableOpacity onPress={() => setPaywallVisible(true)} style={styles.limitBadge}>
              <Text style={styles.limitBadgeText}>{remaining} rămase</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={handleNewPost} style={styles.newPostButton}>
            <Plus size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      {loading && !globalPosts.length ? (
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color="#0284c7" />
        </View>
      ) : globalPosts.length === 0 ? (
        <View style={styles.centerContent}>
          <Text style={styles.emptyTitle}>Niciun caz încă</Text>
          <Text style={styles.emptySubtext}>Fii primul care partajează un caz anonim</Text>
        </View>
      ) : (
        <FlatList
          data={globalPosts}
          renderItem={renderPost}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
        />
      )}

      <Modal visible={showNewPost} transparent animationType="slide" onRequestClose={() => setShowNewPost(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
          <View style={styles.newPostModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Publică un Caz</Text>
              <TouchableOpacity onPress={() => setShowNewPost(false)}>
                <X size={20} color="#6b7280" />
              </TouchableOpacity>
            </View>

            {postError ? <Text style={styles.errorText}>{postError}</Text> : null}

            <TextInput
              placeholder="Titlul cazului"
              value={postTitle}
              onChangeText={setPostTitle}
              style={styles.modalInput}
            />

            <TextInput
              placeholder="Descrie cazul (anonimizat)..."
              value={postContent}
              onChangeText={setPostContent}
              multiline
              numberOfLines={4}
              style={[styles.modalInput, styles.modalTextArea]}
            />

            <Text style={styles.modalLabel}>Specializare</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.specScroll}>
              {SPECIALIZATIONS.map((s) => (
                <TouchableOpacity
                  key={s}
                  onPress={() => setPostSpec(s)}
                  style={[styles.specChip, postSpec === s && styles.specChipActive]}
                >
                  <Text style={[styles.specChipText, postSpec === s && styles.specChipTextActive]}>{s}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.modalLabel}>Spital (opțional)</Text>
            <TouchableOpacity style={styles.hospitalPicker} onPress={() => setShowHospitalPicker(true)}>
              <Building2 size={16} color={selectedHospitalId ? '#0284c7' : '#9ca3af'} />
              <Text style={[styles.hospitalPickerText, !selectedHospitalId && styles.hospitalPickerPlaceholder]}>
                {selectedHospitalName || 'Selectează un spital...'}
              </Text>
              <ChevronDown size={16} color="#9ca3af" />
            </TouchableOpacity>
            {selectedHospitalId && (
              <TouchableOpacity onPress={() => { setSelectedHospitalId(null); setSelectedHospitalName(''); }}>
                <Text style={styles.clearHospital}>Elimină spitalul</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              onPress={handleSubmitPost}
              disabled={posting}
              style={[styles.submitButton, posting && styles.submitButtonDisabled]}
            >
              <Text style={styles.submitButtonText}>{posting ? 'Se publică...' : 'Publică cazul'}</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={!!editingPost} transparent animationType="slide" onRequestClose={() => setEditingPost(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
          <View style={styles.newPostModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Editează postarea</Text>
              <TouchableOpacity onPress={() => setEditingPost(null)}>
                <X size={20} color="#6b7280" />
              </TouchableOpacity>
            </View>
            <TextInput
              placeholder="Titlul cazului"
              value={editTitle}
              onChangeText={setEditTitle}
              style={styles.modalInput}
            />
            <TextInput
              placeholder="Conținut..."
              value={editContent}
              onChangeText={setEditContent}
              multiline
              numberOfLines={5}
              style={[styles.modalInput, styles.modalTextArea]}
            />
            <TouchableOpacity
              onPress={handleSaveEditPost}
              disabled={editingSaving}
              style={[styles.submitButton, editingSaving && styles.submitButtonDisabled]}
            >
              <Text style={styles.submitButtonText}>{editingSaving ? 'Se salvează...' : 'Salvează'}</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={showHospitalPicker} transparent animationType="slide" onRequestClose={() => setShowHospitalPicker(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.hospitalPickerModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Selectează spitalul</Text>
              <TouchableOpacity onPress={() => setShowHospitalPicker(false)}>
                <X size={20} color="#6b7280" />
              </TouchableOpacity>
            </View>
            <TextInput
              placeholder="Caută spital..."
              value={hospitalSearch}
              onChangeText={setHospitalSearch}
              style={styles.modalInput}
            />
            <FlatList
              data={filteredHospitals}
              keyExtractor={(item) => item.id}
              style={{ maxHeight: 300 }}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.hospitalOption, selectedHospitalId === item.id && styles.hospitalOptionActive]}
                  onPress={() => {
                    setSelectedHospitalId(item.id);
                    setSelectedHospitalName(item.name);
                    setShowHospitalPicker(false);
                    setHospitalSearch('');
                  }}
                >
                  <Text style={[styles.hospitalOptionName, selectedHospitalId === item.id && styles.hospitalOptionNameActive]}>{item.name}</Text>
                  <Text style={styles.hospitalOptionCity}>{item.city}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      <Modal visible={!!selectedPost} transparent animationType="slide" onRequestClose={() => setSelectedPost(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
          <View style={styles.postDetailModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} numberOfLines={1}>{selectedPost?.title}</Text>
              <View style={styles.modalHeaderActions}>
                {selectedPost?.author_id === profile?.id && (
                  <>
                    <TouchableOpacity onPress={() => { handleStartEditPost(selectedPost); }} style={styles.iconBtn}>
                      <Pencil size={16} color="#6b7280" />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleDeletePost(selectedPost)} style={styles.iconBtn}>
                      <Trash2 size={16} color="#ef4444" />
                    </TouchableOpacity>
                  </>
                )}
                <TouchableOpacity onPress={() => { setSelectedPost(null); setComments([]); setCommentText(''); setSelectedPostHospital(''); }}>
                  <X size={20} color="#6b7280" />
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView style={styles.postDetailScroll} showsVerticalScrollIndicator={false}>
              <View style={styles.postSpecRow}>
                <View style={styles.postSpecBadge}>
                  <Text style={styles.postSpecText}>{selectedPost?.specialization}</Text>
                </View>
                {selectedPost?.hospital_id && (
                  <View style={styles.hospitalBadge}>
                    <Building2 size={10} color="#16a34a" />
                    <Text style={styles.hospitalBadgeText}>{selectedPostHospital || 'Spital'}</Text>
                  </View>
                )}
              </View>
              <Text style={styles.postDetailContent}>{selectedPost?.content}</Text>
              <Text style={styles.postDetailDate}>
                {selectedPost && new Date(selectedPost.created_at).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' })}
              </Text>

              <Text style={styles.commentsTitle}>Comentarii ({comments.length})</Text>

              {loadingComments ? (
                <ActivityIndicator size="small" color="#0284c7" style={{ marginVertical: 16 }} />
              ) : comments.length === 0 ? (
                <Text style={styles.noCommentsText}>Fii primul care comentează</Text>
              ) : (
                comments.map((c) => {
                  const isOwn = c.author_id === profile?.id;
                  const isEditing = editingComment?.id === c.id;
                  return (
                    <View key={c.id} style={[styles.commentBubble, isOwn && styles.commentBubbleOwn]}>
                      <View style={styles.commentHeaderRow}>
                        <Text style={styles.commentAuthor}>
                          {c.author?.full_name || 'Medic anonim'}
                          {c.author?.specialization ? ` · ${c.author.specialization}` : ''}
                        </Text>
                        {isOwn && !isEditing && (
                          <View style={styles.commentActions}>
                            <TouchableOpacity onPress={() => handleStartEditComment(c)} style={styles.commentActionBtn}>
                              <Pencil size={11} color="#6b7280" />
                            </TouchableOpacity>
                            <TouchableOpacity onPress={() => handleDeleteComment(c)} style={styles.commentActionBtn}>
                              <Trash2 size={11} color="#ef4444" />
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>

                      {isEditing ? (
                        <View style={styles.commentEditRow}>
                          <TextInput
                            value={editCommentText}
                            onChangeText={setEditCommentText}
                            style={styles.commentEditInput}
                            multiline
                            autoFocus
                          />
                          <View style={styles.commentEditActions}>
                            <TouchableOpacity onPress={() => setEditingComment(null)} style={styles.cancelEditBtn}>
                              <Text style={styles.cancelEditText}>Anulează</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              onPress={handleSaveEditComment}
                              disabled={savingCommentEdit}
                              style={styles.saveEditBtn}
                            >
                              <Text style={styles.saveEditText}>{savingCommentEdit ? '...' : 'Salvează'}</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      ) : (
                        <>
                          <Text style={styles.commentContent}>{c.content}</Text>
                          <Text style={styles.commentDate}>
                            {new Date(c.created_at).toLocaleDateString('ro-RO')}
                          </Text>
                        </>
                      )}
                    </View>
                  );
                })
              )}
            </ScrollView>

            <View style={styles.commentInputRow}>
              <TextInput
                placeholder="Scrie un comentariu..."
                value={commentText}
                onChangeText={setCommentText}
                style={styles.commentInput}
                multiline
                maxLength={500}
              />
              <TouchableOpacity
                onPress={handleSendComment}
                disabled={!commentText.trim() || sendingComment}
                style={[styles.sendBtn, (!commentText.trim() || sendingComment) && styles.sendBtnDisabled]}
              >
                {sendingComment ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Send size={16} color="#fff" />
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <PaywallModal
        visible={paywallVisible}
        onClose={() => setPaywallVisible(false)}
        remaining={remaining}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: { fontSize: 22, fontWeight: '700', color: '#1f2937' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  limitBadge: {
    backgroundColor: '#fef3c7', paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 12, borderWidth: 1, borderColor: '#fcd34d',
  },
  limitBadgeText: { fontSize: 12, color: '#92400e', fontWeight: '600' },
  newPostButton: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#0284c7', alignItems: 'center', justifyContent: 'center',
  },
  centerContent: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  verifyBadge: {
    backgroundColor: '#fef3c7', borderRadius: 12, padding: 24,
    borderWidth: 1, borderColor: '#fcd34d', alignItems: 'center', gap: 10, maxWidth: 320,
  },
  verifyTitle: { fontSize: 16, fontWeight: '700', color: '#92400e' },
  verifySubtext: { fontSize: 14, color: '#78350f', textAlign: 'center', lineHeight: 20 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: '#1f2937', marginBottom: 8 },
  emptySubtext: { fontSize: 14, color: '#6b7280', textAlign: 'center' },
  listContent: { padding: 16, gap: 12 },
  postCard: {
    backgroundColor: '#fff', borderRadius: 12, padding: 16,
    borderWidth: 1, borderColor: '#e5e7eb',
  },
  postSpecRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' },
  postSpecBadge: {
    backgroundColor: '#e0f2fe', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 6,
  },
  postSpecText: { fontSize: 11, fontWeight: '600', color: '#0284c7' },
  hospitalBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#f0fdf4', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6,
  },
  hospitalBadgeText: { fontSize: 11, fontWeight: '600', color: '#16a34a' },
  ownBadge: {
    backgroundColor: '#faf5ff', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6,
    borderWidth: 1, borderColor: '#e9d5ff',
  },
  ownBadgeText: { fontSize: 10, color: '#7c3aed', fontWeight: '600' },
  postTitle: { fontSize: 15, fontWeight: '700', color: '#1f2937', marginBottom: 6 },
  postContent: { fontSize: 13, color: '#4b5563', lineHeight: 19, marginBottom: 12 },
  postFooter: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  postMeta: { fontSize: 12, color: '#9ca3af', flex: 1 },
  postDate: { fontSize: 11, color: '#d1d5db' },
  postActions: { flexDirection: 'row', gap: 8, marginLeft: 4 },
  postActionBtn: { padding: 4 },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  newPostModal: {
    backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20,
    padding: 24, paddingBottom: 40, gap: 12,
  },
  hospitalPickerModal: {
    backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20,
    padding: 24, paddingBottom: 40, gap: 12,
  },
  postDetailModal: {
    backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20,
    maxHeight: '90%', paddingTop: 20, paddingHorizontal: 20, paddingBottom: 0,
  },
  postDetailScroll: { flex: 1, paddingBottom: 16 },
  postDetailContent: { fontSize: 15, color: '#374151', lineHeight: 24, marginBottom: 12 },
  postDetailDate: { fontSize: 12, color: '#9ca3af', marginBottom: 20 },
  commentsTitle: {
    fontSize: 15, fontWeight: '700', color: '#1f2937', marginBottom: 12,
    borderTopWidth: 1, borderTopColor: '#f3f4f6', paddingTop: 16,
  },
  noCommentsText: { fontSize: 13, color: '#9ca3af', textAlign: 'center', marginVertical: 20 },
  commentBubble: {
    backgroundColor: '#f9fafb', borderRadius: 10, padding: 12,
    marginBottom: 10, borderWidth: 1, borderColor: '#e5e7eb',
  },
  commentBubbleOwn: { backgroundColor: '#eff6ff', borderColor: '#bfdbfe' },
  commentHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  commentAuthor: { fontSize: 12, fontWeight: '700', color: '#0284c7', flex: 1 },
  commentActions: { flexDirection: 'row', gap: 8 },
  commentActionBtn: { padding: 3 },
  commentEditRow: { gap: 8 },
  commentEditInput: {
    borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 8, fontSize: 13,
    backgroundColor: '#fff', minHeight: 60, textAlignVertical: 'top',
  },
  commentEditActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  cancelEditBtn: { paddingVertical: 6, paddingHorizontal: 12 },
  cancelEditText: { fontSize: 13, color: '#6b7280', fontWeight: '600' },
  saveEditBtn: { backgroundColor: '#0284c7', paddingVertical: 6, paddingHorizontal: 14, borderRadius: 8 },
  saveEditText: { fontSize: 13, color: '#fff', fontWeight: '700' },
  commentContent: { fontSize: 13, color: '#374151', lineHeight: 19, marginBottom: 4 },
  commentDate: { fontSize: 11, color: '#d1d5db' },
  commentInputRow: {
    flexDirection: 'row', paddingVertical: 12,
    borderTopWidth: 1, borderTopColor: '#e5e7eb', gap: 8, alignItems: 'flex-end',
  },
  commentInput: {
    flex: 1, borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 9, fontSize: 14,
    backgroundColor: '#f9fafb', maxHeight: 80,
  },
  sendBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#0284c7', alignItems: 'center', justifyContent: 'center',
  },
  sendBtnDisabled: { backgroundColor: '#cbd5e1' },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4,
  },
  modalHeaderActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: { padding: 4 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#1f2937', flex: 1 },
  errorText: { backgroundColor: '#fee2e2', color: '#991b1b', padding: 10, borderRadius: 8, fontSize: 13 },
  modalInput: {
    borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, backgroundColor: '#f9fafb',
  },
  modalTextArea: { minHeight: 90, textAlignVertical: 'top' },
  modalLabel: { fontSize: 13, fontWeight: '600', color: '#374151' },
  specScroll: { flexGrow: 0 },
  specChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    backgroundColor: '#f3f4f6', marginRight: 8, borderWidth: 1, borderColor: '#e5e7eb',
  },
  specChipActive: { backgroundColor: '#0284c7', borderColor: '#0284c7' },
  specChipText: { fontSize: 13, color: '#374151', fontWeight: '500' },
  specChipTextActive: { color: '#fff' },
  hospitalPicker: {
    flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: '#e5e7eb',
    borderRadius: 8, paddingHorizontal: 12, paddingVertical: 11, backgroundColor: '#f9fafb',
  },
  hospitalPickerText: { flex: 1, fontSize: 15, color: '#1f2937' },
  hospitalPickerPlaceholder: { color: '#9ca3af' },
  clearHospital: { fontSize: 12, color: '#ef4444', textAlign: 'right' },
  hospitalOption: { paddingHorizontal: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  hospitalOptionActive: { backgroundColor: '#eff6ff' },
  hospitalOptionName: { fontSize: 14, fontWeight: '600', color: '#1f2937', marginBottom: 2 },
  hospitalOptionNameActive: { color: '#0284c7' },
  hospitalOptionCity: { fontSize: 12, color: '#6b7280' },
  submitButton: { backgroundColor: '#0284c7', paddingVertical: 14, borderRadius: 10, alignItems: 'center', marginTop: 4 },
  submitButtonDisabled: { backgroundColor: '#cbd5e1' },
  submitButtonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
