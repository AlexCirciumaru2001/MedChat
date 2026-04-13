import { create } from 'zustand';
import { supabase } from '@/services/supabase';

interface SubscriptionState {
  actionCount: number;
  actionLimit: number;
  isPremium: boolean;
  loading: boolean;
  error: string | null;
  fetchActionCount: () => Promise<void>;
  canPerformAction: () => boolean;
  getRemainingActions: () => number;
  showPaymentPrompt: () => boolean;
}

export const useSubscriptionStore = create<SubscriptionState>((set, get) => ({
  actionCount: 0,
  actionLimit: 50,
  isPremium: false,
  loading: false,
  error: null,

  fetchActionCount: async () => {
    set({ loading: true, error: null });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        set({ actionCount: 0, loading: false });
        return;
      }

      const { data, error } = await supabase
        .from('subscription_usage')
        .select('*', { count: 'exact' })
        .eq('user_id', user.id);

      if (error) throw error;
      set({ actionCount: data?.length || 0, loading: false });
    } catch (error: any) {
      set({ error: error.message, loading: false });
    }
  },

  canPerformAction: () => {
    const { actionCount, actionLimit, isPremium } = get();
    return isPremium || actionCount < actionLimit;
  },

  getRemainingActions: () => {
    const { actionCount, actionLimit } = get();
    return Math.max(0, actionLimit - actionCount);
  },

  showPaymentPrompt: () => {
    const { actionCount, actionLimit } = get();
    return actionCount >= actionLimit;
  },
}));
