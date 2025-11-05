import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { useUserInvitation } from '@/hooks/useUserInvitation';
import { UserIcon, MailIcon, ClockIcon, CheckCircleIcon, AlertCircleIcon } from 'lucide-react';

export interface PendingUser {
  id: string;
  email: string;
  title: string;
  firstName: string;
  lastName: string;
  councilName: string;
  designation: string;
  invitationStatus: string;
}

interface InviteUsersDialogProps {
  isOpen: boolean;
  onClose: () => void;
  pendingUsers: PendingUser[];
  onInvitationComplete?: () => void;
}

export function InviteUsersDialog({
  isOpen,
  onClose,
  pendingUsers,
  onInvitationComplete,
}: InviteUsersDialogProps) {
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [invitationMode, setInvitationMode] = useState<'individual' | 'bulk'>('bulk');
  const [completedInvitations, setCompletedInvitations] = useState<any[]>([]);

  const { inviteBulk, isInviting, progress, error, clearError } = useUserInvitation();

  // Reset state when dialog opens
  useEffect(() => {
    if (isOpen) {
      setSelectedUserIds([]);
      setInvitationMode('bulk');
      setCompletedInvitations([]);
      clearError();
    }
  }, [isOpen, clearError]);

  const handleSelectAll = () => {
    if (selectedUserIds.length === pendingUsers.length) {
      setSelectedUserIds([]);
    } else {
      setSelectedUserIds(pendingUsers.map(user => user.id));
    }
  };

  const handleSelectUser = (userId: string) => {
    setSelectedUserIds(prev =>
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const handleInviteSelected = async () => {
    if (selectedUserIds.length === 0) return;

    clearError();

    try {
      console.log(`📤 Inviting ${selectedUserIds.length} users...`);
      const result = await inviteBulk(selectedUserIds, {
        skipEmail: false, // In production, set to false
      });

      if (result.success) {
        setCompletedInvitations(result.invited);
        console.log(`✅ Successfully invited ${result.invited.length} users`);

        // Refresh the parent component
        if (onInvitationComplete) {
          onInvitationComplete();
        }
      } else {
        console.error('❌ Some invitations failed:', result.errors);
      }
    } catch (err) {
      console.error('❌ Invitation error:', err);
    }
  };

  const handleClose = () => {
    if (!isInviting) {
      onClose();
    }
  };

  const selectedUsers = pendingUsers.filter(user => selectedUserIds.includes(user.id));

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MailIcon className="h-5 w-5" />
            Invite Users to Join Faces
          </DialogTitle>
          <DialogDescription>
            Select users to send invitation emails. They will receive a magic link to set their password and join the system.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          {/* Progress Bar (when inviting) */}
          {isInviting && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Sending invitations...</span>
                <span>{progress.current} / {progress.total}</span>
              </div>
              <Progress value={progress.percentage} className="w-full" />
            </div>
          )}

          {/* Error Alert */}
          {error && (
            <Alert variant="destructive">
              <AlertCircleIcon className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Success Summary */}
          {completedInvitations.length > 0 && (
            <Alert>
              <CheckCircleIcon className="h-4 w-4" />
              <AlertDescription>
                Successfully invited {completedInvitations.length} user{completedInvitations.length !== 1 ? 's' : ''}.
                They will receive invitation emails with magic links to complete registration.
              </AlertDescription>
            </Alert>
          )}

          {/* User Selection */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={selectedUserIds.length === pendingUsers.length && pendingUsers.length > 0}
                  onCheckedChange={handleSelectAll}
                />
                <span className="font-medium">
                  Select All ({pendingUsers.length} users)
                </span>
              </div>
              <Badge variant="secondary">
                {selectedUserIds.length} selected
              </Badge>
            </div>

            <ScrollArea className="h-64 border rounded-md p-4">
              <div className="space-y-3">
                {pendingUsers.map((user, index) => (
                  <div key={user.id}>
                    <div className="flex items-center gap-3 p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors">
                      <Checkbox
                        checked={selectedUserIds.includes(user.id)}
                        onCheckedChange={() => handleSelectUser(user.id)}
                      />

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <UserIcon className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">
                            {user.title} {user.firstName} {user.lastName}
                          </span>
                          <Badge variant="outline" className="text-xs">
                            {user.designation}
                          </Badge>
                        </div>

                        <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <MailIcon className="h-3 w-3" />
                            {user.email}
                          </span>
                          <span>{user.councilName}</span>
                        </div>
                      </div>

                      <Badge
                        variant={user.invitationStatus === 'pending' ? 'secondary' : 'default'}
                        className="flex items-center gap-1"
                      >
                        {user.invitationStatus === 'pending' ? (
                          <ClockIcon className="h-3 w-3" />
                        ) : (
                          <CheckCircleIcon className="h-3 w-3" />
                        )}
                        {user.invitationStatus === 'pending' ? 'Ready to invite' : 'Invited'}
                      </Badge>
                    </div>

                    {index < pendingUsers.length - 1 && <Separator className="my-2" />}
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>

          {/* Selection Summary */}
          {selectedUsers.length > 0 && (
            <div className="p-4 bg-muted rounded-lg">
              <h4 className="font-medium mb-2">Selected Users ({selectedUsers.length})</h4>
              <div className="text-sm text-muted-foreground">
                {selectedUsers.map(user => (
                  <div key={user.id} className="flex justify-between items-center py-1">
                    <span>{user.title} {user.firstName} {user.lastName}</span>
                    <span className="text-xs">{user.email}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={isInviting}
          >
            {completedInvitations.length > 0 ? 'Close' : 'Cancel'}
          </Button>

          {selectedUserIds.length > 0 && completedInvitations.length === 0 && (
            <Button
              onClick={handleInviteSelected}
              disabled={isInviting}
              className="flex items-center gap-2"
            >
              <MailIcon className="h-4 w-4" />
              {isInviting ? 'Sending...' : `Invite ${selectedUserIds.length} User${selectedUserIds.length !== 1 ? 's' : ''}`}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
