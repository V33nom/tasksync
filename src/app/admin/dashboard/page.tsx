"use client";

import { useState, useEffect, useMemo, useCallback } from 'react';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, orderBy, addDoc, serverTimestamp, doc, deleteDoc, updateDoc, writeBatch, where, getDocs } from 'firebase/firestore';
import type { Task, AppUser, Priority } from '@/lib/types';
import TaskItem from '@/components/tasks/task-item';
import { AnimatePresence, motion } from 'framer-motion';
import EmptyState from '@/components/tasks/empty-state';
import { AddTaskForm } from '@/components/tasks/add-task-form';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { TaskListSkeleton } from '@/components/tasks/task-list-skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Terminal, Bot, Loader2 } from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';
import { breakdownTask } from '@/ai/flows/breakdown-task-flow';
import { suggestAssignee } from '@/ai/flows/suggest-assignee-flow';
import { summarizeProgress } from '@/ai/flows/summarize-progress-flow';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import ReactMarkdown from 'react-markdown';

export default function AdminDashboardPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [employees, setEmployees] = useState<AppUser[]>([]);
  const { toast } = useToast();
  const { user, appUser } = useAuth();
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [suggestedAssignee, setSuggestedAssignee] = useState<string | undefined>(undefined);
  const [suggestionReason, setSuggestionReason] = useState<string | null>(null);
  const [report, setReport] = useState<string | null>(null);
  const [isReportLoading, setIsReportLoading] = useState(false);


  useEffect(() => {
    if (!user || appUser?.role !== 'admin') return;

    const usersCollection = collection(db, 'users');
    const q = query(usersCollection, where("role", "==", "employee"));
    const unsubscribeEmployees = onSnapshot(q, (snapshot) => {
      const usersData: AppUser[] = [];
      snapshot.forEach((doc) => usersData.push(doc.data() as AppUser));
      setEmployees(usersData);
    });
    
    return () => unsubscribeEmployees();
  }, [user, appUser]);

  useEffect(() => {
    if (!user || appUser?.role !== 'admin') return;

    setLoading(true);
    const tasksCollection = collection(db, 'tasks');
    const q = query(tasksCollection, orderBy('createdAt', 'desc'));
    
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
        setError('Could not load tasks. Please check your Firestore security rules.');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user, appUser]);
  
  const handleGenerateReport = async () => {
    if (tasks.length === 0) {
      toast({ title: 'No tasks to report on.', variant: 'default' });
      return;
    }
    setIsReportLoading(true);
    try {
      const result = await summarizeProgress({ tasks });
      setReport(result.report);
    } catch (e) {
      console.error('Error generating report:', e);
      toast({ title: 'Error', description: 'Could not generate AI report.', variant: 'destructive' });
    } finally {
      setIsReportLoading(false);
    }
  };


  const getEmployeeTaskHistory = useCallback(async () => {
    const employeeTaskHistory: Record<string, string[]> = {};
    
    const tasksQuery = query(collection(db, 'tasks'), where('status', '==', 'Completed'));
    const tasksSnapshot = await getDocs(tasksQuery);

    tasksSnapshot.forEach(doc => {
      const task = doc.data() as Task;
      if (task.assignedTo) {
        if (!employeeTaskHistory[task.assignedTo]) {
          employeeTaskHistory[task.assignedTo] = [];
        }
        employeeTaskHistory[task.assignedTo].push(task.text);
      }
    });

    return employees.map(emp => ({
      uid: emp.uid,
      email: emp.email,
      completedTasks: employeeTaskHistory[emp.uid] || [],
    }));
  }, [employees]);


  const handleSuggestAssignee = useCallback(async (taskDescription: string) => {
    if (!taskDescription || employees.length === 0) return;

    setSuggestionReason('Thinking...');
    try {
      const employeesWithHistory = await getEmployeeTaskHistory();
      const result = await suggestAssignee({ taskDescription, employees: employeesWithHistory });

      if (result.suggestedEmployeeUid) {
        setSuggestedAssignee(result.suggestedEmployeeUid);
        setSuggestionReason(result.reasoning);
      } else {
        setSuggestionReason("Couldn't determine a clear assignee. Please select one manually.");
      }

    } catch (error) {
      console.error("AI assignee suggestion failed:", error);
      setSuggestionReason("AI suggestion failed. Please select an assignee manually.");
    }
  }, [employees, getEmployeeTaskHistory]);


  const addTaskToDb = async (text: string, assignedTo: string, priority?: Priority, dueDate?: string) => {
    if (!user) return;
    
    const assigneeEmail = employees.find(e => e.uid === assignedTo)?.email;
    if (!assigneeEmail) {
      toast({ title: 'Error', description: 'Could not find assignee email.', variant: 'destructive' });
      return;
    }

    await addDoc(collection(db, 'tasks'), {
      text,
      completed: false,
      status: 'Not Started',
      summary: null,
      progress: 0,
      createdAt: serverTimestamp(),
      userId: user.uid, // Task creator (admin)
      assignedTo: assignedTo,
      assigneeEmail: assigneeEmail,
      priority: priority || 'Medium',
      dueDate: dueDate || null,
    });
  }

  const handleAddTask = async (text: string, assignedTo?: string, priority?: Priority, dueDate?: string) => {
    if (text.trim() === '' || !user || !appUser || appUser.role !== 'admin') return;
    
    if (!assignedTo) {
      toast({ title: 'Assignment Required', description: 'Please assign the task to an employee.', variant: 'destructive' });
      return;
    }

    try {
      await addTaskToDb(text, assignedTo, priority, dueDate);
    } catch (e) {
      console.error('Error adding document: ', e);
      toast({ title: 'Error', description: 'Could not add task.', variant: 'destructive' });
    }
  };

  const handleBreakdownTask = async (text: string, assignedTo?: string, priority?: Priority, dueDate?: string) => {
    if (text.trim() === '' || !user || !appUser || appUser.role !== 'admin') return;
    
    if (!assignedTo) {
      toast({ title: 'Assignment Required', description: 'Please assign the task to an employee.', variant: 'destructive' });
      return;
    }
    
    setIsAiLoading(true);
    try {
      const result = await breakdownTask({ task: text });
      const batch = writeBatch(db);
      const assigneeEmail = employees.find(e => e.uid === assignedTo)?.email;

      if (!assigneeEmail) {
        toast({ title: 'Error', description: 'Could not find assignee email.', variant: 'destructive' });
        return;
      }
      
      result.subTasks.forEach(subTaskText => {
        const taskRef = doc(collection(db, 'tasks'));
        batch.set(taskRef, {
            text: subTaskText,
            completed: false,
            status: 'Not Started',
            summary: null,
            progress: 0,
            createdAt: serverTimestamp(),
            userId: user.uid,
            assignedTo: assignedTo,
            assigneeEmail: assigneeEmail,
            priority: priority || 'Medium',
            dueDate: dueDate || null,
        });
      });
      await batch.commit();

      toast({
        title: "AI Task Breakdown Complete",
        description: `${result.subTasks.length} sub-tasks have been created and assigned.`,
      });

    } catch (error) {
        console.error("AI task breakdown failed:", error);
        toast({ title: 'AI Error', description: 'Could not breakdown task.', variant: 'destructive' });
    } finally {
        setIsAiLoading(false);
    }
  };


  const handleToggleComplete = async (id: string, completed: boolean) => {
    const taskRef = doc(db, 'tasks', id);
    const newStatus = !completed ? 'Completed' : 'In Progress';
    const newProgress = !completed ? 100 : tasks.find(t => t.id === id)?.progress || 0;
    await updateDoc(taskRef, { completed: !completed, status: newStatus, progress: newProgress });
  };
  
  const handleUpdateTask = async (id: string, newText: string, newStatus: Task['status'], newSummary: string | null, newProgress: number, priority?: Priority, dueDate?: string | null) => {
    const taskRef = doc(db, 'tasks', id);
    const isCompleted = newStatus === 'Completed';
    const progress = isCompleted ? 100 : newProgress;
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
  };
  
  const handleDeleteTask = async (task: Task) => {
    const taskRef = doc(db, 'tasks', task.id);
    await deleteDoc(taskRef);
    toast({ title: 'Task deleted', description: `"${task.text}" has been removed.` });
  };

  const handleClearCompleted = async () => {
    const completedTasks = tasks.filter(task => task.status === 'Completed');
    if (completedTasks.length === 0) return;

    const batch = writeBatch(db);
    completedTasks.forEach(task => {
      batch.delete(doc(db, 'tasks', task.id));
    });
    await batch.commit();
    toast({ title: 'Completed tasks cleared', description: `${completedTasks.length} tasks have been removed.` });
  };

  const { activeTasks, completedTasks } = useMemo(() => {
    const active = tasks.filter((task) => task.status !== 'Completed');
    const completed = tasks.filter((task) => task.status === 'Completed');
    return { activeTasks: active, completedTasks: completed };
  }, [tasks]);

  if (loading) return <TaskListSkeleton />;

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
            <h1 className="text-3xl font-bold font-headline">Admin Dashboard</h1>
            <p className="text-muted-foreground">Assign and track all team tasks.</p>
          </div>
          <Button onClick={handleGenerateReport} disabled={isReportLoading}>
            {isReportLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Bot className="mr-2 h-4 w-4" />}
            Generate Report
          </Button>
        </div>
        
        <div className="mb-6">
            <AddTaskForm 
                onAddTask={handleAddTask} 
                onBreakdownTask={handleBreakdownTask}
                onSuggestAssignee={handleSuggestAssignee}
                employees={employees}
                isAiLoading={isAiLoading}
                suggestedAssignee={suggestedAssignee}
                suggestionReason={suggestionReason}
            />
        </div>
        
        <Dialog open={!!report} onOpenChange={() => setReport(null)}>
          <DialogContent className="sm:max-w-2xl">
              <DialogHeader>
                  <DialogTitle className="font-headline text-2xl flex items-center gap-2"><Bot className="h-6 w-6 text-primary"/> AI Progress Report</DialogTitle>
                  <DialogDescription>
                      Here is an AI-generated summary of your team's progress.
                  </DialogDescription>
              </DialogHeader>
              <div className="prose prose-sm dark:prose-invert max-h-[60vh] overflow-y-auto p-1">
                  {report && <ReactMarkdown>{report}</ReactMarkdown>}
              </div>
          </DialogContent>
        </Dialog>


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
                      onUpdateTask={handleUpdateTask}
                      canEdit={true}
                      canDelete={true}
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
                          onUpdateTask={handleUpdateTask}
                          canEdit={true}
                          canDelete={true}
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
