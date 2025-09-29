"use client";

import { useState, useEffect, useMemo } from 'react';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, orderBy, addDoc, serverTimestamp, doc, deleteDoc, updateDoc, writeBatch, setDoc, getDoc } from 'firebase/firestore';
import type { Task, AppUser } from '@/lib/types';
import TaskItem from './task-item';
import { AnimatePresence, motion } from 'framer-motion';
import EmptyState from './empty-state';
import { AddTaskForm } from './add-task-form';
import { useToast } from '@/hooks/use-toast';
import { Button } from '../ui/button';
import { TaskListSkeleton } from './task-list-skeleton';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { Terminal, UserPlus } from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

export default function TaskList() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [employees, setEmployees] = useState<AppUser[]>([]);
  const { toast } = useToast();
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    // Fetch current user role
    const userDocRef = doc(db, 'users', user.uid);
    const unsubscribeUser = onSnapshot(userDocRef, (doc) => {
      if (doc.exists()) {
        setCurrentUser(doc.data() as AppUser);
      }
    });

    // Fetch employees if admin
    if (currentUser?.role === 'admin') {
      const usersCollection = collection(db, 'users');
      const q = query(usersCollection);
      const unsubscribeEmployees = onSnapshot(q, (snapshot) => {
        const usersData: AppUser[] = [];
        snapshot.forEach((doc) => usersData.push(doc.data() as AppUser));
        setEmployees(usersData.filter(u => u.role === 'employee'));
      });
      return () => unsubscribeEmployees();
    }
    
    return () => unsubscribeUser();
  }, [user, currentUser?.role]);

  useEffect(() => {
    if (!user) return;

    setLoading(true);
    const tasksCollection = collection(db, 'tasks');
    let q = query(tasksCollection, orderBy('createdAt', 'desc'));

    // If employee, only show tasks assigned to them
    if (currentUser?.role === 'employee') {
      q = query(tasksCollection, where('assignedTo', '==', user.uid), orderBy('createdAt', 'desc'));
    }
    
    const unsubscribe = onSnapshot(
      q,
      (querySnapshot) => {
        const tasksData: Task[] = [];
        querySnapshot.forEach((doc) => {
          tasksData.push({ id: doc.id, ...doc.data() } as Task);
        });
        setTasks(tasksData);
        setLoading(false);
        setError(null);
      },
      (err) => {
        console.error(err);
        setError('Could not load tasks. Please ensure you have permission.');
        setLoading(false);
        toast({
          title: 'Error Loading Tasks',
          description: "We couldn't fetch tasks. Please check your connection and permissions.",
          variant: 'destructive',
        });
      }
    );

    return () => unsubscribe();
  }, [user, toast, currentUser]);

  const handleAddTask = async (text: string, assignedTo?: string) => {
    if (text.trim() === '' || !user || !currentUser) return;
    if (currentUser.role === 'admin' && !assignedTo) {
      toast({ title: 'Error', description: 'Please assign the task to an employee.', variant: 'destructive' });
      return;
    }

    const assignee = employees.find(e => e.uid === assignedTo);

    try {
      await addDoc(collection(db, 'tasks'), {
        text,
        completed: false,
        createdAt: serverTimestamp(),
        userId: user.uid, // Task creator
        assignedTo: currentUser.role === 'admin' ? assignedTo : user.uid,
        assigneeEmail: currentUser.role === 'admin' ? assignee?.email : user.email,
      });
    } catch (e) {
      console.error('Error adding document: ', e);
      toast({ title: 'Error', description: 'Could not add task.', variant: 'destructive' });
    }
  };

  const handleToggleComplete = async (id: string, completed: boolean) => {
    if (!user) return;
    const taskRef = doc(db, 'tasks', id);
    try {
      await updateDoc(taskRef, { completed: !completed });
    } catch (e) {
      console.error('Error updating document: ', e);
      toast({ title: 'Error', description: 'Could not update task.', variant: 'destructive' });
    }
  };

  const handleUpdateText = async (id: string, newText: string) => {
    if (newText.trim() === '' || !user) return;
    const taskRef = doc(db, 'tasks', id);
    try {
      await updateDoc(taskRef, { text: newText });
      toast({ title: 'Success', description: 'Task updated.' });
    } catch (e) {
      console.error('Error updating document: ', e);
      toast({ title: 'Error', description: 'Could not update task.', variant: 'destructive' });
    }
  };

  const handleDeleteTask = async (task: Task) => {
    if (!user || currentUser?.role !== 'admin') {
        toast({ title: 'Error', description: 'Only admins can delete tasks.', variant: 'destructive' });
        return;
    };
    const taskRef = doc(db, 'tasks', task.id);
    try {
      await deleteDoc(taskRef);
      toast({
        title: 'Task deleted',
        description: `"${task.text}" has been removed.`,
      });
    } catch (e) {
      console.error('Error deleting document: ', e);
      toast({ title: 'Error', description: 'Could not delete task.', variant: 'destructive' });
    }
  };
  

  const handleClearCompleted = async () => {
    if (!user || currentUser?.role !== 'admin') {
      toast({ title: 'Error', description: 'Only admins can clear completed tasks.', variant: 'destructive' });
      return;
    };
    const completedTasks = tasks.filter(task => task.completed);
    if (completedTasks.length === 0) return;

    const batch = writeBatch(db);
    completedTasks.forEach(task => {
      batch.delete(doc(db, 'tasks', task.id));
    });

    try {
      await batch.commit();
      toast({
        title: 'Completed tasks cleared',
        description: `${completedTasks.length} tasks have been removed.`,
      });
    } catch (error) {
      console.error("Error clearing completed tasks: ", error);
      toast({
        title: 'Error',
        description: 'Could not clear completed tasks.',
        variant: 'destructive',
      });
    }
  };

  const { activeTasks, completedTasks } = useMemo(() => {
    const active = tasks.filter((task) => !task.completed);
    const completed = tasks.filter((task) => task.completed);
    return { activeTasks: active, completedTasks: completed };
  }, [tasks]);

  if (loading) {
    return <TaskListSkeleton />;
  }

  if (error) {
    return (
      <div className="w-full max-w-3xl mx-auto flex items-center justify-center h-full">
         <Alert variant="destructive" className="w-full">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Something went wrong!</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="w-full max-w-3xl mx-auto flex flex-col h-full py-8">
      <header className="mb-8">
        <h1 className="text-4xl font-bold font-headline text-center">
          {currentUser?.role === 'admin' ? 'Team Tasks' : 'My Assigned Tasks'}
        </h1>
        <p className="text-muted-foreground text-center mt-2">
          {currentUser?.role === 'admin' ? 'Assign and track tasks for your team.' : 'Here are the tasks you need to complete.'}
        </p>
      </header>
      
      {currentUser?.role === 'admin' && (
        <div className="mb-6">
            <AddTaskForm onAddTask={handleAddTask} employees={employees} />
        </div>
      )}

      {tasks.length === 0 ? (
        <EmptyState onAddTask={() => document.getElementById('new-task-input')?.focus()}/>
      ) : (
        <div className="flex-grow">
          <AnimatePresence>
            {activeTasks.map((task) => (
              <motion.div
                key={task.id}
                layout
                initial={{ opacity: 0, y: 20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
              >
                <TaskItem
                  task={task}
                  onToggleComplete={handleToggleComplete}
                  onDelete={handleDeleteTask}
                  onUpdateText={handleUpdateText}
                  canEdit={currentUser?.role === 'admin' || task.assignedTo === user?.uid}
                  canDelete={currentUser?.role === 'admin'}
                />
              </motion.div>
            ))}
          </AnimatePresence>
          
          {completedTasks.length > 0 && (
            <div className="mt-8">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold text-muted-foreground font-headline">
                  Completed ({completedTasks.length})
                </h2>
                {currentUser?.role === 'admin' && (
                  <Button variant="ghost" size="sm" onClick={handleClearCompleted}>
                    Clear completed
                  </Button>
                )}
              </div>
              <AnimatePresence>
                {completedTasks.map((task) => (
                  <motion.div
                    key={task.id}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, transition: { duration: 0.2 } }}
                  >
                    <TaskItem
                      task={task}
                      onToggleComplete={handleToggleComplete}
                      onDelete={handleDeleteTask}
                      onUpdateText={handleUpdateText}
                      canEdit={currentUser?.role === 'admin' || task.assignedTo === user?.uid}
                      canDelete={currentUser?.role === 'admin'}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
