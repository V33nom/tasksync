"use client";

import { motion } from 'framer-motion';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Pencil, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Task } from '@/lib/types';
import EditTaskDialog from './edit-task-dialog';

interface TaskItemProps {
  task: Task;
  onToggleComplete: (id: string, completed: boolean) => void;
  onDelete: (task: Task) => void;
  onUpdateText: (id: string, newText: string) => void;
}

export default function TaskItem({ task, onToggleComplete, onDelete, onUpdateText }: TaskItemProps) {
  return (
    <div className="group flex items-center gap-3 p-3 my-1 rounded-2xl transition-colors hover:bg-muted/80">
      <Checkbox
        id={`task-${task.id}`}
        checked={task.completed}
        onCheckedChange={() => onToggleComplete(task.id, task.completed)}
        aria-label={task.completed ? 'Mark task as incomplete' : 'Mark task as complete'}
        className="h-6 w-6 rounded-full"
      />
      <label
        htmlFor={`task-${task.id}`}
        className={cn(
          "flex-1 text-base cursor-pointer transition-all",
          task.completed ? "text-muted-foreground line-through" : "text-foreground"
        )}
      >
        {task.text}
      </label>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <EditTaskDialog task={task} onUpdateText={onUpdateText}>
          <Button variant="ghost" size="icon" aria-label="Edit task">
            <Pencil className="h-4 w-4" />
          </Button>
        </EditTaskDialog>
        <Button variant="ghost" size="icon" onClick={() => onDelete(task)} aria-label="Delete task">
          <Trash2 className="h-4 w-4 text-destructive" />
        </Button>
      </div>
    </div>
  );
}
