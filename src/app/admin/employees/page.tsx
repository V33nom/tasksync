"use client";

import { useState, useEffect, useMemo } from 'react';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, where, writeBatch, doc, getDocs } from 'firebase/firestore';
import type { Task, AppUser } from '@/lib/types';
import { useAuth } from '@/components/providers/auth-provider';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, Terminal, Users, Trash2, ClipboardList } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';

interface EmployeeProgress extends AppUser {
  totalTasks: number;
  completedTasks: number;
  averageProgress: number;
}

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<AppUser[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user, appUser } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (!user || appUser?.role !== 'admin') {
        setError("You don't have permission to view this page.");
        setLoading(false);
        return;
    };

    const usersCollection = collection(db, 'users');
    const qUsers = query(usersCollection, where("role", "==", "employee"));
    const unsubscribeEmployees = onSnapshot(qUsers, 
        (snapshot) => {
            const usersData: AppUser[] = [];
            snapshot.forEach((doc) => usersData.push(doc.data() as AppUser));
            setEmployees(usersData);
        },
        (err) => {
            console.error(err);
            setError('Could not load employees.');
            setLoading(false);
        }
    );

    const tasksCollection = collection(db, 'tasks');
    const unsubscribeTasks = onSnapshot(tasksCollection, 
        (snapshot) => {
            const tasksData: Task[] = [];
            snapshot.forEach((doc) => tasksData.push({ id: doc.id, ...doc.data() } as Task));
            setTasks(tasksData);
            if (loading) setLoading(false);
        },
        (err) => {
            console.error(err);
            setError('Could not load tasks.');
            setLoading(false);
        }
    );
    
    return () => {
        unsubscribeEmployees();
        unsubscribeTasks();
    };
  }, [user, appUser, loading]);

  const employeeProgressData: EmployeeProgress[] = useMemo(() => {
    return employees.map(employee => {
      const assignedTasks = tasks.filter(task => task.assignedTo === employee.uid);
      const completedTasksCount = assignedTasks.filter(task => task.status === 'Completed').length;
      const totalTasks = assignedTasks.length;
      
      const totalProgress = assignedTasks.reduce((acc, task) => acc + (task.progress || 0), 0);
      const averageProgress = totalTasks > 0 ? totalProgress / totalTasks : 0;

      return {
        ...employee,
        totalTasks,
        completedTasks: completedTasksCount,
        averageProgress,
      };
    });
  }, [employees, tasks]);

  const completedTasksCount = useMemo(() => {
    return tasks.filter(task => task.status === 'Completed').length;
  }, [tasks]);
  
  const handleClearCompleted = async () => {
    const completedTasks = tasks.filter(task => task.status === 'Completed');
    if (completedTasks.length === 0) {
      toast({ title: 'No completed tasks to clear', variant: 'default' });
      return;
    };

    const batch = writeBatch(db);
    completedTasks.forEach(task => {
      batch.delete(doc(db, 'tasks', task.id));
    });
    await batch.commit();
    toast({ title: 'Completed tasks cleared', description: `${completedTasks.length} tasks have been removed.` });
  };
  
  const handleClearAllTasks = async () => {
    if (tasks.length === 0) {
      toast({ title: 'No tasks to clear' });
      return;
    }
    const batch = writeBatch(db);
    const tasksSnapshot = await getDocs(collection(db, 'tasks'));
    tasksSnapshot.forEach(taskDoc => {
      batch.delete(taskDoc.ref);
    });
    await batch.commit();
    toast({ title: 'All tasks cleared', description: `${tasks.length} tasks have been removed.` });
  }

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
            <h1 className="text-3xl font-bold font-headline">Employee Progress</h1>
            <p className="text-muted-foreground">Track task completion across your team.</p>
        </div>
        <div className="flex gap-2">
            <Button variant="outline" onClick={handleClearCompleted} disabled={completedTasksCount === 0}>
                <Trash2 className="mr-2 h-4 w-4" />
                Clear Completed ({completedTasksCount})
            </Button>
            <AlertDialog>
                <AlertDialogTrigger asChild>
                    <Button variant="destructive" disabled={tasks.length === 0}>
                        <Trash2 className="mr-2 h-4 w-4" />
                        Clear All Tasks
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete all {tasks.length} tasks from the database.
                    </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleClearAllTasks}>
                        Yes, delete all
                    </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
      </div>

      {employees.length === 0 ? (
         <Card className="flex flex-col items-center justify-center p-8 border-dashed">
            <Users className="h-16 w-16 text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold">No Employees Found</h3>
            <p className="text-muted-foreground">Register new employees to see their progress here.</p>
         </Card>
      ) : tasks.length === 0 ? (
        <Card className="flex flex-col items-center justify-center p-8 border-dashed">
           <ClipboardList className="h-16 w-16 text-muted-foreground mb-4" />
           <h3 className="text-xl font-semibold">No Tasks Found</h3>
           <p className="text-muted-foreground">Assign tasks from the dashboard to see employee progress.</p>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {employeeProgressData.map(employee => (
            <Card key={employee.uid}>
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                   <Avatar>
                        <AvatarImage src={`https://avatar.vercel.sh/${employee.email}.png`} alt={employee.email || ''} />
                        <AvatarFallback>{getInitials(employee.email)}</AvatarFallback>
                    </Avatar>
                    <span className="truncate">{employee.email}</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <p className="text-sm text-muted-foreground">Overall Progress</p>
                    <p className="text-sm font-medium">{employee.completedTasks} / {employee.totalTasks} tasks completed</p>
                  </div>
                  <Progress value={employee.averageProgress} className="h-3" />
                </div>
                <p className="text-sm font-bold text-right">{Math.round(employee.averageProgress)}% average completion</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
