"use client";

import { motion } from 'framer-motion';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Pencil, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Task } from '@/lib/types';
import EditTaskDialog from './edit-task-dialog';
import { Badge } from '../ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';

interface TaskItemProps {
  task: Task;
  onToggleComplete: (id: string, completed: boolean) => void;
  onDelete: (task: Task) => void;
  onUpdateText: (id: string, newText: string) => void;
  canEdit: boolean;
  canDelete: boolean;
}

export default function TaskItem({ task, onToggleComplete, onDelete, onUpdateText, canEdit, canDelete }: TaskItemProps) {
  const getInitials = (email: string | null | undefined) => {
    return email ? email.substring(0, 2).toUpperCase() : "??";
  };

  return (
    <div className="group flex items-center gap-4 p-3 my-1 rounded-2xl transition-colors hover:bg-muted/80">
      <Checkbox
        id={`task-${task.id}`}
        checked={task.completed}
        onCheckedChange={() => onToggleComplete(task.id, task.completed)}
        aria-label={task.completed ? 'Mark task as incomplete' : 'Mark task as complete'}
        className="h-6 w-6 rounded-full"
        disabled={!canEdit}
      />
      <div className="flex-1">
        <label
          htmlFor={`task-${task.id}`}
          className={cn(
            "text-base transition-all",
            task.completed ? "text-muted-foreground line-through" : "text-foreground",
            canEdit && "cursor-pointer"
          )}
        >
          {task.text}
        </label>
        {task.assigneeEmail && (
           <div className="flex items-center gap-2 mt-1">
             <Avatar className="h-5 w-5">
               <AvatarImage src={`https://avatar.vercel.sh/${task.assigneeEmail}.png`} />
               <AvatarFallback className="text-xs">{getInitials(task.assigneeEmail)}</AvatarFallback>
             </Avatar>
            <span className="text-xs text-muted-foreground">{task.assigneeEmail}</span>
           </div>
        )}
      </div>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        {canEdit && (
          <EditTaskDialog task={task} onUpdateText={onUpdateText}>
            <Button variant="ghost" size="icon" aria-label="Edit task">
              <Pencil className="h-4 w-4" />
            </Button>
          </EditTaskDialog>
        )}
        {canDelete && (
          <Button variant="ghost" size="icon" onClick={() => onDelete(task)} aria-label="Delete task">
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        )}
      </div>
    </div>
  );
}
