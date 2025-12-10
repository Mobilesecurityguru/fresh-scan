import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

const FREE_DAILY_AI_LIMIT = 3;
const PREMIUM_CHECKOUT_URL = 'https://www.mobilesecurityguru.ai/offers/sLTzxagF/checkout';

interface UsageData {
  isPremium: boolean;
  dailyAiUsage: number;
  remainingAiUses: number;
  canUseAiFeature: boolean;
  loading: boolean;
}

export function usePremium() {
  const { user } = useAuth();
  const [usageData, setUsageData] = useState<UsageData>({
    isPremium: false,
    dailyAiUsage: 0,
    remainingAiUses: FREE_DAILY_AI_LIMIT,
    canUseAiFeature: true,
    loading: true,
  });

  const fetchUsageData = useCallback(async () => {
    if (!user) {
      setUsageData({
        isPremium: false,
        dailyAiUsage: 0,
        remainingAiUses: FREE_DAILY_AI_LIMIT,
        canUseAiFeature: true,
        loading: false,
      });
      return;
    }

    try {
      // Fetch subscription status
      const { data: subscription } = await supabase
        .from('user_subscriptions')
        .select('is_premium')
        .eq('user_id', user.id)
        .single();

      const isPremium = subscription?.is_premium ?? false;

      // Fetch today's usage
      const today = new Date().toISOString().split('T')[0];
      const { data: usage } = await supabase
        .from('daily_usage')
        .select('ai_feature_count')
        .eq('user_id', user.id)
        .eq('usage_date', today)
        .single();

      const dailyAiUsage = usage?.ai_feature_count ?? 0;
      const remainingAiUses = isPremium ? Infinity : Math.max(0, FREE_DAILY_AI_LIMIT - dailyAiUsage);
      const canUseAiFeature = isPremium || dailyAiUsage < FREE_DAILY_AI_LIMIT;

      setUsageData({
        isPremium,
        dailyAiUsage,
        remainingAiUses,
        canUseAiFeature,
        loading: false,
      });
    } catch (error) {
      console.error('Error fetching usage data:', error);
      setUsageData(prev => ({ ...prev, loading: false }));
    }
  }, [user]);

  useEffect(() => {
    fetchUsageData();
  }, [fetchUsageData]);

  const incrementAiUsage = useCallback(async (): Promise<boolean> => {
    if (!user) return false;

    // Premium users have unlimited usage
    if (usageData.isPremium) return true;

    // Check if user can use AI feature
    if (!usageData.canUseAiFeature) return false;

    const today = new Date().toISOString().split('T')[0];

    try {
      // Try to upsert the usage record
      const { data: existing } = await supabase
        .from('daily_usage')
        .select('id, ai_feature_count')
        .eq('user_id', user.id)
        .eq('usage_date', today)
        .single();

      if (existing) {
        // Update existing record
        const newCount = existing.ai_feature_count + 1;
        await supabase
          .from('daily_usage')
          .update({ ai_feature_count: newCount })
          .eq('id', existing.id);

        setUsageData(prev => ({
          ...prev,
          dailyAiUsage: newCount,
          remainingAiUses: Math.max(0, FREE_DAILY_AI_LIMIT - newCount),
          canUseAiFeature: newCount < FREE_DAILY_AI_LIMIT,
        }));
      } else {
        // Insert new record
        await supabase
          .from('daily_usage')
          .insert({
            user_id: user.id,
            usage_date: today,
            ai_feature_count: 1,
          });

        setUsageData(prev => ({
          ...prev,
          dailyAiUsage: 1,
          remainingAiUses: FREE_DAILY_AI_LIMIT - 1,
          canUseAiFeature: true,
        }));
      }

      return true;
    } catch (error) {
      console.error('Error incrementing usage:', error);
      return false;
    }
  }, [user, usageData.isPremium, usageData.canUseAiFeature]);

  const openPremiumCheckout = useCallback(() => {
    window.open(PREMIUM_CHECKOUT_URL, '_blank');
  }, []);

  return {
    ...usageData,
    incrementAiUsage,
    openPremiumCheckout,
    refreshUsage: fetchUsageData,
    FREE_DAILY_AI_LIMIT,
  };
}
