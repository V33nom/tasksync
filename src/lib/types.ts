import type { Timestamp } from "firebase/firestore";

export interface Task {
  id: string;
  text: string;
  completed: boolean;
  createdAt: Timestamp;
  userId: string; // The user who created the task (or is assigned to)
  assignedTo?: string; // UID of the user the task is assigned to
  assigneeEmail?: string; // Email of the user for display
}

export interface AppUser {
  uid: string;
  email: string | null;
  role: 'admin' | 'employee';
}
