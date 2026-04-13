import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Modal,
  ScrollView,
} from 'react-native';
import { useEffect, useState } from 'react';
import { useChatStore } from '@/stores/chatStore';
import { useAuthStore } from '@/stores/authStore';
import { useActionGuard } from '@/hooks/useActionGuard';
import PaywallModal from '@/components/PaywallModal';
import { Send, MessageCircle, Plus, X, Users, UserPlus, Search } from 'lucide-react-native';

type ModalType = 'none' | 'new_direct' | 'new_group' | 'add_member';

export default function ChatScreen() {
  const chats = useChatStore((s) => s.chats);
  const messages = useChatStore((s) => s.messages);
  const selectedChatId = useChatStore((s) => s.selectedChatId);
  const fetchChats = useChatStore((s) => s.fetchChats);
  const fetchMessages = useChatStore((s) => s.fetchMessages);
  const sendMessage = useChatStore((s) => s.sendMessage);
  const setSelectedChat = useChatStore((s) => s.setSelectedChat);
  const findUserByCode = useChatStore((s) => s.findUserByCode);
  const startDirectChat = useChatStore((s) => s.startDirectChat);
  const createGroupChat = useChatStore((s) => s.createGroupChat);
  const addMemberByCode = useChatStore((s) => s.addMemberByCode);
  const loading = useChatStore((s) => s.loading);
  const profile = useAuthStore((s) => s.profile);

  const { paywallVisible, setPaywallVisible, remaining, guard } = useActionGuard();

  const [messageText, setMessageText] = useState('');
  const [modalType, setModalType] = useState<ModalType>('none');
  const [searchCode, setSearchCode] = useState('');
  const [foundUser, setFoundUser] = useState<any>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [groupName, setGroupName] = useState('');
  const [groupMemberCodes, setGroupMemberCodes] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    fetchChats();
  }, []);

  useEffect(() => {
    if (selectedChatId) fetchMessages(selectedChatId);
  }, [selectedChatId]);

  const handleSend = guard(async () => {
    if (!messageText.trim() || !selectedChatId) return;
    const text = messageText.trim();
    setMessageText('');
    try {
      await sendMessage(selectedChatId, text);
    } catch {
      setMessageText(text);
    }
  });

  const handleSearchByCode = async () => {
    if (!searchCode.trim()) return;
    setSearchLoading(true);
    setSearchError('');
    setFoundUser(null);
    const result = await findUserByCode(searchCode.trim());
    if (!result) {
      setSearchError('Niciun utilizator cu acest cod');
    } else if (result.id === profile?.id) {
      setSearchError('Nu poți deschide un chat cu tine însuți');
    } else {
      setFoundUser(result);
    }
    setSearchLoading(false);
  };

  const handleStartDirect = async () => {
    if (!foundUser) return;
    setActionLoading(true);
    try {
      const chatId = await startDirectChat(foundUser.id);
      setSelectedChat(chatId);
      setModalType('none');
      setSearchCode('');
      setFoundUser(null);
    } catch (e: any) {
      setActionError(e.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim()) {
      setActionError('Introdu un nume pentru grup');
      return;
    }
    setActionLoading(true);
    try {
      const codes = groupMemberCodes.split(',').map(c => c.trim()).filter(Boolean);
      const chatId = await createGroupChat(groupName.trim(), codes);
      setSelectedChat(chatId);
      setModalType('none');
      setGroupName('');
      setGroupMemberCodes('');
    } catch (e: any) {
      setActionError(e.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddMember = async () => {
    if (!searchCode.trim() || !selectedChatId) return;
    setActionLoading(true);
    setActionError('');
    try {
      await addMemberByCode(selectedChatId, searchCode.trim());
      setModalType('none');
      setSearchCode('');
    } catch (e: any) {
      setActionError(e.message);
    } finally {
      setActionLoading(false);
    }
  };

  const openModal = (type: ModalType) => {
    setSearchCode('');
    setFoundUser(null);
    setSearchError('');
    setActionError('');
    setGroupName('');
    setGroupMemberCodes('');
    setModalType(type);
  };

  const selectedChat = chats.find(c => c.id === selectedChatId);

  const getChatDisplayName = (chat: any) => {
    if (chat.type === 'group') return chat.name || 'Grup';
    const other = (chat.members || []).find((m: any) => m.user_id !== profile?.id);
    return other?.profile?.full_name || 'Mesaj direct';
  };

  const getChatInitial = (chat: any) => {
    const name = getChatDisplayName(chat);
    return name[0]?.toUpperCase() || 'M';
  };

  const getChatSubtitle = (chat: any) => {
    if (chat.type === 'group') return `${(chat.members || []).length} membri`;
    const other = (chat.members || []).find((m: any) => m.user_id !== profile?.id);
    return other?.profile?.specialization || 'Direct';
  };

  const renderChatItem = ({ item }: any) => (
    <TouchableOpacity
      onPress={() => setSelectedChat(item.id)}
      style={[styles.chatItem, selectedChatId === item.id && styles.chatItemActive]}
    >
      <View style={[styles.chatAvatar, item.type === 'group' && styles.chatAvatarGroup]}>
        {item.type === 'group'
          ? <Users size={16} color="#fff" />
          : <Text style={styles.chatAvatarText}>{getChatInitial(item)}</Text>
        }
      </View>
      <View style={styles.chatInfo}>
        <Text style={[styles.chatName, selectedChatId === item.id && styles.chatNameActive]} numberOfLines={1}>
          {getChatDisplayName(item)}
        </Text>
        <Text style={styles.chatSubtitle} numberOfLines={1}>
          {getChatSubtitle(item)}
        </Text>
        {item.last_message ? (
          <Text style={styles.chatPreview} numberOfLines={1}>{item.last_message}</Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );

  const renderMessage = ({ item }: any) => {
    const isOwn = item.author_id === profile?.id;
    return (
      <View style={[styles.messageRow, isOwn && styles.messageRowOwn]}>
        {!isOwn && selectedChat?.type === 'group' && (
          <Text style={styles.messageAuthor}>{item.author?.full_name || 'Medic'}</Text>
        )}
        <View style={[styles.messageBubble, isOwn ? styles.messageBubbleOwn : styles.messageBubbleOther]}>
          <Text style={[styles.messageText, isOwn && styles.messageTextOwn]}>{item.content}</Text>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Mesaje</Text>
        <View style={styles.headerActions}>
          {remaining <= 10 && (
            <TouchableOpacity onPress={() => setPaywallVisible(true)} style={styles.limitBadge}>
              <Text style={styles.limitBadgeText}>{remaining} rămase</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={() => openModal('new_direct')} style={styles.headerBtn}>
            <UserPlus size={18} color="#0284c7" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => openModal('new_group')} style={styles.headerBtn}>
            <Users size={18} color="#0284c7" />
          </TouchableOpacity>
        </View>
      </View>

      {profile?.user_code && (
        <View style={styles.myCodeBar}>
          <Text style={styles.myCodeLabel}>Codul tău:</Text>
          <Text style={styles.myCode}>{profile.user_code}</Text>
          <Text style={styles.myCodeHint}>Împărtășește-l pentru a fi contactat</Text>
        </View>
      )}

      <View style={styles.body}>
        <View style={styles.chatsList}>
          {chats.length === 0 ? (
            <View style={styles.emptyChats}>
              <MessageCircle size={28} color="#d1d5db" />
              <Text style={styles.emptyChatsText}>Nicio conversație</Text>
              <TouchableOpacity style={styles.emptyNewBtn} onPress={() => openModal('new_direct')}>
                <Plus size={14} color="#0284c7" />
                <Text style={styles.emptyNewBtnText}>Nou</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <FlatList
              data={chats}
              renderItem={renderChatItem}
              keyExtractor={(item) => item.id}
            />
          )}
        </View>

        <View style={styles.chatView}>
          {!selectedChatId ? (
            <View style={styles.noChatSelected}>
              <MessageCircle size={48} color="#d1d5db" />
              <Text style={styles.noChatText}>Selectează o conversație</Text>
              <Text style={styles.noChatSubtext}>sau începe una nouă</Text>
            </View>
          ) : loading && messages.length === 0 ? (
            <ActivityIndicator size="large" color="#0284c7" style={styles.loader} />
          ) : (
            <>
              <View style={styles.chatHeader}>
                <View style={styles.chatHeaderLeft}>
                  <View style={[styles.chatHeaderAvatar, selectedChat?.type === 'group' && styles.chatHeaderAvatarGroup]}>
                    {selectedChat?.type === 'group'
                      ? <Users size={16} color="#fff" />
                      : <Text style={styles.chatHeaderAvatarText}>{selectedChat && getChatInitial(selectedChat)}</Text>
                    }
                  </View>
                  <View>
                    <Text style={styles.chatHeaderName}>{selectedChat && getChatDisplayName(selectedChat)}</Text>
                    <Text style={styles.chatHeaderSub}>
                      {selectedChat && getChatSubtitle(selectedChat)}
                    </Text>
                  </View>
                </View>
                {selectedChat?.type === 'group' && (
                  <TouchableOpacity onPress={() => openModal('add_member')} style={styles.addMemberBtn}>
                    <UserPlus size={16} color="#0284c7" />
                  </TouchableOpacity>
                )}
              </View>
              <FlatList
                data={messages}
                renderItem={renderMessage}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.messagesList}
                showsVerticalScrollIndicator={false}
              />
              <View style={styles.inputRow}>
                <TextInput
                  placeholder="Scrie un mesaj..."
                  value={messageText}
                  onChangeText={setMessageText}
                  style={styles.input}
                  multiline
                  maxLength={1000}
                />
                <TouchableOpacity
                  onPress={handleSend}
                  disabled={!messageText.trim()}
                  style={[styles.sendButton, !messageText.trim() && styles.sendButtonDisabled]}
                >
                  <Send size={18} color="#fff" />
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      </View>

      <Modal visible={modalType === 'new_direct'} transparent animationType="slide" onRequestClose={() => setModalType('none')}>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Chat direct</Text>
              <TouchableOpacity onPress={() => setModalType('none')}><X size={20} color="#6b7280" /></TouchableOpacity>
            </View>
            <Text style={styles.modalDesc}>Introdu codul unic al medicului pentru a-i trimite un mesaj direct.</Text>
            <View style={styles.searchRow}>
              <TextInput
                placeholder="Cod unic (ex: AB12CD34)"
                value={searchCode}
                onChangeText={(t) => { setSearchCode(t.toUpperCase()); setFoundUser(null); setSearchError(''); }}
                style={styles.modalInput}
                autoCapitalize="characters"
                maxLength={8}
              />
              <TouchableOpacity onPress={handleSearchByCode} style={styles.searchBtn} disabled={searchLoading}>
                {searchLoading ? <ActivityIndicator size="small" color="#fff" /> : <Search size={16} color="#fff" />}
              </TouchableOpacity>
            </View>
            {searchError ? <Text style={styles.errorText}>{searchError}</Text> : null}
            {foundUser && (
              <View style={styles.foundUser}>
                <View style={styles.foundUserAvatar}>
                  <Text style={styles.foundUserAvatarText}>{foundUser.full_name[0]}</Text>
                </View>
                <View style={styles.foundUserInfo}>
                  <Text style={styles.foundUserName}>{foundUser.full_name}</Text>
                  <Text style={styles.foundUserSpec}>{foundUser.specialization}</Text>
                </View>
                <TouchableOpacity
                  onPress={handleStartDirect}
                  style={styles.startChatBtn}
                  disabled={actionLoading}
                >
                  {actionLoading ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.startChatBtnText}>Deschide</Text>}
                </TouchableOpacity>
              </View>
            )}
            {actionError ? <Text style={styles.errorText}>{actionError}</Text> : null}
          </View>
        </View>
      </Modal>

      <Modal visible={modalType === 'new_group'} transparent animationType="slide" onRequestClose={() => setModalType('none')}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Grup nou</Text>
              <TouchableOpacity onPress={() => setModalType('none')}><X size={20} color="#6b7280" /></TouchableOpacity>
            </View>
            <TextInput
              placeholder="Numele grupului"
              value={groupName}
              onChangeText={setGroupName}
              style={styles.modalInput}
            />
            <Text style={styles.modalLabel}>Coduri membri (separate prin virgulă)</Text>
            <TextInput
              placeholder="AB12CD34, EF56GH78, ..."
              value={groupMemberCodes}
              onChangeText={setGroupMemberCodes}
              style={styles.modalInput}
              autoCapitalize="characters"
              multiline
            />
            <Text style={styles.modalHint}>Poți lăsa gol și adăuga membri mai târziu</Text>
            {actionError ? <Text style={styles.errorText}>{actionError}</Text> : null}
            <TouchableOpacity
              onPress={handleCreateGroup}
              style={[styles.actionBtn, actionLoading && styles.actionBtnDisabled]}
              disabled={actionLoading}
            >
              {actionLoading ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.actionBtnText}>Creează grupul</Text>}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={modalType === 'add_member'} transparent animationType="slide" onRequestClose={() => setModalType('none')}>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Adaugă membru</Text>
              <TouchableOpacity onPress={() => setModalType('none')}><X size={20} color="#6b7280" /></TouchableOpacity>
            </View>
            <Text style={styles.modalDesc}>Introdu codul unic al medicului pentru a-l adăuga în grup.</Text>
            <View style={styles.searchRow}>
              <TextInput
                placeholder="Cod unic (ex: AB12CD34)"
                value={searchCode}
                onChangeText={(t) => { setSearchCode(t.toUpperCase()); setActionError(''); }}
                style={styles.modalInput}
                autoCapitalize="characters"
                maxLength={8}
              />
            </View>
            {actionError ? <Text style={styles.errorText}>{actionError}</Text> : null}
            <TouchableOpacity
              onPress={handleAddMember}
              style={[styles.actionBtn, actionLoading && styles.actionBtnDisabled]}
              disabled={actionLoading}
            >
              {actionLoading ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.actionBtnText}>Adaugă</Text>}
            </TouchableOpacity>

            {selectedChat && (
              <View style={styles.membersList}>
                <Text style={styles.membersTitle}>Membri curenți</Text>
                {(selectedChat.members || []).map((m: any) => (
                  <View key={m.user_id} style={styles.memberRow}>
                    <View style={styles.memberAvatar}>
                      <Text style={styles.memberAvatarText}>{(m.profile?.full_name || 'M')[0]}</Text>
                    </View>
                    <View>
                      <Text style={styles.memberName}>{m.profile?.full_name || 'Medic'}</Text>
                      <Text style={styles.memberCode}>{m.profile?.user_code || ''}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>
      </Modal>

      <PaywallModal
        visible={paywallVisible}
        onClose={() => setPaywallVisible(false)}
        remaining={remaining}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#1f2937' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#eff6ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  limitBadge: {
    backgroundColor: '#fef3c7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#fcd34d',
  },
  limitBadgeText: { fontSize: 11, color: '#92400e', fontWeight: '600' },
  myCodeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#eff6ff',
    borderBottomWidth: 1,
    borderBottomColor: '#bfdbfe',
  },
  myCodeLabel: { fontSize: 12, color: '#3b82f6', fontWeight: '600' },
  myCode: { fontSize: 14, fontWeight: '800', color: '#1d4ed8', letterSpacing: 2 },
  myCodeHint: { fontSize: 10, color: '#93c5fd', flex: 1, textAlign: 'right' },
  body: { flex: 1, flexDirection: 'row' },
  chatsList: {
    width: 90,
    backgroundColor: '#fff',
    borderRightWidth: 1,
    borderRightColor: '#e5e7eb',
  },
  chatItem: {
    padding: 10,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
    gap: 4,
  },
  chatItemActive: { backgroundColor: '#e0f2fe' },
  chatAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#0284c7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chatAvatarGroup: { backgroundColor: '#0f766e' },
  chatAvatarText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  chatInfo: { alignItems: 'center', width: '100%' },
  chatName: { fontSize: 10, fontWeight: '600', color: '#374151', textAlign: 'center' },
  chatNameActive: { color: '#0284c7' },
  chatPreview: { fontSize: 9, color: '#9ca3af', textAlign: 'center' },
  chatType: { fontSize: 9, color: '#9ca3af' },
  emptyChats: { alignItems: 'center', paddingTop: 32, gap: 8, paddingHorizontal: 8 },
  emptyChatsText: { fontSize: 10, color: '#9ca3af', textAlign: 'center' },
  emptyNewBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  emptyNewBtnText: { fontSize: 11, color: '#0284c7', fontWeight: '600' },
  chatView: { flex: 1, flexDirection: 'column' },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  chatHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  chatHeaderAvatar: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: '#0284c7', alignItems: 'center', justifyContent: 'center',
  },
  chatHeaderAvatarGroup: { backgroundColor: '#0f766e' },
  chatHeaderAvatarText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  chatHeaderName: { fontSize: 14, fontWeight: '700', color: '#1f2937' },
  chatHeaderSub: { fontSize: 11, color: '#0284c7', fontWeight: '500' },
  chatSubtitle: { fontSize: 9, color: '#6b7280', marginTop: 1 },
  addMemberBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#eff6ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  noChatSelected: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 },
  noChatText: { fontSize: 14, color: '#9ca3af', fontWeight: '600' },
  noChatSubtext: { fontSize: 12, color: '#d1d5db' },
  loader: { flex: 1 },
  messagesList: { padding: 14, gap: 4, paddingBottom: 8 },
  messageRow: { flexDirection: 'column', marginBottom: 6, alignItems: 'flex-start' },
  messageRowOwn: { alignItems: 'flex-end' },
  messageAuthor: { fontSize: 10, color: '#9ca3af', marginBottom: 2, marginLeft: 4 },
  messageBubble: {
    maxWidth: '78%',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 16,
  },
  messageBubbleOwn: { backgroundColor: '#0284c7', borderBottomRightRadius: 4 },
  messageBubbleOther: { backgroundColor: '#e5e7eb', borderBottomLeftRadius: 4 },
  messageText: { fontSize: 14, color: '#1f2937', lineHeight: 19 },
  messageTextOwn: { color: '#fff' },
  inputRow: {
    flexDirection: 'row',
    paddingHorizontal: 10,
    paddingVertical: 9,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    gap: 8,
    alignItems: 'flex-end',
  },
  input: {
    flex: 1,
    paddingHorizontal: 13,
    paddingVertical: 8,
    backgroundColor: '#f3f4f6',
    borderRadius: 20,
    fontSize: 14,
    maxHeight: 100,
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#0284c7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: { backgroundColor: '#cbd5e1' },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  modal: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 40,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#1f2937' },
  modalDesc: { fontSize: 13, color: '#6b7280', lineHeight: 18 },
  modalLabel: { fontSize: 13, fontWeight: '600', color: '#374151' },
  modalHint: { fontSize: 11, color: '#9ca3af' },
  modalInput: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    backgroundColor: '#f9fafb',
    flex: 1,
  },
  searchRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  searchBtn: {
    width: 40,
    height: 42,
    borderRadius: 8,
    backgroundColor: '#0284c7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    backgroundColor: '#fee2e2',
    color: '#991b1b',
    padding: 9,
    borderRadius: 8,
    fontSize: 13,
  },
  foundUser: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0fdf4',
    borderRadius: 12,
    padding: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  foundUserAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#0284c7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  foundUserAvatarText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  foundUserInfo: { flex: 1 },
  foundUserName: { fontSize: 14, fontWeight: '700', color: '#1f2937' },
  foundUserSpec: { fontSize: 12, color: '#6b7280' },
  startChatBtn: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  startChatBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  actionBtn: {
    backgroundColor: '#0284c7',
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
  },
  actionBtnDisabled: { backgroundColor: '#cbd5e1' },
  actionBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  membersList: { borderTopWidth: 1, borderTopColor: '#f3f4f6', paddingTop: 12, gap: 8 },
  membersTitle: { fontSize: 13, fontWeight: '700', color: '#374151', marginBottom: 4 },
  memberRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  memberAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#0284c7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberAvatarText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  memberName: { fontSize: 13, fontWeight: '600', color: '#1f2937' },
  memberCode: { fontSize: 11, color: '#9ca3af', letterSpacing: 1 },
});
