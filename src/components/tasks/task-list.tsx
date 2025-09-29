"use client";

import { useState, useEffect, useMemo } from 'react';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, doc, updateDoc, where } from 'firebase/firestore';
import type { Task, Priority } from '@/lib/types';
import TaskItem from './task-item';
import { AnimatePresence, motion } from 'framer-motion';
import EmptyState from './empty-state';
import { useToast } from '@/hooks/use-toast';
import { TaskListSkeleton } from './task-list-skeleton';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { Terminal } from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';

export default function TaskList() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const { user, appUser } = useAuth();

  useEffect(() => {
    if (!user || !appUser) return;

    setLoading(true);
    const tasksCollection = collection(db, 'tasks');
    let q;

    if (appUser.role === 'admin') {
      // Admin sees all tasks on their dashboard, this component is for employees
      q = query(tasksCollection, where('assignedTo', '==', user.uid));
    } else {
      // Employee only sees tasks assigned to them.
      q = query(tasksCollection, where('assignedTo', '==', user.uid));
    }
    
    const unsubscribe = onSnapshot(
      q,
      (querySnapshot) => {
        const tasksData: Task[] = [];
        querySnapshot.forEach((doc) => {
          tasksData.push({ id: doc.id, ...doc.data() } as Task);
        });
        
        // Sort tasks by date client-side
        tasksData.sort((a, b) => {
            if (a.createdAt && b.createdAt) {
                return b.createdAt.toMillis() - a.createdAt.toMillis();
            }
            return 0;
        });

        setTasks(tasksData);
        setLoading(false);
        setError(null);
      },
      (err) => {
        console.error(err);
        setError('Could not load tasks. Please check your Firestore security rules.');
        setLoading(false);
        toast({
          title: 'Error Loading Tasks',
          description: "We couldn't fetch tasks. Please check your connection and security rules.",
          variant: 'destructive',
        });
      }
    );

    return () => unsubscribe();
  }, [user, toast, appUser]);

  const handleToggleComplete = async (id: string, completed: boolean) => {
    if (!user) return;
    const taskRef = doc(db, 'tasks', id);
    const newStatus = !completed ? 'Completed' : 'In Progress';
    const newProgress = !completed ? 100 : tasks.find(t => t.id === id)?.progress || 0;
    try {
      await updateDoc(taskRef, { completed: !completed, status: newStatus, progress: newProgress });
    } catch (e) {
      console.error('Error updating document: ', e);
      toast({ title: 'Error', description: 'Could not update task status.', variant: 'destructive' });
    }
  };

  const handleUpdateTask = async (id: string, newText: string, newStatus: Task['status'], newSummary: string | null, newProgress: number, priority?: Priority, dueDate?: string | null) => {
    if (newText.trim() === '' || !user) return;
    const taskRef = doc(db, 'tasks', id);
    const isCompleted = newStatus === 'Completed';
    const progress = isCompleted ? 100 : newProgress;

    try {
      await updateDoc(taskRef, { 
        text: newText, 
        status: newStatus, 
        summary: newSummary, 
        completed: isCompleted, 
        progress: progress,
        priority: priority || 'Medium',
        dueDate: dueDate || null,
       });
      toast({ title: 'Success', description: 'Task updated.' });
    } catch (e) {
      console.error('Error updating document: ', e);
      toast({ title: 'Error', description: 'Could not update task text.', variant: 'destructive' });
    }
  };

  const { activeTasks, completedTasks } = useMemo(() => {
    const active = tasks.filter((task) => task.status !== 'Completed');
    const completed = tasks.filter((task) => task.status === 'Completed');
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
        <h1 className="text-4xl font-bold font-headline text-center">My Assigned Tasks</h1>
        <p className="text-muted-foreground text-center mt-2">Here are the tasks you need to complete. Click a task to update its status.</p>
      </header>
      
      {tasks.length === 0 ? (
        <EmptyState />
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
                  onDelete={() => {}}
                  onUpdateTask={handleUpdateTask}
                  canEdit={false}
                  canDelete={false}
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
                      onDelete={() => {}}
                      onUpdateTask={handleUpdateTask}
                      canEdit={false}
                      canDelete={false}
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
