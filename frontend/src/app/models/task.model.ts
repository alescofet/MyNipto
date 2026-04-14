export interface Task {
  _id?: string;
  title: string;
  name: string; // Add name property for compatibility
  description?: string;
  emoji: string;
  tags?: string[];
  category?: 'gatos' | 'cocina' | 'limpieza' | 'basura' | 'ropa' | 'compras' | 'bano' | 'dormitorio' | 'salon' | 'mantenimiento' | 'jardin' | 'coche' | 'suelos';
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
    nextDueDate?: string; // Add nextDueDate to automation
  };
  scheduledDate?: string; // Add scheduledDate property
  dueDate?: string; // Add dueDate property
  intervalType?: 'daily' | 'weekly' | 'monthly'; // Add for compatibility
  intervalValue?: number; // Add for compatibility
  completed: boolean;
  completedAt?: string;
  completedBy?: {
    _id: string;
    username?: string;
    avatar?: string;
  } | null;
  createdAt: string;
  updatedAt: string;
  ui?: {
    processing?: boolean;
  };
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
