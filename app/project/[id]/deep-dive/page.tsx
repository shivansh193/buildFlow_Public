// app/project/[id]/deep-dive/page.tsx
import { db } from '@/lib/firebase';
import { doc, getDoc, DocumentData, Timestamp, collection, getDocs, query, orderBy } from 'firebase/firestore';
import { Metadata } from 'next';
import DeepDiveClientContent from './components/DeepDiveClientContent';
import { AuthProvider } from '@/app/context/authContext';
import { Suspense } from 'react';
import Link from 'next/link';
import { Button } from '../../../components/ui/button'; // Adjust path if needed
import { ArrowLeft } from 'lucide-react';

// --- Embedded Type Definitions (Adjusted for serializable dates) ---
export interface Task {
  id: string;
  title: string;
  description?: string;
  status: 'Not Started' | 'Ideating/Researching' | 'Implementation' | 'Completed';
  assigneeIds: string[];
  columnId: string;
  createdAt: string; // Changed from Timestamp to string (ISO date string)
  updatedAt: string; // Changed from Timestamp to string (ISO date string)
}

export interface ProjectColumn {
  id: string;
  name: string;
}

export interface ProjectData {
  id: string;
  name: string;
  summary?: string;
  userId: string;
  teamMembers: string[];
  columns: ProjectColumn[];
  createdAt: string; // Changed from Timestamp to string (ISO date string)
  updatedAt: string; // Changed from Timestamp to string (ISO date string)
  isCompleted?: boolean;
}

// Type for the data stored in 'projectDeepDives' collection for each project
export interface ProjectDeepDiveStoredData {
  projectId: string;
  marketResearch?: string;
  productDeepDive?: string;
  competitorAnalysis?: string;
  targetAudience?: string;
  keyDifferentiators?: string;
  updatedAt: string; // Changed from Timestamp to string (ISO date string)
}

// Type for the data stored in the new 'publishedProjects' collection
export interface PublishedProjectData {
  originalProjectId: string;
  name: string;
  summary?: string;
  ownerId: string;
  teamMembers: string[];
  publishedAt: string; // Changed from Timestamp to string (ISO date string)
  marketResearch?: string;
  productDeepDive?: string;
  competitorAnalysis?: string;
  targetAudience?: string;
  keyDifferentiators?: string;
}
// --- End Embedded Type Definitions ---

// Helper to safely convert Timestamp to ISO string
const toISOStringSafe = (timestamp: any): string => {
  if (timestamp instanceof Timestamp) {
    return timestamp.toDate().toISOString();
  }
  // If it's already a string (e.g., from a previous serialization or manual entry)
  if (typeof timestamp === 'string') {
    // Basic check if it looks like an ISO string, otherwise, might need more robust parsing
    if (/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(timestamp)) {
        return timestamp;
    }
  }
  // Fallback or if it's a Firestore-like object from direct data() but not a Timestamp instance
  if (timestamp && typeof timestamp === 'object' && 'seconds' in timestamp && 'nanoseconds' in timestamp) {
    return new Timestamp(timestamp.seconds, timestamp.nanoseconds).toDate().toISOString();
  }
  // Default for unexpected cases or if you want to indicate an invalid date
  return new Date(0).toISOString(); // Or throw an error, or return an empty string
};


async function getFullProjectData(projectId: string): Promise<{ project: ProjectData; tasks: Task[] } | null> {
  try {
    const projectDocRef = doc(db, 'projects', projectId);
    const projectSnap = await getDoc(projectDocRef);

    if (!projectSnap.exists()) {
      console.warn(`Project with ID ${projectId} not found.`);
      return null;
    }

    const projectData = projectSnap.data() as DocumentData;
    const projectBase: ProjectData = {
      id: projectSnap.id,
      name: projectData.name || 'Untitled Project',
      summary: projectData.summary || '',
      userId: projectData.userId,
      teamMembers: projectData.teamMembers || [],
      columns: projectData.columns && projectData.columns.length > 0 ? projectData.columns : [
        { id: 'col1', name: 'To Do' }, { id: 'col2', name: 'In Progress' }, { id: 'col3', name: 'Done' },
      ],
      createdAt: toISOStringSafe(projectData.createdAt), // CONVERT HERE
      updatedAt: toISOStringSafe(projectData.updatedAt), // CONVERT HERE
      isCompleted: projectData.isCompleted || false,
    };

    const tasksCollectionRef = collection(db, 'projects', projectId, 'tasks');
    const tasksQuery = query(tasksCollectionRef, orderBy('createdAt', 'asc'));
    const tasksSnap = await getDocs(tasksQuery);
    const tasks: Task[] = [];
    tasksSnap.forEach(taskDoc => {
      const taskData = taskDoc.data();
      tasks.push({
        id: taskDoc.id,
        title: taskData.title || 'Untitled Task',
        description: taskData.description || '',
        status: taskData.status || 'Not Started',
        assigneeIds: taskData.assigneeIds || [],
        columnId: taskData.columnId || projectBase.columns[0]?.id || 'col1',
        createdAt: toISOStringSafe(taskData.createdAt), // CONVERT HERE
        updatedAt: toISOStringSafe(taskData.updatedAt), // CONVERT HERE
      } as Task); // Cast might not be strictly needed if all fields match
    });

    return { project: projectBase, tasks };
  } catch (error) {
    console.error(`Error fetching full project data for deep dive (ID: ${projectId}):`, error);
    return null;
  }
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  // ... (generateMetadata logic remains the same)
  const data = await getFullProjectData(params.id);
  if (!data?.project) {
    return { title: 'Project Deep Dive Not Found' };
  }
  return { title: `Deep Dive: ${data.project.name}` };
}

export default async function DeepDivePage({ params }: { params: { id: string } }) {
  // ... (DeepDivePage logic remains the same, it just passes the converted data)
  const projectId = params.id;
  const initialData = await getFullProjectData(projectId);

  if (!initialData || !initialData.project) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-background via-muted/20 to-background p-6 text-foreground">
        <h1 className="text-2xl font-semibold text-destructive mb-4">Project Not Found</h1>
        <p className="text-muted-foreground">The project data for the deep dive could not be loaded or the project does not exist.</p>
        <Link href={`/dashboard`} className="mt-6">
          <Button variant="outline"><ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard</Button>
        </Link>
      </div>
    );
  }

  return (
    <AuthProvider>
        <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background text-foreground">
            <Suspense fallback={
                <div className="flex items-center justify-center min-h-screen">
                    <p className="text-xl text-muted-foreground">Loading Deep Dive...</p>
                </div>
            }>
                <DeepDiveClientContent 
                    initialProject={initialData.project} 
                    initialTasks={initialData.tasks} 
                />
            </Suspense>
        </div>
    </AuthProvider>
  );
}