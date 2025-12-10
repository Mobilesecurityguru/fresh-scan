import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface Household {
  id: string;
  name: string;
  invite_code: string | null; // Only visible to admins/owners
  created_by: string;
  created_at: string;
}

export interface HouseholdMember {
  id: string;
  household_id: string;
  user_id: string;
  role: 'owner' | 'admin' | 'member';
  joined_at: string;
  profile?: {
    display_name: string | null;
  };
}

export function useHousehold() {
  const { user } = useAuth();
  const [household, setHousehold] = useState<Household | null>(null);
  const [members, setMembers] = useState<HouseholdMember[]>([]);
  const [userRole, setUserRole] = useState<'owner' | 'admin' | 'member' | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchHousehold = useCallback(async () => {
    if (!user) {
      setHousehold(null);
      setMembers([]);
      setUserRole(null);
      setLoading(false);
      return;
    }

    try {
      // Get user's household membership
      const { data: memberData, error: memberError } = await supabase
        .from('household_members')
        .select('*, households(*)')
        .eq('user_id', user.id)
        .maybeSingle();

      if (memberError) throw memberError;

      if (memberData && memberData.households) {
        const householdData = memberData.households as unknown as Household;
        const role = memberData.role as 'owner' | 'admin' | 'member';
        setUserRole(role);

        // Fetch invite code securely (only admins/owners will get the actual code)
        let inviteCode: string | null = null;
        if (role === 'owner' || role === 'admin') {
          const { data: codeData } = await supabase
            .rpc('get_household_invite_code', { _household_id: householdData.id });
          inviteCode = codeData;
        }

        setHousehold({
          ...householdData,
          invite_code: inviteCode,
        });

        // Fetch all members
        const { data: membersData, error: membersError } = await supabase
          .from('household_members')
          .select('*')
          .eq('household_id', householdData.id);

        if (membersError) throw membersError;

        // Fetch profiles for members
        const memberIds = membersData?.map(m => m.user_id) || [];
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, display_name')
          .in('user_id', memberIds);

        const membersWithProfiles = (membersData || []).map(m => ({
          ...m,
          role: m.role as 'owner' | 'admin' | 'member',
          profile: profiles?.find(p => p.user_id === m.user_id) || null,
        }));

        setMembers(membersWithProfiles);
      } else {
        setHousehold(null);
        setMembers([]);
        setUserRole(null);
      }
    } catch (err) {
      console.error('Error fetching household:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchHousehold();
  }, [fetchHousehold]);

  const createHousehold = async (name: string) => {
    if (!user) return { error: 'Not authenticated' };

    const { data, error } = await supabase
      .from('households')
      .insert({ name, created_by: user.id })
      .select()
      .single();

    if (error) return { error: error.message };

    await fetchHousehold();
    return { data, error: null };
  };

  const joinHousehold = async (inviteCode: string) => {
    if (!user) return { error: 'Not authenticated' };

    // Use the secure RPC function to join with invite code validation
    const { data, error: joinError } = await supabase
      .rpc('join_household_with_invite_code', { _invite_code: inviteCode.toLowerCase() });

    if (joinError) {
      // Parse error message from the function
      if (joinError.message.includes('Invalid invite code')) {
        return { error: 'Invalid invite code' };
      }
      if (joinError.message.includes('Already a member')) {
        return { error: 'You are already a member of this household' };
      }
      return { error: joinError.message };
    }

    await fetchHousehold();
    return { error: null };
  };

  const leaveHousehold = async () => {
    if (!user || !household) return { error: 'Not in a household' };

    if (userRole === 'owner') {
      return { error: 'Owners cannot leave. Transfer ownership or delete the household.' };
    }

    const { error } = await supabase
      .from('household_members')
      .delete()
      .eq('household_id', household.id)
      .eq('user_id', user.id);

    if (error) return { error: error.message };

    await fetchHousehold();
    return { error: null };
  };

  const removeMember = async (memberId: string) => {
    if (!household) return { error: 'Not in a household' };

    const { error } = await supabase
      .from('household_members')
      .delete()
      .eq('id', memberId);

    if (error) return { error: error.message };

    await fetchHousehold();
    return { error: null };
  };

  const updateMemberRole = async (memberId: string, newRole: 'admin' | 'member') => {
    if (!household) return { error: 'Not in a household' };

    const { error } = await supabase
      .from('household_members')
      .update({ role: newRole })
      .eq('id', memberId);

    if (error) return { error: error.message };

    await fetchHousehold();
    return { error: null };
  };

  const deleteHousehold = async () => {
    if (!household || userRole !== 'owner') {
      return { error: 'Only owners can delete households' };
    }

    const { error } = await supabase
      .from('households')
      .delete()
      .eq('id', household.id);

    if (error) return { error: error.message };

    await fetchHousehold();
    return { error: null };
  };

  const regenerateInviteCode = async () => {
    if (!household || !['owner', 'admin'].includes(userRole || '')) {
      return { error: 'Not authorized' };
    }

    const newCode = Math.random().toString(36).substring(2, 10);
    const { error } = await supabase
      .from('households')
      .update({ invite_code: newCode })
      .eq('id', household.id);

    if (error) return { error: error.message };

    await fetchHousehold();
    return { error: null };
  };

  return {
    household,
    members,
    userRole,
    loading,
    createHousehold,
    joinHousehold,
    leaveHousehold,
    removeMember,
    updateMemberRole,
    deleteHousehold,
    regenerateInviteCode,
    refetch: fetchHousehold,
  };
}
