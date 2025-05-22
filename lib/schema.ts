// Firebase Document Schema for Product Roadmap Application
import { Timestamp } from 'firebase/firestore';

// Firebase Timestamp type (for better type safety)
export type FirebaseTimestamp = Timestamp;

// User collection
interface User {
  id: string;              // Firebase Auth UID
  displayName: string;     // User's display name
  email: string;           // User's email
  photoURL?: string;       // User's profile photo URL
  role: 'admin' | 'member' | 'viewer';  // User role
  createdAt: FirebaseTimestamp;         // When the user was created
  lastActive: FirebaseTimestamp;        // When the user was last active
}

// Projects collection
interface Project {
  id: string;              // Unique project ID
  name: string;            // Project name
  description: string;     // Project description
  progress: number;        // Project progress percentage (0-100)
  status: 'active' | 'completed' | 'on-hold' | 'cancelled';
  startDate: FirebaseTimestamp;         // Project start date
  endDate?: FirebaseTimestamp;          // Project end date (if applicable)
  lastUpdated: FirebaseTimestamp;       // When the project was last updated
  teamMembers: string[];   // Array of user IDs assigned to this project
  createdBy: string;       // User ID of project creator
  createdAt: FirebaseTimestamp;         // When the project was created
}

// Tasks collection
interface Task {
  id: string;              // Unique task ID
  projectId: string;       // Reference to parent project
  title: string;           // Task title
  description: string;     // Task description
  status: 'todo' | 'in-progress' | 'review' | 'completed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  assignedTo: string[];    // Array of user IDs assigned to this task
  dueDate?: FirebaseTimestamp;          // Task due date (if applicable)
  completedAt?: FirebaseTimestamp;      // When the task was completed (if applicable)
  createdBy: string;       // User ID of task creator
  createdAt: FirebaseTimestamp;         // When the task was created
  lastUpdated: FirebaseTimestamp;       // When the task was last updated
}

// Milestones collection (for Project Timeline)
interface Milestone {
  id: string;              // Unique milestone ID
  projectId: string;       // Reference to parent project
  title: string;           // Milestone title
  description: string;     // Milestone description
  date: FirebaseTimestamp;              // Target date for milestone
  completedAt?: FirebaseTimestamp;      // When the milestone was completed (if applicable)
  status: 'upcoming' | 'completed' | 'delayed';
  createdAt: FirebaseTimestamp;         // When the milestone was created
}

// Activities collection (for Activity Feed)
interface Activity {
  id: string;              // Unique activity ID
  type: 'project_update' | 'task_update' | 'milestone_update' | 'comment' | 'user_joined';
  projectId?: string;      // Reference to related project (if applicable)
  taskId?: string;         // Reference to related task (if applicable)
  milestoneId?: string;    // Reference to related milestone (if applicable)
  userId: string;          // User who performed the activity
  description: string;     // Description of the activity
  timestamp: FirebaseTimestamp;         // When the activity occurred
  metadata?: any;          // Additional data related to the activity
}

// Teams collection
interface Team {
  id: string;              // Unique team ID
  name: string;            // Team name
  description: string;     // Team description
  members: string[];       // Array of user IDs in this team
  projects: string[];      // Array of project IDs assigned to this team
  createdBy: string;       // User ID of team creator
  createdAt: FirebaseTimestamp;         // When the team was created
}

// Stats document (for dashboard stats)
interface DashboardStats {
  userId: string;          // User this dashboard belongs to
  totalProjects: number;   // Total number of projects
  activeProjects: number;  // Number of active projects
  completedProjects: number; // Number of completed projects
  totalTasks: number;      // Total number of tasks
  activeTasks: number;     // Number of active tasks
  completedTasks: number;  // Number of completed tasks
  teamMembers: number;     // Number of team members
  completionRate: number;  // Overall completion rate
  lastUpdated: FirebaseTimestamp;       // When these stats were last updated
}

// Example of Firebase collections structure:
/*
- users/{userId}
- projects/{projectId}
- tasks/{taskId}
- milestones/{milestoneId}
- activities/{activityId}
- teams/{teamId}
- dashboardStats/{userId}
*/

export type {
  User,
  Project,
  Task,
  Milestone,
  Activity,
  Team,
  DashboardStats
};
