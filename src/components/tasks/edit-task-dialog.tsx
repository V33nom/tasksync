"use client";

import { useState, type ReactNode } from 'react';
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
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import type { Task } from '@/lib/types';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Slider } from '../ui/slider';

interface EditTaskDialogProps {
  task: Task;
  onUpdateTask: (id: string, newText: string, newStatus: Task['status'], newSummary: string | null, newProgress: number) => void;
  children: ReactNode;
}

export default function EditTaskDialog({ task, onUpdateTask, children }: EditTaskDialogProps) {
  const [newText, setNewText] = useState(task.text);
  const [newStatus, setNewStatus] = useState<Task['status']>(task.status);
  const [newSummary, setNewSummary] = useState(task.summary ?? '');
  const [newProgress, setNewProgress] = useState(task.progress ?? 0);
  const [isOpen, setIsOpen] = useState(false);

  const handleSubmit = () => {
    onUpdateTask(task.id, newText, newStatus, newSummary, newProgress);
    setIsOpen(false);
  };

  const handleOpenChange = (open: boolean) => {
    if (open) {
      // Reset state when dialog opens
      setNewText(task.text);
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
          <DialogTitle className="font-headline">Edit Task</DialogTitle>
          <DialogDescription>
            Make changes to the task details and status.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="edit-task-text">Task Description</Label>
            <Input
              id="edit-task-text"
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-task-status">Status</Label>
             <Select onValueChange={(value) => setNewStatus(value as Task['status'])} value={newStatus}>
                <SelectTrigger id="edit-task-status">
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
            <Label htmlFor="edit-task-progress">Progress ({newProgress}%)</Label>
            <Slider
              id="edit-task-progress"
              value={[newProgress]}
              onValueChange={(value) => setNewProgress(value[0])}
              max={100}
              step={10}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-task-summary">Work Summary</Label>
            <Textarea
              id="edit-task-summary"
              value={newSummary}
              onChange={(e) => setNewSummary(e.target.value)}
              placeholder="Add a summary of the work completed..."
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
            Save changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
