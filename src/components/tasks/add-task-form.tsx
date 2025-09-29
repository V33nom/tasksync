"use client";

import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Plus, UserPlus } from 'lucide-react';
import type { AppUser } from '@/lib/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

interface AddTaskFormProps {
  onAddTask: (text: string, assignedTo?: string) => void;
  employees?: AppUser[];
}

export function AddTaskForm({ onAddTask, employees = [] }: AddTaskFormProps) {
  const [text, setText] = useState('');
  const [assignedTo, setAssignedTo] = useState<string | undefined>(undefined);
  const showEmployeeSelect = employees.length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim()) {
      onAddTask(text, assignedTo);
      setText('');
      setAssignedTo(undefined); // Reset assignee
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };
  
  return (
    <form
      onSubmit={handleSubmit}
      className="w-full"
    >
      <div className="relative">
        <Input
          id="new-task-input"
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={showEmployeeSelect ? "e.g. Prepare quarterly report" : "e.g. Follow up with new client"}
          className="h-14 text-lg pl-5 pr-48 rounded-2xl shadow-lg focus-visible:ring-primary/50 focus-visible:ring-2 focus-visible:ring-offset-0"
          aria-label="New task input"
        />
        <div className="absolute top-1/2 right-3 -translate-y-1/2 flex items-center gap-2">
          {showEmployeeSelect && (
              <Select onValueChange={setAssignedTo} value={assignedTo}>
                <SelectTrigger className="w-[150px] h-10 rounded-xl bg-muted">
                    <UserPlus className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Assign to..." />
                </SelectTrigger>
                <SelectContent>
                    {employees.map(emp => (
                        <SelectItem key={emp.uid} value={emp.uid}>
                            {emp.email}
                        </SelectItem>
                    ))}
                </SelectContent>
              </Select>
          )}
          <Button
            type="submit"
            size="icon"
            className="rounded-xl h-10 w-10 bg-primary hover:bg-primary/90"
            aria-label="Add task"
            disabled={!text.trim() || (showEmployeeSelect && !assignedTo)}
          >
            <Plus className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </form>
  );
}
