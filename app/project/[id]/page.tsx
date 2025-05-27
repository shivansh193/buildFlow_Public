// app/project/[id]/page.tsx
import { Suspense } from 'react';

import { db } from '@/lib/firebase'; // Your Firebase config
import { doc, getDoc, DocumentData, Timestamp } from 'firebase/firestore';
import { Metadata } from 'next';
import { AuthProvider, useAuth } from '@/app/context/authContext'; // Assuming you need auth context here or in children
import ProjectClientWrapper from './components/ProjectClientWrapper'; // We'll create this

// Define your Project and Task types (can be in a separate types.ts file)
export interface Task {
  id: string;
  title: string;
  description?: string;
  status: 'Not Started' | 'Ideating/Researching' | 'Implementation' | 'Completed';
  assigneeIds: string[]; // User IDs
  columnId: string; // ID or name of the column it belongs to
  createdAt: Timestamp;
  updatedAt: Timestamp;
  // department?: string;
  // skillLevel?: string;
}

export interface ProjectData {
  id: string;
  name: string;
  summary?: string;
  userId: string; // Owner ID
  teamMembers: string[]; // Array of user IDs
  columns: Array<{ id: string; name: string }>; // Board columns
  createdAt: Timestamp;
  updatedAt: Timestamp;
  isCompleted?: boolean;
  // tasks will be fetched client-side or passed if small enough
}

async function getProjectData(projectId: string): Promise<ProjectData | null> {
  try {
    const projectDocRef = doc(db, 'projects', projectId);
    const projectSnap = await getDoc(projectDocRef);

    if (projectSnap.exists()) {
      const data = projectSnap.data() as DocumentData;
      // Basic transformation, ensure fields exist
      return {
        id: projectSnap.id,
        name: data.name || 'Untitled Project',
        summary: data.summary || '',
        userId: data.userId,
        teamMembers: data.teamMembers || [],
        // Default columns if not present in DB
        columns: data.columns || [
          { id: 'todo', name: 'To Do' },
          { id: 'research', name: 'Ideating/Researching' },
          { id: 'inprogress', name: 'Implementation' },
          { id: 'review', name: 'Review' },
          { id: 'done', name: 'Completed' },
        ],
        createdAt: data.createdAt || Timestamp.now(),
        updatedAt: data.updatedAt || Timestamp.now(),
        isCompleted: data.isCompleted || false,
      } as ProjectData;
    }
    return null;
  } catch (error) {
    console.error("Error fetching project data:", error);
    return null;
  }
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const project = await getProjectData(params.id);
  if (!project) {
    return { title: 'Project Not Found' };
  }
  return { title: `${project.name} | Project Dashboard` };
}


export default async function ProjectDetailPage({ params }: { params: { id: string } }) {
  const projectId = params.id;
  const project = await getProjectData(projectId);

  if (!project) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-background via-muted/20 to-background p-6">
        <h1 className="text-2xl font-semibold text-destructive mb-4">Project Not Found</h1>
        <p className="text-muted-foreground">The project you are looking for does not exist or you may not have access.</p>
        {/* Add a button to go back or to dashboard */}
      </div>
    );
  }

  // Since ProjectBoard and ProjectHeader will be client components and need context/state,
  // we can wrap them in a client component that takes initial server-fetched data.
  return (
    <AuthProvider> {/* If AuthContext is needed by children */}
      <div className="flex flex-col h-screen bg-gradient-to-br from-background via-muted/20 to-background">
        <Suspense fallback={<div className="p-6 text-center">Loading project details...</div>}>
          <ProjectClientWrapper initialProjectData={project} />
        </Suspense>
      </div>
    </AuthProvider>
  );
}