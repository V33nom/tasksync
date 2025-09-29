"use-client";

import { Button } from '@/components/ui/button';
import { Pencil, Trash2, Flag, Calendar } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Task, Priority } from '@/lib/types';
import EditTaskDialog from './edit-task-dialog';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Badge } from '../ui/badge';
import { UpdateTaskDialog } from './update-task-dialog';
import { format } from 'date-fns';

interface TaskItemProps {
  task: Task;
  onToggleComplete: (id: string, completed: boolean) => void;
  onDelete: (task: Task) => void;
  onUpdateTask: (id: string, newText: string, newStatus: Task['status'], newSummary: string | null, newProgress: number, priority?: Priority, dueDate?: string | null) => void;
  canEdit: boolean;
  canDelete: boolean;
}

export default function TaskItem({ task, onToggleComplete, onDelete, onUpdateTask, canEdit, canDelete }: TaskItemProps) {
  const getInitials = (email: string | null | undefined) => {
    return email ? email.substring(0, 2).toUpperCase() : "??";
  };
  
  const priorityColors: Record<Priority, string> = {
    'Low': 'text-green-500',
    'Medium': 'text-yellow-500',
    'High': 'text-red-500',
  }

  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'Completed';

  const DialogComponent = canEdit ? EditTaskDialog : UpdateTaskDialog;

  return (
    <DialogComponent task={task} onUpdateTask={onUpdateTask}>
      <div className="group flex items-center gap-4 p-3 my-1 rounded-2xl transition-colors hover:bg-muted/80 cursor-pointer">
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <p
              className={cn(
                "text-base transition-all",
                task.status === 'Completed' ? "text-muted-foreground line-through" : "text-foreground",
              )}
            >
              {task.text}
            </p>
             <Badge variant={task.status === 'Completed' ? 'secondary' : 'default'}
                className={cn("text-xs font-medium", 
                task.status === 'Not Started' && 'bg-yellow-500/20 text-yellow-700 border-yellow-500/0',
                task.status === 'In Progress' && 'bg-blue-500/20 text-blue-700 border-blue-500/0',
                task.status === 'Completed' && 'bg-green-500/20 text-green-700 border-green-500/0',
              )}>
              {task.status}
            </Badge>
          </div>
          <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
            {task.priority && (
                <div className={cn("flex items-center gap-1", priorityColors[task.priority])}>
                    <Flag className="h-3 w-3"/>
                    <span>{task.priority}</span>
                </div>
            )}
            {task.dueDate && (
                 <div className={cn("flex items-center gap-1", isOverdue && "text-red-500 font-semibold")}>
                    <Calendar className="h-3 w-3"/>
                    <span>{format(new Date(task.dueDate), "MMM dd")}</span>
                </div>
            )}
            { task.progress > 0 && task.status !== 'Completed' && (
                <p>{task.progress}% complete</p>
            )}
          </div>
          {task.assigneeEmail && (
             <div className="flex items-center gap-2 mt-2">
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
            <Button variant="ghost" size="icon" aria-label="Edit task" className="pointer-events-auto">
                <Pencil className="h-4 w-4" />
            </Button>
          )}
          {canDelete && (
            <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); onDelete(task); }} aria-label="Delete task" className="pointer-events-auto">
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          )}
        </div>
      </div>
    </DialogComponent>
  );
}
