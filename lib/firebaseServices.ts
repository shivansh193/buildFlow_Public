// Firebase data services for Product Roadmap Application
import { db } from './firebase';
import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  limit,
  Timestamp,
  increment,
  serverTimestamp
} from 'firebase/firestore';
import { 
  User, 
  Project, 
  Task, 
  Milestone, 
  Activity, 
  Team, 
  DashboardStats 
} from './schema';

// User Services
export const getUserById = async (userId: string) => {
  const docRef = doc(db, 'users', userId);
  const userDoc = await getDoc(docRef);
  return userDoc.exists() ? userDoc.data() as User : null;
};

// Project Services
export const getProjects = async (userId: string) => {
  const q = query(
    collection(db, 'projects'),
    where('teamMembers', 'array-contains', userId),
    orderBy('lastUpdated', 'desc')
  );
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => ({ 
    id: doc.id, 
    ...doc.data() 
  })) as Project[];
};

export const getProjectById = async (projectId: string) => {
  const docRef = doc(db, 'projects', projectId);
  const projectDoc = await getDoc(docRef);
  return projectDoc.exists() ? { id: projectDoc.id, ...projectDoc.data() } as Project : null;
};

export const createProject = async (projectData: Omit<Project, 'id' | 'createdAt' | 'lastUpdated'>) => {
  const newProjectRef = doc(collection(db, 'projects'));
  const now = serverTimestamp();
  
  await setDoc(newProjectRef, {
    ...projectData,
    createdAt: now,
    lastUpdated: now
  });
  
  // Update dashboard stats
  const statsRef = doc(db, 'dashboardStats', projectData.createdBy);
  await updateDoc(statsRef, {
    totalProjects: increment(1),
    activeProjects: increment(1),
    lastUpdated: now
  });
    // Log activity
  await logActivity({
    type: 'project_update',
    projectId: newProjectRef.id,
    userId: projectData.createdBy,
    description: `created project "${projectData.name}"`,
    timestamp: Timestamp.now(),
  } as Omit<Activity, 'id'>);
  
  return newProjectRef.id;
};

// Task Services
export const getTasksByProject = async (projectId: string) => {
  const q = query(
    collection(db, 'tasks'),
    where('projectId', '==', projectId),
    orderBy('createdAt', 'desc')
  );
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => ({ 
    id: doc.id, 
    ...doc.data() 
  })) as Task[];
};

export const createTask = async (taskData: Omit<Task, 'id' | 'createdAt' | 'lastUpdated'>) => {
  const newTaskRef = doc(collection(db, 'tasks'));
  const now = serverTimestamp();
  
  await setDoc(newTaskRef, {
    ...taskData,
    createdAt: now,
    lastUpdated: now
  });
  
  // Update dashboard stats
  const statsRef = doc(db, 'dashboardStats', taskData.createdBy);
  await updateDoc(statsRef, {
    totalTasks: increment(1),
    activeTasks: increment(1),
    lastUpdated: now
  });
    // Log activity
  await logActivity({
    type: 'task_update',
    projectId: taskData.projectId,
    taskId: newTaskRef.id,
    userId: taskData.createdBy,
    description: `created task "${taskData.title}"`,
    timestamp: Timestamp.now(),
  } as Omit<Activity, 'id'>);
  
  return newTaskRef.id;
};

// Milestone Services
export const getMilestonesByProject = async (projectId: string) => {
  const q = query(
    collection(db, 'milestones'),
    where('projectId', '==', projectId),
    orderBy('date', 'asc')
  );
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => ({ 
    id: doc.id, 
    ...doc.data() 
  })) as Milestone[];
};

// Activity Services
export const getRecentActivities = async (userId: string, limitCount = 10) => {
  const q = query(
    collection(db, 'activities'),
    orderBy('timestamp', 'desc'),
    limit(limitCount)
  );
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => ({ 
    id: doc.id, 
    ...doc.data() 
  })) as Activity[];
};

export const logActivity = async (activityData: Omit<Activity, 'id'>) => {
  const newActivityRef = doc(collection(db, 'activities'));
  await setDoc(newActivityRef, activityData);
  return newActivityRef.id;
};

// Dashboard Stats Services
export const getDashboardStats = async (userId: string) => {
  const docRef = doc(db, 'dashboardStats', userId);
  const statsDoc = await getDoc(docRef);
  return statsDoc.exists() ? statsDoc.data() as DashboardStats : null;
};

// Helper function to initialize dashboard stats for a new user
export const initializeDashboardStats = async (userId: string) => {
  const statsRef = doc(db, 'dashboardStats', userId);
  const now = serverTimestamp();
  
  await setDoc(statsRef, {
    userId,
    totalProjects: 0,
    activeProjects: 0,
    completedProjects: 0,
    totalTasks: 0,
    activeTasks: 0,
    completedTasks: 0,
    teamMembers: 0,
    completionRate: 0,
    lastUpdated: now
  });
};

// Update the dashboard page to use this data
export const fetchDashboardData = async (userId: string) => {
  const stats = await getDashboardStats(userId);
  const projects = await getProjects(userId);
  const recentActivities = await getRecentActivities(userId);
  
  // Get project timeline data (recent milestones)
  const allMilestones: Milestone[] = [];
  for (const project of projects.slice(0, 3)) {
    const milestones = await getMilestonesByProject(project.id);
    allMilestones.push(...milestones);
  }
  
  // Sort milestones by date, newest first
  const sortedMilestones = allMilestones
    .sort((a, b) => {
      // Handle both Timestamp objects safely
      const dateA = a.date instanceof Timestamp ? a.date.toMillis() : a.date;
      const dateB = b.date instanceof Timestamp ? b.date.toMillis() : b.date;
      return new Date(dateB).getTime() - new Date(dateA).getTime();
    })
    .slice(0, 5);
  
  return {
    stats,
    recentProjects: projects.slice(0, 3),
    recentActivities,
    projectTimeline: sortedMilestones
  };
};
