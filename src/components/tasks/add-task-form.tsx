"use client";

import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';

interface AddTaskFormProps {
  onAddTask: (text: string) => void;
}

export function AddTaskForm({ onAddTask }: AddTaskFormProps) {
  const [text, setText] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAddTask(text);
    setText('');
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
      className="sticky bottom-0 md:static bg-background/80 backdrop-blur-sm md:bg-transparent md:backdrop-blur-none py-4 px-2 -mx-2 md:p-0 md:m-0 z-10"
    >
      <div className="relative">
        <Input
          id="new-task-input"
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Add a new task..."
          className="h-14 text-lg pl-5 pr-16 rounded-2xl shadow-sm"
          aria-label="New task input"
        />
        <Button
          type="submit"
          size="icon"
          className="absolute top-1/2 right-3 -translate-y-1/2 rounded-xl h-10 w-10"
          aria-label="Add task"
          disabled={!text.trim()}
        >
          <Plus className="h-5 w-5" />
        </Button>
      </div>
    </form>
  );
}
