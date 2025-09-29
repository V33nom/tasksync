"use client";

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, doc, updateDoc } from 'firebase/firestore';
import type { AppUser } from '@/lib/types';
import { useAuth } from '@/components/providers/auth-provider';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, Terminal, Users, UserCog, ShieldCheck, Shield } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';

export default function ManageAdminsPage() {
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user: currentUser, appUser: currentAppUser } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (!currentUser || currentAppUser?.role !== 'admin') {
      setError("You don't have permission to view this page.");
      setLoading(false);
      return;
    }

    const usersCollection = collection(db, 'users');
    const q = query(usersCollection);

    const unsubscribe = onSnapshot(q, 
      (snapshot) => {
        const usersData: AppUser[] = [];
        snapshot.forEach((doc) => usersData.push(doc.data() as AppUser));
        // Sort by role then email
        usersData.sort((a, b) => {
          if (a.role === b.role) {
            return (a.email || '').localeCompare(b.email || '');
          }
          return a.role === 'admin' ? -1 : 1;
        });
        setUsers(usersData);
        setLoading(false);
      },
      (err) => {
        console.error(err);
        setError('Could not load users.');
        setLoading(false);
      }
    );
    
    return () => unsubscribe();
  }, [currentUser, currentAppUser]);

  const handleRoleChange = async (targetUser: AppUser, newRole: 'admin' | 'employee') => {
    if (!currentUser || currentUser.uid === targetUser.uid) {
      toast({
        title: 'Action not allowed',
        description: "You cannot change your own role.",
        variant: 'destructive',
      });
      return;
    }

    try {
      const userRef = doc(db, 'users', targetUser.uid);
      await updateDoc(userRef, { role: newRole });
      toast({
        title: 'Success!',
        description: `${targetUser.email} has been made an ${newRole}.`,
      });
    } catch (e) {
      console.error("Error updating user role:", e);
      toast({
        title: 'Error',
        description: 'Could not update user role. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const getInitials = (email: string | null) => {
    return email ? email.substring(0, 2).toUpperCase() : "NA";
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <Terminal className="h-4 w-4" />
        <AlertTitle>Something went wrong!</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="w-full">
      <div className="mb-8 flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold font-headline">Manage Admins</h1>
          <p className="text-muted-foreground">Promote employees to admins or demote them.</p>
        </div>
      </div>

      {users.length === 0 ? (
        <Card className="flex flex-col items-center justify-center p-8 border-dashed">
          <Users className="h-16 w-16 text-muted-foreground mb-4" />
          <h3 className="text-xl font-semibold">No Users Found</h3>
          <p className="text-muted-foreground">This is unexpected. There should at least be your own user account here.</p>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {users.map(user => (
                <div key={user.uid} className="flex items-center justify-between p-4 hover:bg-muted/50">
                  <div className="flex items-center gap-4">
                    <Avatar>
                      <AvatarImage src={`https://avatar.vercel.sh/${user.email}.png`} alt={user.email || ''} />
                      <AvatarFallback>{getInitials(user.email)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-semibold">{user.email}</p>
                      <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                        {user.role === 'admin' ? <ShieldCheck className="h-4 w-4 text-green-500" /> : <Shield className="h-4 w-4 text-muted-foreground" />}
                        {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {user.role === 'employee' ? (
                       <Button size="sm" onClick={() => handleRoleChange(user, 'admin')}>
                        <UserCog className="mr-2 h-4 w-4"/>
                         Promote to Admin
                       </Button>
                    ) : (
                      <AlertDialog>
                         <AlertDialogTrigger asChild>
                           <Button size="sm" variant="destructive" disabled={user.uid === currentUser?.uid}>
                             Demote to Employee
                           </Button>
                         </AlertDialogTrigger>
                         <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This will remove admin privileges from <span className="font-bold">{user.email}</span>. They will still be an employee but will lose access to the admin dashboard.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleRoleChange(user, 'employee')}>
                                Yes, Demote User
                              </AlertDialogAction>
                            </AlertDialogFooter>
                         </AlertDialogContent>
                      </AlertDialog>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
