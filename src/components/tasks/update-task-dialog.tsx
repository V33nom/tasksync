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
import type { Task } from '@/lib/types';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Slider } from '../ui/slider';

interface UpdateTaskDialogProps {
  task: Task;
  onUpdateTask: (id: string, newText: string, newStatus: Task['status'], newSummary: string | null, newProgress: number) => void;
  children: ReactNode;
}

export function UpdateTaskDialog({ task, onUpdateTask, children }: UpdateTaskDialogProps) {
  const [newStatus, setNewStatus] = useState<Task['status']>(task.status);
  const [newSummary, setNewSummary] = useState(task.summary ?? '');
  const [newProgress, setNewProgress] = useState(task.progress ?? 0);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (newStatus === 'Completed') {
      setNewProgress(100);
    } else if (newStatus === 'Not Started' && task.status !== 'Not Started') {
        // If moved back to not started, reset progress unless it was already 0
        setNewProgress(0);
    }
  }, [newStatus, task.status]);


  const handleSubmit = () => {
    onUpdateTask(task.id, task.text, newStatus, newSummary, newProgress);
    setIsOpen(false);
  };

  const handleOpenChange = (open: boolean) => {
    if (open) {
      // Reset state when dialog opens
      setNewStatus(task.status);
      setNewSummary(task.summary ?? '');
      setNewProgress(task.progress ?? 0);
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
              onChange={(e) => setNewSummary(e.target.value)}
              placeholder="Add a summary of your progress..."
              rows={5}
            />
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="secondary">
              Cancel
            </Button>
          </DialogClose>
          <Button type="submit" onClick={handleSubmit}>
            Update Progress
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
