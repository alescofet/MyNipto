export interface Task {
  _id?: string;
  title: string;
  name: string; // Add name property for compatibility
  description?: string;
  emoji: string;
  category?: 'gatos' | 'cocina' | 'limpieza' | 'basura' | 'ropa';
  room?: string; // Keep for backward compatibility
  points: number;
  household: string;
  assignedTo?: {
    _id: string;
    username: string;
    name: string; // Add name property
    email: string;
  };
  createdBy: string;
  automation?: {
    intervalType: 'daily' | 'weekly' | 'monthly';
    intervalValue: number;
  };
  scheduledDate?: string; // Add scheduledDate property
  dueDate?: string; // Add dueDate property
  intervalType?: 'daily' | 'weekly' | 'monthly'; // Add for compatibility
  intervalValue?: number; // Add for compatibility
  isCompleted: boolean;
  completedAt?: string;
  completedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaskCompletion {
  _id?: string;
  task: string;
  user: string;
  household: string;
  completedAt: Date;
  points: number;
  week: string;
  createdAt?: Date;
}