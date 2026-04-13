import { create } from 'zustand';
import { supabase } from '@/services/supabase';

export interface Comment {
  id: string;
  post_id: string;
  author_id: string;
  content: string;
  created_at: string;
  author?: {
    full_name: string;
    specialization: string;
  };
}

export interface Post {
  id: string;
  author_id: string;
  title: string;
  content: string;
  specialization: string;
  hospital_id: string | null;
  is_global: boolean;
  created_at: string;
  author?: {
    full_name: string;
    specialization: string;
  };
  comments?: Comment[];
  comments_count?: number;
}

interface FeedState {
  globalPosts: Post[];
  hospitalPosts: Post[];
  selectedHospitalId: string | null;
  loading: boolean;
  error: string | null;
  fetchGlobalPosts: (specialization?: string) => Promise<void>;
  fetchHospitalPosts: (hospitalId: string) => Promise<void>;
  fetchPostComments: (postId: string) => Promise<Comment[]>;
  createPost: (title: string, content: string, specialization: string, hospitalId?: string | null, isGlobal?: boolean) => Promise<void>;
  editPost: (postId: string, title: string, content: string) => Promise<void>;
  addComment: (postId: string, content: string) => Promise<void>;
  editComment: (commentId: string, content: string) => Promise<void>;
  deleteComment: (commentId: string) => Promise<void>;
  deletePost: (postId: string) => Promise<void>;
  setSelectedHospital: (hospitalId: string | null) => void;
}

export const useFeedStore = create<FeedState>((set, get) => ({
  globalPosts: [],
  hospitalPosts: [],
  selectedHospitalId: null,
  loading: false,
  error: null,

  fetchGlobalPosts: async (specialization?: string) => {
    set({ loading: true, error: null });
    try {
      let query = supabase
        .from('posts')
        .select('*, comments(count)')
        .eq('is_global', true);

      if (specialization) {
        query = query.eq('specialization', specialization);
      }

      const { data, error } = await query.order('created_at', { ascending: false });
      if (error) throw error;
      set({ globalPosts: data || [], loading: false });
    } catch (error: any) {
      set({ error: error.message, loading: false });
    }
  },

  fetchHospitalPosts: async (hospitalId: string) => {
    set({ loading: true, error: null });
    try {
      const { data, error } = await supabase
        .from('posts')
        .select('*, comments(count)')
        .eq('hospital_id', hospitalId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      set({ hospitalPosts: data || [], selectedHospitalId: hospitalId, loading: false });
    } catch (error: any) {
      set({ error: error.message, loading: false });
    }
  },

  fetchPostComments: async (postId: string): Promise<Comment[]> => {
    try {
      const { data: commentsData, error } = await supabase
        .from('comments')
        .select('*')
        .eq('post_id', postId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      const comments = commentsData || [];
      if (comments.length === 0) return [];

      const authorIds = [...new Set(comments.map((c: any) => c.author_id))];
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, full_name, specialization')
        .in('id', authorIds);

      const profileMap: Record<string, any> = {};
      (profilesData || []).forEach((p: any) => { profileMap[p.id] = p; });

      return comments.map((c: any) => ({
        ...c,
        author: profileMap[c.author_id] || null,
      }));
    } catch {
      return [];
    }
  },

  createPost: async (title, content, specialization, hospitalId = null, isGlobal = true) => {
    set({ loading: true, error: null });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase.from('posts').insert({
        author_id: user.id,
        title,
        content,
        specialization,
        hospital_id: hospitalId,
        is_global: isGlobal,
      });

      if (error) throw error;

      await supabase.from('subscription_usage').insert({
        user_id: user.id,
        action_type: 'post',
      });

      await get().fetchGlobalPosts();
      if (hospitalId && get().selectedHospitalId === hospitalId) {
        await get().fetchHospitalPosts(hospitalId);
      }
      set({ loading: false });
    } catch (error: any) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  editPost: async (postId, title, content) => {
    try {
      const { error } = await supabase
        .from('posts')
        .update({ title, content })
        .eq('id', postId);
      if (error) throw error;
      await get().fetchGlobalPosts();
    } catch (error: any) {
      set({ error: error.message });
      throw error;
    }
  },

  addComment: async (postId, content) => {
    set({ loading: true, error: null });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase.from('comments').insert({
        post_id: postId,
        author_id: user.id,
        content,
      });

      if (error) throw error;

      await supabase.from('subscription_usage').insert({
        user_id: user.id,
        action_type: 'comment',
      });

      set({ loading: false });
    } catch (error: any) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  editComment: async (commentId, content) => {
    try {
      const { error } = await supabase
        .from('comments')
        .update({ content })
        .eq('id', commentId);
      if (error) throw error;
    } catch (error: any) {
      set({ error: error.message });
      throw error;
    }
  },

  deleteComment: async (commentId) => {
    try {
      const { error } = await supabase.from('comments').delete().eq('id', commentId);
      if (error) throw error;
    } catch (error: any) {
      set({ error: error.message });
      throw error;
    }
  },

  deletePost: async (postId) => {
    set({ loading: true, error: null });
    try {
      const { error } = await supabase.from('posts').delete().eq('id', postId);
      if (error) throw error;
      await get().fetchGlobalPosts();
      set({ loading: false });
    } catch (error: any) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  setSelectedHospital: (hospitalId) => set({ selectedHospitalId: hospitalId }),
}));
