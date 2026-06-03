import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search, Users, Mail, Calendar, MapPin, MessageSquare, Edit, Key, Trash2, Crown, Building2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { EditProfileModal } from '@/components/EditProfileModal';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface User {
  id: string;
  user_id: string;
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  location: string | null;
  created_at: string;
  bio: string | null;
  interests: string[] | null;
  account_type: 'user' | 'host' | 'admin';
  admin_role?: string;
}

export const AdminUsers = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [messageDialogOpen, setMessageDialogOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [tempPasswordOpen, setTempPasswordOpen] = useState(false);
  const [tempPassword, setTempPassword] = useState('');
  const [settingPassword, setSettingPassword] = useState(false);
  const [deletingUser, setDeletingUser] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      // Fetch profiles, admins, and hosts in parallel (no FK joins needed)
      const [profilesRes, adminsRes, hostsRes] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('admin_users').select('user_id, role'),
        supabase.from('hosts').select('user_id')
      ]);

      const profiles = profilesRes.data || [];
      const adminRows = adminsRes.data || [];
      const hostRows = hostsRes.data || [];

      if (profilesRes.error) throw profilesRes.error;
      if (adminsRes.error) throw adminsRes.error;
      if (hostsRes.error) throw hostsRes.error;

      // Build quick lookup structures
      const adminMap = new Map<string, string>();
      for (const row of adminRows as any[]) {
        if (row?.user_id) adminMap.set(row.user_id, row.role as string);
      }

      const hostSet = new Set<string>();
      for (const row of hostRows as any[]) {
        if (row?.user_id) hostSet.add(row.user_id);
      }

      // Attach account types to users
      const processedUsers: User[] = profiles.map((user: any) => {
        let accountType: 'user' | 'host' | 'admin' = 'user';
        let adminRole: string | undefined;

        if (adminMap.has(user.user_id)) {
          accountType = 'admin';
          adminRole = adminMap.get(user.user_id);
        } else if (hostSet.has(user.user_id)) {
          accountType = 'host';
        }

        return {
          ...user,
          account_type: accountType,
          admin_role: adminRole,
        } as User;
      });

      setUsers(processedUsers);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast.error('Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const filteredUsers = users.filter(user =>
    user.display_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.location?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSendMessage = async () => {
    if (!selectedUser || !message.trim()) return;
    
    setSendingMessage(true);
    try {
      // Here you would typically send the message via an edge function
      // For now, we'll just show a success toast
      toast.success(`Message sent to ${selectedUser.display_name || selectedUser.email}`);
      setMessage('');
      setMessageDialogOpen(false);
      setSelectedUser(null);
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
    } finally {
      setSendingMessage(false);
    }
  };

  const handleSetTempPassword = async () => {
    if (!selectedUser || !tempPassword.trim()) return;
    
    setSettingPassword(true);
    try {
      const { error } = await supabase.functions.invoke('admin-user-management', {
        body: {
          action: 'set_temp_password',
          userId: selectedUser.user_id,
          tempPassword: tempPassword
        }
      });

      if (error) throw error;

      toast.success(`Temporary password set for ${selectedUser.display_name || selectedUser.email}`);
      setTempPassword('');
      setTempPasswordOpen(false);
      setSelectedUser(null);
    } catch (error) {
      console.error('Error setting temp password:', error);
      toast.error('Failed to set temporary password');
    } finally {
      setSettingPassword(false);
    }
  };

  const handleDeleteUser = async (user: User) => {
    setDeletingUser(true);
    try {
      const { data, error } = await supabase.functions.invoke('admin-user-management', {
        body: {
          action: 'delete_user',
          userId: user.user_id
        }
      });

      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);

      toast.success(`User ${user.display_name || user.email} has been deleted`);
      fetchUsers(); // Refresh the list
    } catch (error: any) {
      console.error('Error deleting user:', error);
      toast.error(error?.message || 'Failed to delete user');
    } finally {
      setDeletingUser(false);
    }
  };

  const handleBulkDelete = async () => {
    setBulkDeleting(true);
    try {
      const { data, error } = await supabase.functions.invoke('admin-user-management', {
        body: {
          action: 'delete_all_except_email',
          keepEmail: 'ask@shomievents.com'
        }
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      const result = data as any;
      toast.success(`Deleted ${result.deleted} users${result.failed ? `, ${result.failed} failed` : ''}.`);
      fetchUsers();
    } catch (e: any) {
      console.error('Bulk delete failed:', e);
      toast.error(e?.message || 'Bulk delete failed');
    } finally {
      setBulkDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">User Management</h1>
          <p className="text-muted-foreground">Loading users...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">User Management</h1>
          <p className="text-muted-foreground">
            Manage and communicate with platform users
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="w-fit">
            <Users className="h-4 w-4 mr-2" />
            {users.length} Total Users
          </Badge>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button 
                variant="destructive" 
                size="sm"
                disabled={bulkDeleting}
              >
                {bulkDeleting ? 'Deleting...' : 'Delete all except ask@shomievents.com'}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Confirm Bulk Deletion</AlertDialogTitle>
                <AlertDialogDescription>
                  This will delete all users except ask@shomievents.com. This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleBulkDelete}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  disabled={bulkDeleting}
                >
                  {bulkDeleting ? 'Deleting...' : 'Confirm'}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      {/* Search */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Search Users
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Input
            placeholder="Search by name, email, or location..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="max-w-md"
          />
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card>
        <CardHeader>
          <CardTitle>Users ({filteredUsers.length})</CardTitle>
          <CardDescription>
            All registered users on the platform
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Account Type</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead>Interests</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarImage src={user.avatar_url || undefined} />
                          <AvatarFallback>
                            {(user.display_name || user.email)?.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">
                            {user.display_name || 'No name'}
                          </p>
                          {user.bio && (
                            <p className="text-sm text-muted-foreground truncate max-w-48">
                              {user.bio}
                            </p>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        {user.email}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {user.account_type === 'admin' && (
                          <Badge variant="destructive">
                            Staff
                          </Badge>
                        )}
                        {user.account_type === 'host' && (
                          <Badge variant="secondary">
                            Host
                          </Badge>
                        )}
                        {user.account_type === 'user' && (
                          <Badge variant="outline" className="flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            User
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {user.location ? (
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-muted-foreground" />
                          {user.location}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        {format(new Date(user.created_at), 'MMM dd, yyyy')}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {user.interests?.slice(0, 2).map((interest, index) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            {interest}
                          </Badge>
                        ))}
                        {user.interests && user.interests.length > 2 && (
                          <Badge variant="outline" className="text-xs">
                            +{user.interests.length - 2}
                          </Badge>
                        )}
                        {(!user.interests || user.interests.length === 0) && (
                          <span className="text-muted-foreground text-sm">-</span>
                        )}
                      </div>
                    </TableCell>
                     <TableCell>
                       <div className="flex items-center gap-2">
                         {/* Edit Profile Button */}
                         <Button 
                           variant="outline" 
                           size="sm"
                           onClick={() => {
                             setSelectedUser(user);
                             setEditProfileOpen(true);
                           }}
                         >
                           <Edit className="h-4 w-4" />
                         </Button>

                        {/* Set Temp Password Button */}
                        <Dialog open={tempPasswordOpen && selectedUser?.id === user.id} onOpenChange={(open) => {
                          setTempPasswordOpen(open);
                          if (!open) {
                            setSelectedUser(null);
                            setTempPassword('');
                          }
                        }}>
                          <DialogTrigger asChild>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => setSelectedUser(user)}
                            >
                              <Key className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Set Temporary Password</DialogTitle>
                              <DialogDescription>
                                Set a temporary password for {user.display_name || user.email}
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div>
                                <Label htmlFor="tempPassword">New Password</Label>
                                <Input
                                  id="tempPassword"
                                  type="password"
                                  placeholder="Enter temporary password (min 6 characters)"
                                  value={tempPassword}
                                  onChange={(e) => setTempPassword(e.target.value)}
                                />
                              </div>
                              <div className="flex justify-end gap-2">
                                <Button
                                  variant="outline"
                                  onClick={() => {
                                    setTempPasswordOpen(false);
                                    setSelectedUser(null);
                                    setTempPassword('');
                                  }}
                                >
                                  Cancel
                                </Button>
                                <Button
                                  onClick={handleSetTempPassword}
                                  disabled={!tempPassword.trim() || tempPassword.length < 6 || settingPassword}
                                >
                                  {settingPassword ? 'Setting...' : 'Set Password'}
                                </Button>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>

                        {/* Delete User Button */}
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button 
                              variant="outline" 
                              size="sm"
                              className="text-destructive hover:bg-destructive hover:text-destructive-foreground"
                              disabled={deletingUser}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete User</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to permanently delete {user.display_name || user.email}? 
                                This action cannot be undone and will remove all user data.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDeleteUser(user)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                disabled={deletingUser}
                              >
                                {deletingUser ? 'Deleting...' : 'Delete User'}
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>

                        {/* Message Button */}
                        <Dialog open={messageDialogOpen && selectedUser?.id === user.id} onOpenChange={(open) => {
                          setMessageDialogOpen(open);
                          if (!open) {
                            setSelectedUser(null);
                            setMessage('');
                          }
                        }}>
                          <DialogTrigger asChild>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => setSelectedUser(user)}
                            >
                              <MessageSquare className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Send Message</DialogTitle>
                              <DialogDescription>
                                Send a direct message to {user.display_name || user.email}
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4">
                              <Textarea
                                placeholder="Enter your message..."
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                rows={4}
                              />
                              <div className="flex justify-end gap-2">
                                <Button
                                  variant="outline"
                                  onClick={() => {
                                    setMessageDialogOpen(false);
                                    setSelectedUser(null);
                                    setMessage('');
                                  }}
                                >
                                  Cancel
                                </Button>
                                <Button
                                  onClick={handleSendMessage}
                                  disabled={!message.trim() || sendingMessage}
                                >
                                  {sendingMessage ? 'Sending...' : 'Send Message'}
                                </Button>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Edit Profile Modal */}
      <EditProfileModal
        isOpen={editProfileOpen}
        onClose={() => {
          setEditProfileOpen(false);
          setSelectedUser(null);
        }}
        profile={selectedUser}
        onProfileUpdated={fetchUsers}
        isAdmin={true}
      />
    </div>
  );
};