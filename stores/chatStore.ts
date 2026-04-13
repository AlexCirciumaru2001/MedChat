import { create } from 'zustand';
import { supabase } from '@/services/supabase';

export interface Message {
  id: string;
  chat_id: string;
  author_id: string;
  content: string;
  created_at: string;
  author?: { full_name: string };
}

export interface ChatMember {
  user_id: string;
  profile?: { full_name: string; specialization: string; user_code: string };
}

export interface Chat {
  id: string;
  type: 'direct' | 'group';
  name?: string;
  hospital_id?: string;
  created_by?: string;
  created_at: string;
  last_message?: string;
  members?: ChatMember[];
}

interface ChatState {
  chats: Chat[];
  messages: Message[];
  selectedChatId: string | null;
  loading: boolean;
  error: string | null;
  fetchChats: () => Promise<void>;
  fetchMessages: (chatId: string) => Promise<void>;
  findUserByCode: (code: string) => Promise<{ id: string; full_name: string; specialization: string } | null>;
  startDirectChat: (targetUserId: string) => Promise<string>;
  createGroupChat: (name: string, memberCodes: string[]) => Promise<string>;
  addMemberByCode: (chatId: string, code: string) => Promise<void>;
  sendMessage: (chatId: string, content: string) => Promise<void>;
  setSelectedChat: (chatId: string | null) => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  chats: [],
  messages: [],
  selectedChatId: null,
  loading: false,
  error: null,

  fetchChats: async () => {
    set({ loading: true, error: null });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data: memberRows } = await supabase
        .from('chat_members')
        .select('chat_id')
        .eq('user_id', user.id);

      const chatIds = (memberRows || []).map((r: any) => r.chat_id);
      if (chatIds.length === 0) {
        set({ chats: [], loading: false });
        return;
      }

      const { data: chatsData } = await supabase
        .from('chats')
        .select('*')
        .in('id', chatIds)
        .order('created_at', { ascending: false });

      if (!chatsData) {
        set({ chats: [], loading: false });
        return;
      }

      const enrichedChats = await Promise.all(chatsData.map(async (chat: any) => {
        const { data: membersData } = await supabase
          .from('chat_members')
          .select('user_id')
          .eq('chat_id', chat.id);

        const memberUserIds = (membersData || []).map((m: any) => m.user_id);
        let members: ChatMember[] = [];

        if (memberUserIds.length > 0) {
          const { data: profilesData } = await supabase
            .from('profiles')
            .select('id, full_name, specialization, user_code')
            .in('id', memberUserIds);

          members = (membersData || []).map((m: any) => ({
            user_id: m.user_id,
            profile: (profilesData || []).find((p: any) => p.id === m.user_id) || undefined,
          }));
        }

        const { data: lastMsg } = await supabase
          .from('messages')
          .select('content')
          .eq('chat_id', chat.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        return {
          ...chat,
          members,
          last_message: lastMsg?.content || '',
        };
      }));

      set({ chats: enrichedChats, loading: false });
    } catch (error: any) {
      set({ error: error.message, loading: false });
    }
  },

  fetchMessages: async (chatId) => {
    set({ loading: true, error: null });
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('chat_id', chatId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      const msgs = data || [];
      if (msgs.length > 0) {
        const authorIds = [...new Set(msgs.map((m: any) => m.author_id))];
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('id, full_name')
          .in('id', authorIds);
        const profileMap: Record<string, any> = {};
        (profilesData || []).forEach((p: any) => { profileMap[p.id] = p; });
        const enriched = msgs.map((m: any) => ({ ...m, author: profileMap[m.author_id] || null }));
        set({ messages: enriched, loading: false });
      } else {
        set({ messages: [], loading: false });
      }
    } catch (error: any) {
      set({ error: error.message, loading: false });
    }
  },

  findUserByCode: async (code: string) => {
    try {
      const { data } = await supabase
        .from('profiles')
        .select('id, full_name, specialization, user_code')
        .eq('user_code', code.trim().toUpperCase())
        .maybeSingle();
      return data || null;
    } catch {
      return null;
    }
  },

  startDirectChat: async (targetUserId: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data: myChats } = await supabase
        .from('chat_members')
        .select('chat_id')
        .eq('user_id', user.id);

      const myIds = (myChats || []).map((r: any) => r.chat_id);

      if (myIds.length > 0) {
        const { data: targetChats } = await supabase
          .from('chat_members')
          .select('chat_id')
          .eq('user_id', targetUserId)
          .in('chat_id', myIds);

        if (targetChats && targetChats.length > 0) {
          const { data: directChat } = await supabase
            .from('chats')
            .select('id')
            .eq('type', 'direct')
            .in('id', targetChats.map((r: any) => r.chat_id))
            .maybeSingle();

          if (directChat) return directChat.id;
        }
      }

      const { data: newChat, error } = await supabase
        .from('chats')
        .insert({ type: 'direct', created_by: user.id })
        .select('id')
        .single();

      if (error) throw error;

      await supabase.from('chat_members').insert([
        { chat_id: newChat.id, user_id: user.id },
        { chat_id: newChat.id, user_id: targetUserId },
      ]);

      await get().fetchChats();
      return newChat.id;
    } catch (error: any) {
      set({ error: error.message });
      throw error;
    }
  },

  createGroupChat: async (name: string, memberCodes: string[]) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data: newChat, error } = await supabase
        .from('chats')
        .insert({ type: 'group', name, created_by: user.id })
        .select('id')
        .single();

      if (error) throw error;

      const memberInserts: { chat_id: string; user_id: string }[] = [
        { chat_id: newChat.id, user_id: user.id },
      ];

      for (const code of memberCodes) {
        if (!code.trim()) continue;
        const found = await get().findUserByCode(code);
        if (found && found.id !== user.id) {
          memberInserts.push({ chat_id: newChat.id, user_id: found.id });
        }
      }

      await supabase.from('chat_members').insert(memberInserts);
      await get().fetchChats();
      return newChat.id;
    } catch (error: any) {
      set({ error: error.message });
      throw error;
    }
  },

  addMemberByCode: async (chatId: string, code: string) => {
    try {
      const found = await get().findUserByCode(code);
      if (!found) throw new Error('Utilizator negăsit');

      const { data: existing } = await supabase
        .from('chat_members')
        .select('id')
        .eq('chat_id', chatId)
        .eq('user_id', found.id)
        .maybeSingle();

      if (existing) throw new Error('Utilizatorul este deja în grup');

      await supabase.from('chat_members').insert({ chat_id: chatId, user_id: found.id });
      await get().fetchChats();
    } catch (error: any) {
      set({ error: error.message });
      throw error;
    }
  },

  sendMessage: async (chatId, content) => {
    set({ loading: true, error: null });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase.from('messages').insert({
        chat_id: chatId,
        author_id: user.id,
        content,
      });

      if (error) throw error;

      await supabase.from('subscription_usage').insert({
        user_id: user.id,
        action_type: 'message',
      });

      await get().fetchMessages(chatId);
      set({ loading: false });
    } catch (error: any) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  setSelectedChat: (chatId) => set({ selectedChatId: chatId }),
}));
