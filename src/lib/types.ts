import type { Timestamp } from "firebase/firestore";

export type Priority = 'Low' | 'Medium' | 'High';

export interface Task {
  id: string;
  text: string;
  completed: boolean; // Retaining for now to avoid breaking existing logic, will be replaced by status
  status: 'Not Started' | 'In Progress' | 'Completed';
  summary: string | null;
  progress: number; // Percentage of completion (0-100)
  createdAt: Timestamp;
  userId: string; // The user who created the task
  assignedTo: string; // UID of the user the task is assigned to
  assigneeEmail: string; // Email of the user for display
  priority?: Priority;
  dueDate?: string | null;
}

export interface AppUser {
  uid: string;
  email: string | null;
  role: 'admin' | 'employee';
}
