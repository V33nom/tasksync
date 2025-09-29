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
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import type { Task } from '@/lib/types';
import { DialogTrigger } from '@radix-ui/react-dialog';

interface EditTaskDialogProps {
  task: Task;
  onUpdateText: (id: string, newText: string) => void;
  children: ReactNode;
}

export default function EditTaskDialog({ task, onUpdateText, children }: EditTaskDialogProps) {
  const [newText, setNewText] = useState(task.text);
  const [isOpen, setIsOpen] = useState(false);

  const handleSubmit = () => {
    onUpdateText(task.id, newText);
    setIsOpen(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="font-headline">Edit Task</DialogTitle>
          <DialogDescription>
            Make changes to your task here. Click save when you're done.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <Input
            id="edit-task-name"
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            className="col-span-3"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSubmit();
              }
            }}
          />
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
