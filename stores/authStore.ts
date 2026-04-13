import { create } from 'zustand';
import { supabase } from '@/services/supabase';
import { Session } from '@supabase/supabase-js';

interface AuthState {
  session: Session | null;
  user: any;
  profile: any;
  loading: boolean;
  error: string | null;
  setSession: (session: Session | null) => void;
  signUp: (email: string, password: string, fullName: string, specialization: string, hospitalId: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<any>;
  signOut: () => Promise<void>;
  fetchProfile: () => Promise<void>;
  uploadVerificationDocument: (file: any, documentType: string) => Promise<void>;
  getVerificationStatus: () => Promise<string>;
  isVerified: () => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  user: null,
  profile: null,
  loading: false,
  error: null,

  setSession: (session) => set({ session }),

  signUp: async (email, password, fullName, specialization, hospitalId) => {
    set({ loading: true, error: null });
    try {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;
      if (data.user) {
        await supabase.from('profiles').insert({
          id: data.user.id,
          email,
          full_name: fullName,
          specialization,
          hospital_id: hospitalId || null,
          verification_status: 'unverified',
          role: 'user',
        });
      }
      set({ session: data.session, user: data.user, loading: false });
    } catch (error: any) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  signIn: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      set({ session: data.session, user: data.user, loading: false });
      await get().fetchProfile();
      return get().profile;
    } catch (error: any) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  signOut: async () => {
    set({ loading: true, error: null });
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      set({ session: null, user: null, profile: null, loading: false });
    } catch (error: any) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  fetchProfile: async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle();
        set({ profile });
      }
    } catch (error: any) {
      set({ error: error.message });
    }
  },

  uploadVerificationDocument: async (file: any, documentType: string) => {
    set({ loading: true, error: null });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Utilizator negăsit');

      const fileName = `${user.id}/${Date.now()}-${file.name || 'document'}`;
      const { data, error: uploadError } = await supabase.storage
        .from('verification-docs')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('verification-docs')
        .getPublicUrl(data.path);

      await supabase.from('verification_documents').insert({
        user_id: user.id,
        document_url: publicUrl,
        document_type: documentType,
        status: 'pending',
      });

      await supabase.from('profiles').update({ verification_status: 'pending' }).eq('id', user.id);
      await get().fetchProfile();
      set({ loading: false });
    } catch (error: any) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  getVerificationStatus: async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return 'unverified';
      const { data: profile } = await supabase
        .from('profiles')
        .select('verification_status')
        .eq('id', user.id)
        .maybeSingle();
      return profile?.verification_status || 'unverified';
    } catch {
      return 'unverified';
    }
  },

  isVerified: () => {
    const { profile } = get();
    return profile?.verification_status === 'approved';
  },
}));
