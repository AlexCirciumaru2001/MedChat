import { useState, useEffect } from 'react';
import { useSubscriptionStore } from '@/stores/subscriptionStore';

export function useActionGuard() {
  const fetchActionCount = useSubscriptionStore((s) => s.fetchActionCount);
  const canPerformAction = useSubscriptionStore((s) => s.canPerformAction);
  const getRemainingActions = useSubscriptionStore((s) => s.getRemainingActions);
  const [paywallVisible, setPaywallVisible] = useState(false);

  useEffect(() => {
    fetchActionCount();
  }, []);

  const guard = (action: () => Promise<void> | void) => {
    return async () => {
      await fetchActionCount();
      if (!canPerformAction()) {
        setPaywallVisible(true);
        return;
      }
      await action();
      await fetchActionCount();
      const remaining = getRemainingActions();
      if (remaining === 5 || remaining === 1) {
        setPaywallVisible(true);
      }
    };
  };

  return {
    paywallVisible,
    setPaywallVisible,
    remaining: getRemainingActions(),
    canPerformAction,
    guard,
  };
}
