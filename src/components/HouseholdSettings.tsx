import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { 
  Home, 
  Users, 
  Plus, 
  Copy, 
  RefreshCw, 
  LogOut, 
  Trash2,
  MoreVertical,
  Shield,
  User,
  Crown,
  Loader2,
} from 'lucide-react';
import { useHousehold } from '@/hooks/useHousehold';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

export function HouseholdSettings() {
  const { user } = useAuth();
  const { 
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
  } = useHousehold();

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [joinDialogOpen, setJoinDialogOpen] = useState(false);
  const [householdName, setHouseholdName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!user) return null;

  const handleCreate = async () => {
    if (!householdName.trim()) {
      toast.error('Please enter a household name');
      return;
    }

    setIsSubmitting(true);
    const { error } = await createHousehold(householdName.trim());
    setIsSubmitting(false);

    if (error) {
      toast.error(error);
    } else {
      toast.success('Household created!');
      setCreateDialogOpen(false);
      setHouseholdName('');
    }
  };

  const handleJoin = async () => {
    if (!inviteCode.trim()) {
      toast.error('Please enter an invite code');
      return;
    }

    setIsSubmitting(true);
    const { error } = await joinHousehold(inviteCode.trim());
    setIsSubmitting(false);

    if (error) {
      toast.error(error);
    } else {
      toast.success('Joined household!');
      setJoinDialogOpen(false);
      setInviteCode('');
    }
  };

  const handleCopyCode = () => {
    if (household?.invite_code) {
      navigator.clipboard.writeText(household.invite_code);
      toast.success('Invite code copied!');
    }
  };

  const handleRegenerateCode = async () => {
    const { error } = await regenerateInviteCode();
    if (error) {
      toast.error(error);
    } else {
      toast.success('New invite code generated');
    }
  };

  const handleLeave = async () => {
    const { error } = await leaveHousehold();
    if (error) {
      toast.error(error);
    } else {
      toast.success('Left household');
    }
  };

  const handleDelete = async () => {
    const { error } = await deleteHousehold();
    if (error) {
      toast.error(error);
    } else {
      toast.success('Household deleted');
    }
  };

  const handleRemoveMember = async (memberId: string, memberName: string) => {
    const { error } = await removeMember(memberId);
    if (error) {
      toast.error(error);
    } else {
      toast.success(`Removed ${memberName}`);
    }
  };

  const handleRoleChange = async (memberId: string, newRole: 'admin' | 'member') => {
    const { error } = await updateMemberRole(memberId, newRole);
    if (error) {
      toast.error(error);
    } else {
      toast.success('Role updated');
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'owner': return <Crown className="w-3 h-3" />;
      case 'admin': return <Shield className="w-3 h-3" />;
      default: return <User className="w-3 h-3" />;
    }
  };

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case 'owner': return 'default';
      case 'admin': return 'secondary';
      default: return 'outline';
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8 flex justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  // No household - show create/join options
  if (!household) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Home className="h-5 w-5 text-primary" />
            Household Sharing
          </CardTitle>
          <CardDescription>
            Create or join a household to share your food inventory with family members
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="h-auto py-4 flex flex-col gap-2">
                  <Plus className="h-5 w-5" />
                  <span>Create Household</span>
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create a Household</DialogTitle>
                  <DialogDescription>
                    Create a new household to share your inventory with family members.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Household Name</Label>
                    <Input
                      id="name"
                      placeholder="e.g., The Smith Family"
                      value={householdName}
                      onChange={(e) => setHouseholdName(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                    />
                  </div>
                  <Button 
                    onClick={handleCreate} 
                    disabled={isSubmitting}
                    className="w-full"
                  >
                    {isSubmitting && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                    Create Household
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            <Dialog open={joinDialogOpen} onOpenChange={setJoinDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="h-auto py-4 flex flex-col gap-2">
                  <Users className="h-5 w-5" />
                  <span>Join Household</span>
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Join a Household</DialogTitle>
                  <DialogDescription>
                    Enter the invite code shared by your family member.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label htmlFor="code">Invite Code</Label>
                    <Input
                      id="code"
                      placeholder="Enter 8-character code"
                      value={inviteCode}
                      onChange={(e) => setInviteCode(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
                    />
                  </div>
                  <Button 
                    onClick={handleJoin} 
                    disabled={isSubmitting}
                    className="w-full"
                  >
                    {isSubmitting && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                    Join Household
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Has household - show details
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Home className="h-5 w-5 text-primary" />
              {household.name}
            </CardTitle>
            <CardDescription>
              {members.length} member{members.length !== 1 ? 's' : ''} • You are {userRole === 'owner' ? 'the owner' : userRole === 'admin' ? 'an admin' : 'a member'}
            </CardDescription>
          </div>
          <Badge variant={getRoleBadgeVariant(userRole || 'member')} className="gap-1">
            {getRoleIcon(userRole || 'member')}
            {userRole}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Invite Code Section */}
        {(userRole === 'owner' || userRole === 'admin') && (
          <div className="p-4 bg-muted/50 rounded-lg space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium">Invite Code</Label>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={handleCopyCode}>
                  <Copy className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="sm" onClick={handleRegenerateCode}>
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="font-mono text-lg tracking-wider text-center py-2 bg-background rounded border">
              {household.invite_code}
            </div>
            <p className="text-xs text-muted-foreground text-center">
              Share this code with family members to invite them
            </p>
          </div>
        )}

        {/* Members List */}
        <div className="space-y-3">
          <Label className="text-sm font-medium">Members</Label>
          <div className="space-y-2">
            {members.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between p-3 bg-background/50 rounded-lg border border-border/50"
              >
                <div className="flex items-center gap-3">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="text-xs">
                      {(member.profile?.display_name || 'U').charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-medium">
                      {member.profile?.display_name || 'Unknown User'}
                      {member.user_id === user.id && (
                        <span className="text-muted-foreground ml-1">(you)</span>
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={getRoleBadgeVariant(member.role)} className="gap-1">
                    {getRoleIcon(member.role)}
                    {member.role}
                  </Badge>
                  
                  {/* Actions for admins/owners on other members */}
                  {(userRole === 'owner' || userRole === 'admin') && 
                   member.user_id !== user.id && 
                   member.role !== 'owner' && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {member.role === 'member' && userRole === 'owner' && (
                          <DropdownMenuItem onClick={() => handleRoleChange(member.id, 'admin')}>
                            <Shield className="h-4 w-4 mr-2" />
                            Make Admin
                          </DropdownMenuItem>
                        )}
                        {member.role === 'admin' && userRole === 'owner' && (
                          <DropdownMenuItem onClick={() => handleRoleChange(member.id, 'member')}>
                            <User className="h-4 w-4 mr-2" />
                            Remove Admin
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem 
                          className="text-destructive"
                          onClick={() => handleRemoveMember(member.id, member.profile?.display_name || 'member')}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Remove
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Leave/Delete Actions */}
        <div className="pt-4 border-t border-border/50 flex gap-2">
          {userRole !== 'owner' && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="flex-1 text-destructive hover:text-destructive">
                  <LogOut className="h-4 w-4 mr-2" />
                  Leave Household
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Leave Household?</AlertDialogTitle>
                  <AlertDialogDescription>
                    You will no longer have access to the shared inventory. You can rejoin later with an invite code.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleLeave}>Leave</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}

          {userRole === 'owner' && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="flex-1 text-destructive hover:text-destructive">
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Household
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Household?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete the household and remove all members. Shared inventory items will become personal items for their original owners.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
