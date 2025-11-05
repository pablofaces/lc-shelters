import React, { useState, useMemo } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { InviteUsersDialog } from './InviteUsersDialog';
import { useUserInvitation } from '@/hooks/useUserInvitation';
import {
  UserIcon,
  MailIcon,
  MoreHorizontalIcon,
  SearchIcon,
  FilterIcon,
  CheckCircleIcon,
  ClockIcon,
  AlertCircleIcon,
  XCircleIcon,
} from 'lucide-react';

export interface UserTableData {
  id: string;
  email: string;
  title: string;
  firstName: string;
  lastName: string;
  councilName: string;
  designation: string;
  role: string;
  invitationStatus: 'pending' | 'invited' | 'accepted' | 'expired' | 'cancelled';
  invitationSentAt?: string;
  invitationExpiresAt?: string;
  registrationCompletedAt?: string;
  active: boolean;
}

interface AllUsersTableProps {
  users: UserTableData[];
  isLoading?: boolean;
  onInvitationComplete?: () => void;
}

export function AllUsersTable({ users, isLoading, onInvitationComplete }: AllUsersTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);

  const { inviteUser, isInviting } = useUserInvitation();

  // Filter users based on search and status
  const filteredUsers = useMemo(() => {
    return users.filter(user => {
      const matchesSearch =
        user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        `${user.firstName} ${user.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.councilName.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = statusFilter === 'all' || user.invitationStatus === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [users, searchTerm, statusFilter]);

  const handleSelectAll = () => {
    if (selectedUserIds.length === filteredUsers.length) {
      setSelectedUserIds([]);
    } else {
      setSelectedUserIds(filteredUsers.map(user => user.id));
    }
  };

  const handleSelectUser = (userId: string) => {
    setSelectedUserIds(prev =>
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const handleInviteSelected = () => {
    const selectedUsers = filteredUsers.filter(user => selectedUserIds.includes(user.id));
    const pendingUsers = selectedUsers.filter(user => user.invitationStatus === 'pending');

    if (pendingUsers.length > 0) {
      setInviteDialogOpen(true);
    }
  };

  const handleIndividualInvite = async (userId: string) => {
    const user = users.find(u => u.id === userId);
    if (!user || user.invitationStatus !== 'pending') return;

    await inviteUser(userId);
    if (onInvitationComplete) {
      onInvitationComplete();
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return (
          <Badge variant="secondary" className="flex items-center gap-1">
            <ClockIcon className="h-3 w-3" />
            Ready to Invite
          </Badge>
        );
      case 'invited':
        return (
          <Badge variant="default" className="flex items-center gap-1">
            <MailIcon className="h-3 w-3" />
            Invited
          </Badge>
        );
      case 'accepted':
        return (
          <Badge variant="default" className="flex items-center gap-1 bg-green-100 text-green-800">
            <CheckCircleIcon className="h-3 w-3" />
            Registered
          </Badge>
        );
      case 'expired':
        return (
          <Badge variant="destructive" className="flex items-center gap-1">
            <AlertCircleIcon className="h-3 w-3" />
            Expired
          </Badge>
        );
      case 'cancelled':
        return (
          <Badge variant="outline" className="flex items-center gap-1">
            <XCircleIcon className="h-3 w-3" />
            Cancelled
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const pendingUsers = filteredUsers.filter(user => user.invitationStatus === 'pending');
  const hasPendingUsers = pendingUsers.length > 0;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading users...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-4">
        {/* Bulk Actions Bar */}
        {selectedUserIds.length > 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Badge variant="default" className="bg-blue-600">
                {selectedUserIds.length} selected
              </Badge>
              <span className="text-sm text-muted-foreground">
                {selectedUserIds.length === 1 ? '1 user' : `${selectedUserIds.length} users`} selected
              </span>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedUserIds([])}
              >
                Clear Selection
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={handleInviteSelected}
                disabled={!filteredUsers.some(u => selectedUserIds.includes(u.id) && u.invitationStatus === 'pending')}
              >
                <MailIcon className="h-4 w-4 mr-2" />
                Invite Selected
              </Button>
            </div>
          </div>
        )}

        {/* Filters and Actions */}
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-4 flex-1">
            {/* Search */}
            <div className="relative flex-1 max-w-sm">
              <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Status Filter */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="flex items-center gap-2">
                  <FilterIcon className="h-4 w-4" />
                  Status: {statusFilter === 'all' ? 'All' : statusFilter}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => setStatusFilter('all')}>
                  All Statuses
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setStatusFilter('pending')}>
                  Ready to Invite
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setStatusFilter('invited')}>
                  Invited
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setStatusFilter('accepted')}>
                  Registered
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setStatusFilter('expired')}>
                  Expired
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Bulk Actions */}
          {hasPendingUsers && (
            <div className="flex gap-2">
              <Button
                onClick={handleInviteSelected}
                disabled={selectedUserIds.length === 0}
                className="flex items-center gap-2"
              >
                <MailIcon className="h-4 w-4" />
                Invite Selected ({selectedUserIds.length})
              </Button>
            </div>
          )}
        </div>

        {/* Results Summary */}
        <div className="text-sm text-muted-foreground">
          Showing {filteredUsers.length} of {users.length} users
        </div>

        {/* Table */}
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                {hasPendingUsers && (
                  <TableHead className="w-12">
                    <Checkbox
                      checked={selectedUserIds.length === filteredUsers.length && filteredUsers.length > 0}
                      onCheckedChange={handleSelectAll}
                    />
                  </TableHead>
                )}
                <TableHead>User</TableHead>
                <TableHead>Organization</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Invited</TableHead>
                <TableHead>Registered</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={hasPendingUsers ? 8 : 7}
                    className="text-center py-12 text-muted-foreground"
                  >
                    {searchTerm || statusFilter !== 'all'
                      ? 'No users match your filters'
                      : 'No users found'
                    }
                  </TableCell>
                </TableRow>
              ) : (
                filteredUsers.map((user) => (
                  <TableRow key={user.id}>
                    {hasPendingUsers && (
                      <TableCell>
                        {user.invitationStatus === 'pending' && (
                          <Checkbox
                            checked={selectedUserIds.includes(user.id)}
                            onCheckedChange={() => handleSelectUser(user.id)}
                          />
                        )}
                      </TableCell>
                    )}
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100">
                          <UserIcon className="h-4 w-4 text-blue-600" />
                        </div>
                        <div>
                          <div className="font-medium">
                            {user.title} {user.firstName} {user.lastName}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {user.email}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{user.councilName}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{user.role.replace(/_/g, ' ')}</Badge>
                    </TableCell>
                    <TableCell>{getStatusBadge(user.invitationStatus)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(user.invitationSentAt)}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(user.registrationCompletedAt)}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <MoreHorizontalIcon className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {user.invitationStatus === 'pending' && (
                            <DropdownMenuItem
                              onClick={() => handleIndividualInvite(user.id)}
                              disabled={isInviting}
                            >
                              <MailIcon className="h-4 w-4 mr-2" />
                              Send Invitation
                            </DropdownMenuItem>
                          )}
                          {user.invitationStatus === 'invited' && (
                            <>
                              <DropdownMenuItem>
                                <MailIcon className="h-4 w-4 mr-2" />
                                Resend Invitation
                              </DropdownMenuItem>
                              <DropdownMenuItem className="text-red-600">
                                <XCircleIcon className="h-4 w-4 mr-2" />
                                Cancel Invitation
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Invite Dialog */}
      <InviteUsersDialog
        isOpen={inviteDialogOpen}
        onClose={() => setInviteDialogOpen(false)}
        pendingUsers={pendingUsers.filter(user => selectedUserIds.includes(user.id))}
        onInvitationComplete={() => {
          setSelectedUserIds([]);
          if (onInvitationComplete) {
            onInvitationComplete();
          }
        }}
      />
    </>
  );
}
