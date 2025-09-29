"use client";

import { useState, useEffect, useCallback } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Plus, UserPlus, Sparkles, Loader2, Bot } from 'lucide-react';
import type { AppUser } from '@/lib/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { useDebounce } from '@/hooks/use-debounce';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';

interface AddTaskFormProps {
  onAddTask: (text: string, assignedTo?: string) => void;
  onBreakdownTask: (text: string, assignedTo?: string) => void;
  onSuggestAssignee: (text: string) => void;
  employees?: AppUser[];
  isAiLoading: boolean;
  suggestedAssignee?: string;
  suggestionReason?: string | null;
}

export function AddTaskForm({ 
  onAddTask, 
  onBreakdownTask, 
  onSuggestAssignee,
  employees = [], 
  isAiLoading,
  suggestedAssignee,
  suggestionReason
}: AddTaskFormProps) {
  const [text, setText] = useState('');
  const [assignedTo, setAssignedTo] = useState<string | undefined>(undefined);
  const showEmployeeSelect = employees.length > 0;
  const debouncedText = useDebounce(text, 500);

  useEffect(() => {
    if (debouncedText && employees.length > 0) {
      onSuggestAssignee(debouncedText);
    }
  }, [debouncedText, employees.length, onSuggestAssignee]);

  useEffect(() => {
    if (suggestedAssignee) {
      setAssignedTo(suggestedAssignee);
    }
  }, [suggestedAssignee]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim()) {
      onAddTask(text, assignedTo);
      setText('');
      // Do not reset assignee
    }
  };

  const handleBreakdown = (e: React.MouseEvent) => {
    e.preventDefault();
    if (text.trim()) {
      onBreakdownTask(text, assignedTo);
      setText('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };
  
  const canSubmit = text.trim() !== '' && (!showEmployeeSelect || assignedTo !== undefined);
  
  const getAssigneeLabel = () => {
    if (!assignedTo) return "Assign to...";
    const employee = employees.find(e => e.uid === assignedTo);
    return employee?.email || "Assign to...";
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
          placeholder={showEmployeeSelect ? "e.g. Launch new marketing campaign" : "e.g. Follow up with new client"}
          className="h-14 text-lg pl-5 pr-56 rounded-2xl shadow-lg focus-visible:ring-primary/50 focus-visible:ring-2 focus-visible:ring-offset-0"
          aria-label="New task input"
        />
        <div className="absolute top-1/2 right-3 -translate-y-1/2 flex items-center gap-2">
          {showEmployeeSelect && (
              <Select onValueChange={setAssignedTo} value={assignedTo}>
                <SelectTrigger className="w-[180px] h-10 rounded-xl bg-muted">
                    <div className="flex items-center gap-2 truncate">
                      <UserPlus className="h-4 w-4" />
                      <span className="truncate">{getAssigneeLabel()}</span>
                    </div>
                </SelectTrigger>
                <SelectContent>
                    {suggestionReason && (
                       <Popover>
                        <PopoverTrigger asChild>
                          <div className="px-2 py-1.5 text-xs text-muted-foreground flex items-center gap-2 cursor-help bg-blue-500/10 rounded-sm m-1">
                            <Bot className="h-4 w-4 text-blue-500" /> 
                            <span>AI Suggestion</span>
                          </div>
                        </PopoverTrigger>
                        <PopoverContent className="text-sm">
                          {suggestionReason}
                        </PopoverContent>
                       </Popover>
                    )}
                    {employees.map(emp => (
                        <SelectItem key={emp.uid} value={emp.uid}>
                            {emp.email}
                        </SelectItem>
                    ))}
                </SelectContent>
              </Select>
          )}

          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={handleBreakdown}
            className="rounded-xl h-10 w-10 text-primary hover:bg-primary/10"
            aria-label="Breakdown task with AI"
            disabled={!canSubmit || isAiLoading}
          >
            {isAiLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Sparkles className="h-5 w-5" />}
          </Button>

          <Button
            type="submit"
            size="icon"
            className="rounded-xl h-10 w-10 bg-primary hover:bg-primary/90"
            aria-label="Add task"
            disabled={!canSubmit || isAiLoading}
          >
            <Plus className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </form>
  );
}
