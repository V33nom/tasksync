"use client";

import { useState, useEffect, useMemo } from 'react';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, orderBy, addDoc, serverTimestamp, doc, deleteDoc, updateDoc, writeBatch } from 'firebase/firestore';
import type { Task } from '@/lib/types';
import TaskItem from './task-item';
import { AnimatePresence, motion } from 'framer-motion';
import EmptyState from './empty-state';
import { AddTaskForm } from './add-task-form';
import { useToast } from '@/hooks/use-toast';
import { Button } from '../ui/button';
import { TaskListSkeleton } from './task-list-skeleton';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { Terminal } from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';

export default function TaskList() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    };

    setLoading(true);
    const q = query(collection(db, 'users', user.uid, 'tasks'), orderBy('createdAt', 'desc'));
    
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
        setError('Could not load tasks. Please try again later.');
        setLoading(false);
        toast({
          title: 'Error Loading Tasks',
          description: "We couldn't fetch your tasks. Please check your connection and try again.",
          variant: 'destructive',
        });
      }
    );

    return () => unsubscribe();
  }, [user, toast]);

  const handleAddTask = async (text: string) => {
    if (text.trim() === '' || !user) return;
    try {
      await addDoc(collection(db, 'users', user.uid, 'tasks'), {
        text,
        completed: false,
        createdAt: serverTimestamp(),
      });
    } catch (e) {
      console.error('Error adding document: ', e);
      toast({ title: 'Error', description: 'Could not add task.', variant: 'destructive' });
    }
  };

  const handleToggleComplete = async (id: string, completed: boolean) => {
    if (!user) return;
    const taskRef = doc(db, 'users', user.uid, 'tasks', id);
    try {
      await updateDoc(taskRef, { completed: !completed });
    } catch (e) {
      console.error('Error updating document: ', e);
      toast({ title: 'Error', description: 'Could not update task.', variant: 'destructive' });
    }
  };

  const handleUpdateText = async (id: string, newText: string) => {
    if (newText.trim() === '' || !user) return;
    const taskRef = doc(db, 'users', user.uid, 'tasks', id);
    try {
      await updateDoc(taskRef, { text: newText });
      toast({ title: 'Success', description: 'Task updated.' });
    } catch (e) {
      console.error('Error updating document: ', e);
      toast({ title: 'Error', description: 'Could not update task.', variant: 'destructive' });
    }
  };

  const handleDeleteTask = async (task: Task) => {
    if (!user) return;
    const taskRef = doc(db, 'users', user.uid, 'tasks', task.id);
    try {
      await deleteDoc(taskRef);
      toast({
        title: 'Task deleted',
        description: `"${task.text}" has been removed.`,
        action: (
          <Button variant="secondary" size="sm" onClick={() => handleUndoDelete(task)}>
            Undo
          </Button>
        ),
      });
    } catch (e) {
      console.error('Error deleting document: ', e);
      toast({ title: 'Error', description: 'Could not delete task.', variant: 'destructive' });
    }
  };
  
  const handleUndoDelete = async (task: Task) => {
    if (!user) return;
    try {
      // Note: This creates a new doc with a new ID.
      const taskRef = doc(db, 'users', user.uid, 'tasks', task.id);
      await updateDoc(taskRef, {
        text: task.text,
        completed: task.completed,
        createdAt: task.createdAt,
      });
    } catch (e) {
      console.error('Error undoing delete: ', e);
    }
  };

  const handleClearCompleted = async () => {
    if (!user) return;
    const completedTasks = tasks.filter(task => task.completed);
    if (completedTasks.length === 0) return;

    const batch = writeBatch(db);
    completedTasks.forEach(task => {
      batch.delete(doc(db, 'users', user.uid, 'tasks', task.id));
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
        <h1 className="text-4xl font-bold font-headline text-center">My Tasks</h1>
        <p className="text-muted-foreground text-center mt-2">
          What do you need to get done today?
        </p>
      </header>
      
      <div className="mb-6">
        <AddTaskForm onAddTask={handleAddTask} />
      </div>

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
                <Button variant="ghost" size="sm" onClick={handleClearCompleted}>
                  Clear completed
                </Button>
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
