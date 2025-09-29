"use client";

import { ClipboardList, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface EmptyStateProps {
    onAddTask?: () => void;
}

export default function EmptyState({ onAddTask }: EmptyStateProps) {
  return (
    <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed shadow-sm mt-8" x-chunk="dashboard-02-chunk-1">
        <div className="flex flex-col items-center gap-4 text-center py-16">
            <ClipboardList className="h-16 w-16 text-muted-foreground" strokeWidth={1} />
            <h3 className="text-2xl font-bold tracking-tight font-headline">No tasks yet</h3>
            <p className="text-sm text-muted-foreground">
                { onAddTask ? "Get started by adding your first task." : "You have no tasks assigned to you." }
            </p>
            {onAddTask && (
                <Button className="mt-4" onClick={onAddTask}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add your first task
                </Button>
            )}
        </div>
    </div>
  );
}
