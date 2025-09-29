"use client";

import { useState, type ReactNode, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { Task, Priority } from '@/lib/types';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Slider } from '../ui/slider';
import { validateWorkSummary } from '@/ai/flows/validate-work-summary-flow';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';

interface UpdateTaskDialogProps {
  task: Task;
  onUpdateTask: (id: string, newText: string, newStatus: Task['status'], newSummary: string | null, newProgress: number, priority?: Priority, dueDate?: string | null) => void;
  children: ReactNode;
}

export function UpdateTaskDialog({ task, onUpdateTask, children }: UpdateTaskDialogProps) {
  const [newStatus, setNewStatus] = useState<Task['status']>(task.status);
  const [newSummary, setNewSummary] = useState(task.summary ?? '');
  const [newProgress, setNewProgress] = useState(task.progress ?? 0);
  const [isOpen, setIsOpen] = useState(false);
  const [isAiValidating, setIsAiValidating] = useState(false);
  const [aiFeedback, setAiFeedback] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (newStatus === 'Completed') {
      setNewProgress(100);
    } else if (newStatus === 'Not Started' && task.status !== 'Not Started') {
        // If moved back to not started, reset progress unless it was already 0
        setNewProgress(0);
    }
  }, [newStatus, task.status]);


  const handleSubmit = async () => {
    setAiFeedback(null);
    if(newSummary.trim()) {
        setIsAiValidating(true);
        try {
            const validation = await validateWorkSummary({ taskText: task.text, workSummary: newSummary });
            if (!validation.isValid) {
                setAiFeedback(validation.feedback);
                setIsAiValidating(false);
                return;
            } else {
                 toast({ title: "AI Feedback", description: validation.feedback });
            }
        } catch (error) {
            console.error("AI validation failed", error);
            // Proceed without validation if AI fails
        }
        setIsAiValidating(false);
    }
    onUpdateTask(task.id, task.text, newStatus, newSummary, newProgress, task.priority, task.dueDate);
    setIsOpen(false);
  };

  const handleOpenChange = (open: boolean) => {
    if (open) {
      // Reset state when dialog opens
      setNewStatus(task.status);
      setNewSummary(task.summary ?? '');
      setNewProgress(task.progress ?? 0);
      setAiFeedback(null);
    }
    setIsOpen(open);
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="font-headline">Update Task Progress</DialogTitle>
          <DialogDescription>
            Update the status and provide a summary of your work on this task.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 space-y-6">
          <div>
            <p className="text-sm font-medium">Task</p>
            <p className="text-sm text-muted-foreground p-2 bg-muted rounded-md">{task.text}</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="update-task-status">Status</Label>
             <Select onValueChange={(value) => setNewStatus(value as Task['status'])} value={newStatus}>
                <SelectTrigger id="update-task-status">
                    <SelectValue placeholder="Select a status" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="Not Started">Not Started</SelectItem>
                    <SelectItem value="In Progress">In Progress</SelectItem>
                    <SelectItem value="Completed">Completed</SelectItem>
                </SelectContent>
              </Select>
          </div>
           <div className="space-y-2">
            <Label htmlFor="update-task-progress">Progress ({newProgress}%)</Label>
            <Slider
                id="update-task-progress"
                value={[newProgress]}
                onValueChange={(value) => setNewProgress(value[0])}
                max={100}
                step={10}
                disabled={newStatus === 'Completed'}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="update-task-summary">Work Summary</Label>
            <Textarea
              id="update-task-summary"
              value={newSummary}
              onChange={(e) => {
                setNewSummary(e.target.value);
                if (aiFeedback) setAiFeedback(null);
              }}
              placeholder="Add a summary of your progress..."
              rows={5}
            />
            {aiFeedback && (
                <Alert variant="destructive" className="mt-2">
                    <AlertDescription>{aiFeedback}</AlertDescription>
                </Alert>
            )}
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="secondary" disabled={isAiValidating}>
              Cancel
            </Button>
          </DialogClose>
          <Button type="submit" onClick={handleSubmit} disabled={isAiValidating}>
            {isAiValidating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Update Progress
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
