import * as React from "react"
import { useState } from "react"
import { PageLayout } from "@/components/layout/PageLayout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { UploadIcon, UserPlus, UsersIcon, MailIcon, MoreVertical, Loader2, RefreshCwIcon } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select-radix"
import { useTenantMembers, useDeactivateMember } from "@/hooks/useTenantMembers"
import { useCreateInvite, useInvites } from "@/hooks/useInvites"
import { useTenant } from "@/hooks/useTenant"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { ErrorState } from "@/components/ui/error-state"
import { useToast } from "@/hooks/use-toast"
import { BulkImportDialog } from "@/components/admin/BulkImportDialog"
import { AllUsersTable } from "@/components/admin/AllUsersTable"
import { UserAnalyticsDashboard } from "@/components/admin/UserAnalyticsDashboard"
import { useBulkImportUsers } from "@/hooks/useBulkImportUsers"
import { Switch } from "@/components/ui/switch"

export default function AdminUsers() {
  const [searchQuery, setSearchQuery] = useState("")
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false)
  const [bulkImportDialogOpen, setBulkImportDialogOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState("")
  const [inviteRole, setInviteRole] = useState("")
  const [viewAllTenants, setViewAllTenants] = useState(false)
  
  const { toast } = useToast()
  const { currentTenant } = useTenant()
  
  // Check if user is Faces admin
  const isFaces = (currentTenant as any)?.type === 'Faces'
  
  // Set default role based on tenant type when dialog opens
  React.useEffect(() => {
    if (inviteDialogOpen && !inviteRole) {
      setInviteRole(isFaces ? "User" : "Staff")
    }
  }, [inviteDialogOpen, isFaces, inviteRole])
  
  // Existing Faces users
  const { data: members, isLoading: membersLoading, error: membersError, refetch: refetchMembers } = useTenantMembers()
  const { data: invites } = useInvites()
  const createInvite = useCreateInvite()
  const deactivateMember = useDeactivateMember()
  
  // Bulk import users (tenant-specific or all tenants for Faces)
  const { data: bulkImportUsers, isLoading: bulkUsersLoading, error: bulkUsersError, refetch: refetchBulkUsers } = useBulkImportUsers(viewAllTenants)

  const handleInviteUser = async () => {
    if (!inviteEmail || !inviteRole) {
      toast({
        title: "Missing information",
        description: "Please provide both email and role",
        variant: "destructive",
      })
      return
    }

    try {
      await createInvite.mutateAsync({ email: inviteEmail, role: inviteRole })
      toast({
        title: "Invitation sent",
        description: `Invitation sent to ${inviteEmail}`,
      })
      setInviteDialogOpen(false)
      setInviteEmail("")
      setInviteRole("")
    } catch (error) {
      toast({
        title: "Failed to send invitation",
        description: error instanceof Error ? error.message : "An error occurred",
        variant: "destructive",
      })
    }
  }

  const handleDeactivate = async (memberId: string, userId: string) => {
    if (!confirm(`Are you sure you want to remove this user?`)) return

    try {
      await deactivateMember.mutateAsync(memberId)
      toast({
        title: "User removed",
        description: "User has been removed from the tenant",
      })
    } catch (error) {
      toast({
        title: "Failed to remove user",
        description: error instanceof Error ? error.message : "An error occurred",
        variant: "destructive",
      })
    }
  }

  const handleBulkImportComplete = () => {
    refetchBulkUsers()
    setBulkImportDialogOpen(false)
    toast({
      title: "Import complete",
      description: "Users have been imported successfully",
    })
  }

  // Show loading only if both are loading
  if (membersLoading && bulkUsersLoading) {
    return (
      <PageLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <LoadingSpinner size="lg" />
        </div>
      </PageLayout>
    )
  }

  // Show error only if both failed
  if (membersError && bulkUsersError) {
    return (
      <PageLayout>
        <ErrorState
          title="Failed to load users"
          description={`Members: ${membersError?.message || 'Unknown'} | Bulk: ${bulkUsersError?.message || 'Unknown'}`}
          onRetry={() => {
            refetchMembers()
            refetchBulkUsers()
          }}
        />
      </PageLayout>
    )
  }

  const filteredMembers = members?.filter(member => {
    const email = (member as any).user?.email || ''
    return email.toLowerCase().includes(searchQuery.toLowerCase())
  }) || []

  const getRoleBadgeClass = (role: string) => {
    const classes: Record<string, string> = {
      Owner: "bg-black text-white",
      Admin: "bg-gray-700 text-white",
      User: "bg-gray-400 text-white",
    }
    return classes[role] || "bg-gray-200 text-gray-800"
  }

  const pendingInvites = invites?.filter(i => !i.accepted_at && new Date(i.expires_at) > new Date()) || []

  return (
    <PageLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">User Management</h1>
            <p className="text-muted-foreground mt-1">
              Manage team members, bulk imports, and invitations
            </p>
          </div>
          <div className="flex gap-2">
            <Button 
              variant="secondary" 
              onClick={() => setBulkImportDialogOpen(true)} 
              className="gap-2"
            >
              <UploadIcon className="h-4 w-4" />
              Bulk Import
            </Button>
            <Button className="gap-2" onClick={() => setInviteDialogOpen(true)}>
              <UserPlus className="h-4 w-4" />
              Invite User
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="analytics" className="space-y-4">
          <TabsList>
            <TabsTrigger value="analytics">
              📊 Analytics
            </TabsTrigger>
            <TabsTrigger value="all-users">
              All Users ({bulkImportUsers?.length || 0})
            </TabsTrigger>
            {/* Only show Faces Team tab for Faces tenant */}
            {isFaces && (
              <TabsTrigger value="faces-users">
                Faces Team ({filteredMembers.length})
              </TabsTrigger>
            )}
            <TabsTrigger value="pending-invitations">
              Pending Invitations ({pendingInvites.length})
            </TabsTrigger>
          </TabsList>

          {/* Analytics Tab */}
          <TabsContent value="analytics">
            <UserAnalyticsDashboard 
              users={bulkImportUsers || []} 
              viewAllTenants={viewAllTenants}
            />
          </TabsContent>

          {/* All Users Tab - Bulk Import Users */}
          <TabsContent value="all-users" className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <p className="text-sm text-muted-foreground">
                  {viewAllTenants && isFaces 
                    ? "Viewing users across ALL tenants (Faces admin view)" 
                    : `All users in ${(currentTenant as any)?.name || 'current tenant'}`}
                </p>
              </div>
              {isFaces && (
                <div className="flex items-center gap-2">
                  <Label htmlFor="view-all-tenants" className="text-sm cursor-pointer">
                    View All Tenants
                  </Label>
                  <Switch
                    id="view-all-tenants"
                    checked={viewAllTenants}
                    onCheckedChange={setViewAllTenants}
                  />
                </div>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => refetchBulkUsers()}
                className="gap-2"
              >
                <RefreshCwIcon className="h-4 w-4" />
                Refresh
              </Button>
            </div>

            {bulkImportUsers && bulkImportUsers.length > 0 ? (
              <AllUsersTable
                users={bulkImportUsers}
                isLoading={bulkUsersLoading}
                onInvitationComplete={() => refetchBulkUsers()}
              />
            ) : (
              <Card>
                <CardContent className="text-center py-12">
                  <UsersIcon className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-medium mb-2">No users found</h3>
                  <p className="text-muted-foreground mb-4">
                    Import users from CSV to get started
                  </p>
                  <Button
                    variant="secondary"
                    onClick={() => setBulkImportDialogOpen(true)}
                    className="gap-2"
                  >
                    <UploadIcon className="h-4 w-4" />
                    Import Users
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Faces Team Tab - Existing Members (only for Faces tenant) */}
          {isFaces && (
            <TabsContent value="faces-users" className="space-y-4">
            <div className="relative">
              <MailIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Faces Team Members ({filteredMembers.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {filteredMembers.map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between p-4 border rounded-lg"
                    >
                      <div className="flex-1">
                        <p className="font-medium">{(member as any).user?.email || 'Unknown User'}</p>
                        <p className="text-sm text-muted-foreground">
                          Joined {new Date(member.joined_at).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <Badge className={getRoleBadgeClass(member.role)}>
                          {member.role}
                        </Badge>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              className="text-red-600"
                              onClick={() => handleDeactivate(member.id, member.user_id)}
                            >
                              Remove User
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  ))}
                </div>

                {filteredMembers.length === 0 && (
                  <div className="text-center py-12">
                    <p className="text-muted-foreground">No team members found</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          )}

          {/* Pending Invitations Tab */}
          <TabsContent value="pending-invitations" className="space-y-4">
            {pendingInvites.length > 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle>Pending Invitations ({pendingInvites.length})</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {pendingInvites.map((invite) => (
                      <div
                        key={invite.id}
                        className="flex items-center justify-between p-4 border rounded-lg"
                      >
                        <div className="flex-1">
                          <p className="font-medium">{invite.email}</p>
                          <p className="text-sm text-muted-foreground">
                            Invited {new Date(invite.created_at).toLocaleDateString()} ·
                            Expires {new Date(invite.expires_at).toLocaleDateString()}
                          </p>
                        </div>
                        <Badge className={getRoleBadgeClass(invite.role)}>
                          {invite.role}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="text-center py-12">
                  <MailIcon className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-medium mb-2">No pending invitations</h3>
                  <p className="text-muted-foreground">
                    All invitations have been accepted or expired
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        {/* Single User Invite Dialog */}
        <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Invite User</DialogTitle>
              <DialogDescription>
                Send an invitation to join your tenant
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="user@example.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="role">Role</Label>
                <Select value={inviteRole} onValueChange={setInviteRole}>
                  <SelectTrigger id="role">
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    {/* Tenant-specific roles */}
                    {!isFaces && (
                      <>
                        <SelectItem value="Mayor">Mayor</SelectItem>
                        <SelectItem value="Executive_Secretary">Executive Secretary</SelectItem>
                        <SelectItem value="Councillor">Councillor</SelectItem>
                        <SelectItem value="Department_Head">Department Head</SelectItem>
                        <SelectItem value="Team_Lead">Team Lead</SelectItem>
                        <SelectItem value="Staff">Staff</SelectItem>
                      </>
                    )}
                    {/* Faces-only system roles */}
                    {isFaces && (
                      <>
                        <SelectItem value="Admin">Admin</SelectItem>
                        <SelectItem value="User">User</SelectItem>
                      </>
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="secondary" onClick={() => setInviteDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleInviteUser}
                disabled={createInvite.isPending}
                className="gap-2"
              >
                {createInvite.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Send Invitation
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Bulk Import Dialog */}
        <BulkImportDialog
          isOpen={bulkImportDialogOpen}
          onClose={() => setBulkImportDialogOpen(false)}
          onImportComplete={handleBulkImportComplete}
        />
      </div>
    </PageLayout>
  )
}
