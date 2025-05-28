// app/dashboard/DashboardContent.tsx (or your specific path for this client component)
"use client";

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { ScrollArea } from "../../components/ui/scroll-area";
import { useEffect, useState, useContext } from "react"; // Added useContext if you use AuthContext here
import { useRouter } from "next/navigation";
import { db } from "@/lib/firebase";
import {
  doc,
  getDoc,
  collection,
  query,
  where,
  orderBy,
  Timestamp,
  getDocs,
  DocumentData,
} from "firebase/firestore";
import { Copy, ExternalLink, Eye, FolderGit2, CheckCircle, Briefcase, Edit3, Activity, CalendarClock, Loader2 } from "lucide-react";
// If you are using AuthContext directly in this component:
// import { AuthContext } from "@/app/context/authContext";


// --- Local Type Definitions for Dashboard ---
interface DashboardFetchedProject {
  id: string;
  name: string;
  summary?: string;
  userId: string;
  teamMembers: string[];
  createdAt: Timestamp | Date | string;
  updatedAt: Timestamp | Date | string;
  isCompleted?: boolean;
  features?: any[]; // From your original Project type
  timeline?: { 
    startDate?: Timestamp | Date | string;
    endDate?: Timestamp | Date | string;
  };
  tasks?: any[];
}

interface DisplayProject extends DashboardFetchedProject {
  isPublished: boolean;
  shareableLink?: string; // Link to the user's public showcase: /showcase/[userId]
  publicProjectLink?: string; // Direct link to the published project: /published-project/[projectId]
  progress?: number;
}

interface User {
  uid: string;
  email?: string | null;
  firstName?: string;
  lastName?: string;
  displayName?: string; // Added for consistency
}

interface DashboardStats {
  totalProjects: number;
  completedProjects: number;
  activeProjects: number;
  completionRate: number;
}

interface ActivityItem {
    description: string;
    timestamp: Timestamp | Date | string;
    type: 'completion' | 'update' | 'creation'; // Added creation
}

interface TimelineMilestone {
    title: string;
    description: string;
    date: Timestamp | Date | string;
    type: 'start' | 'completion' | 'milestone'; // Added milestone
}
// --- End Local Type Definitions ---

function toDate(dateValue: Timestamp | Date | string | undefined): Date | null {
  if (!dateValue) return null;
  if (dateValue instanceof Timestamp) return dateValue.toDate();
  if (dateValue instanceof Date) return dateValue;
  if (typeof dateValue === 'string') {
    const parsedDate = new Date(dateValue);
    return !isNaN(parsedDate.getTime()) ? parsedDate : null;
  }
  if (typeof dateValue === 'object' && 'seconds' in dateValue && 'nanoseconds' in dateValue) {
    return new Timestamp((dateValue as any).seconds, (dateValue as any).nanoseconds).toDate();
  }
  return null;
}

interface DashboardContentProps {
  userId: string;
}

export default function DashboardContent({ userId }: DashboardContentProps) {
  const router = useRouter();
  const [userData, setUserData] = useState<User | null>(null);
  const [allProjects, setAllProjects] = useState<DisplayProject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  useEffect(() => {
    async function fetchData() {
      if (!userId) {
        setError("User ID is not available for fetching data.");
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      setError(null);

      try {
        const userDocRef = doc(db, "users", userId);
        const userDocSnap = await getDoc(userDocRef);
        if (userDocSnap.exists()) {
          const data = userDocSnap.data();
          setUserData({
            uid: userDocSnap.id,
            email: data.email || null,
            firstName: data.firstName || '',
            lastName: data.lastName || '',
            displayName: data.displayName || `${data.firstName || ''} ${data.lastName || ''}`.trim() || 'User',
          });
        } else {
          console.warn("User document not found for ID:", userId);
          setUserData({ uid: userId, displayName: "User" }); // Fallback
        }

        const projectsQuery = query(
          collection(db, "projects"),
          where("userId", "==", userId),
          orderBy("updatedAt", "desc")
        );
        const userProjectsSnapshot = await getDocs(projectsQuery);
        const fetchedDisplayProjects: DisplayProject[] = [];

        for (const projectDoc of userProjectsSnapshot.docs) {
          const projectData = projectDoc.data() as DashboardFetchedProject;
          let isProjectPublished = false;
          let shareUserLink = "";
          let publicProjLink = "";

          const publishedDocRef = doc(db, "publishedProjects", projectDoc.id);
          const publishedDocSnap = await getDoc(publishedDocRef);
          if (publishedDocSnap.exists()) {
            isProjectPublished = true;
            if (typeof window !== "undefined") {
                shareUserLink = `${window.location.origin}/showcase/${userId}`;
                publicProjLink = `${window.location.origin}/published-project/${projectDoc.id}`;
            }
          }
          
          const progress = calculateProjectProgress(projectData);

          fetchedDisplayProjects.push({
            ...projectData,
            id: projectDoc.id,
            isPublished: isProjectPublished,
            shareableLink: shareUserLink,
            publicProjectLink: publicProjLink,
            progress: progress,
          });
        }
        setAllProjects(fetchedDisplayProjects);
      } catch (e) {
        console.error("Error fetching dashboard data:", e);
        setError(e instanceof Error ? e.message : "An unknown error occurred.");
      } finally {
        setIsLoading(false);
      }
    }
    fetchData();
  }, [userId]);

  const handleCopyLink = (link: string, type: 'profile' | 'project') => {
    if (!link) {
        setToastMessage(`Link not available to copy.`);
        return;
    }
    navigator.clipboard.writeText(link)
      .then(() => {
        setToastMessage(`${type === 'profile' ? "User showcase" : "Project"} link copied!`);
      })
      .catch(err => {
        console.error("Failed to copy link: ", err);
        setToastMessage("Failed to copy link.");
      });
  };

  function calculateProjectProgress(project: DashboardFetchedProject): number {
    if (project.isCompleted) return 100;
    const now = new Date();
    const startDate = toDate(project.timeline?.startDate || project.createdAt);
    const endDate = toDate(project.timeline?.endDate);
    if (!startDate) return 0;
    const effectiveEndDate = endDate || new Date(startDate.getTime() + (30 * 24 * 60 * 60 * 1000)); // Default 30 days
    const totalDuration = effectiveEndDate.getTime() - startDate.getTime();
    if (totalDuration <= 0) return project.isCompleted ? 100 : 0;
    const elapsed = now.getTime() - startDate.getTime();
    if (elapsed <= 0) return 0;
    if (elapsed >= totalDuration) return project.isCompleted ? 100 : 90;
    return Math.min(90, Math.round((elapsed / totalDuration) * 100));
  }

  function calculateStats(projects: DisplayProject[]): DashboardStats {
    const totalProjects = projects.length;
    const completedProjects = projects.filter(p => p.isCompleted).length;
    const activeProjects = totalProjects - completedProjects;
    const completionRate = totalProjects > 0 ? Math.round((completedProjects / totalProjects) * 100) : 0;
    return { totalProjects, completedProjects, activeProjects, completionRate };
  }
  
  function generateRecentActivities(projects: DisplayProject[]): ActivityItem[] {
    const activities: ActivityItem[] = [];
    const recentSortedProjects = [...projects]
      .sort((a, b) => (toDate(b.updatedAt)?.getTime() || 0) - (toDate(a.updatedAt)?.getTime() || 0))
      .slice(0, 5);
    recentSortedProjects.forEach(project => {
      activities.push({
        description: `${project.isCompleted ? 'Completed' : 'Updated'} project: ${project.name}`,
        timestamp: project.updatedAt,
        type: project.isCompleted ? 'completion' : 'update'
      });
    });
    return activities;
  }

  function generateProjectTimeline(projects: DisplayProject[]): TimelineMilestone[] {
    const timeline: TimelineMilestone[] = [];
    projects.forEach(project => {
      timeline.push({
        title: `Started: ${project.name}`,
        description: (project.summary || '').substring(0, 100) + ((project.summary || '').length > 100 ? '...' : ''),
        date: project.createdAt,
        type: 'start'
      });
      if (project.isCompleted) {
        timeline.push({
          title: `Completed: ${project.name}`,
          description: `Successfully finished ${project.name}`,
          date: project.updatedAt,
          type: 'completion'
        });
      }
    });
    return timeline.sort((a, b) => (toDate(b.date)?.getTime() || 0) - (toDate(a.date)?.getTime() || 0))
                   .slice(0, 10);
  }

  const stats = calculateStats(allProjects);
  const recentActivities = generateRecentActivities(allProjects);
  const projectTimeline = generateProjectTimeline(allProjects);
  
  // Separate projects for display
  const activeProjects = allProjects.filter(p => !p.isPublished && !p.isCompleted).slice(0, 6);
  const publishedDisplayProjects = allProjects.filter(p => p.isPublished).slice(0, 6); // Show up to 6 most recent published

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background p-6 flex items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="ml-4 text-lg text-muted-foreground">Loading Dashboard...</p>
      </div>
    );
  }

  if (error) { /* ... error UI ... */ }
  if (!userData && !isLoading) { /* ... user not available UI ... */ }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background p-4 md:p-6 lg:p-8 space-y-8 selection:bg-primary/20">
      {toastMessage && (
        <div className="fixed top-5 right-5 bg-foreground text-background text-sm p-3 rounded-md shadow-lg z-50 animate-fade-in-down">
          {toastMessage}
        </div>
      )}

      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground/90">
            Welcome back, {userData?.displayName || userData?.firstName || "User"}!
          </h1>
          <p className="text-sm sm:text-md text-muted-foreground/80 mt-1">
            Here's your project dashboard.
          </p>
        </div>
        <Button
          className="rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 shadow-md self-start sm:self-center"
          onClick={() => router.push('/chat')}
        >
          <Edit3 className="mr-2 h-4 w-4" /> Create New Project
        </Button>
      </header>

      {/* Stats Grid (assuming defined elsewhere or to be added) */}
      {/* <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"> ... stats ... </div> */}


      {/* Published Projects Section */}
      {publishedDisplayProjects.length > 0 && (
        <section>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-2">
            <h2 className="text-xl sm:text-2xl font-semibold text-foreground/90 flex items-center">
              <CheckCircle className="mr-3 h-6 w-6 text-green-500" /> Published Showcases
            </h2>
            { userId && 
                <Button variant="ghost" size="sm" onClick={() => router.push(`/showcase/${userId}`)}>
                    View My Full Public Profile <ExternalLink className="ml-2 h-4 w-4"/>
                </Button>
            }
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {publishedDisplayProjects.map((project) => (
              <Card
                key={project.id}
                className="bg-card/70 backdrop-blur-md border-border/30 rounded-lg shadow-lg hover:shadow-primary/20 transition-shadow flex flex-col"
              >
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg text-primary line-clamp-1">{project.name}</CardTitle>
                  <CardDescription className="text-xs text-muted-foreground pt-1">
                    Published: {toDate(project.updatedAt)?.toLocaleDateString() || 'N/A'}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex-grow">
                  <p className="text-sm text-foreground/80 line-clamp-3 h-16">{project.summary}</p>
                </CardContent>
                <CardFooter className="flex flex-col gap-2 pt-3">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full border-primary/60 text-primary hover:bg-primary/10"
                    onClick={() => router.push(project.publicProjectLink!)}
                    disabled={!project.publicProjectLink}
                  >
                    <Eye className="mr-2 h-4 w-4" /> View Showcase
                  </Button>
                  <Button 
                    variant="secondary" 
                    size="sm" 
                    className="w-full"
                    onClick={() => handleCopyLink(project.publicProjectLink!, 'project')}
                    disabled={!project.publicProjectLink}
                  >
                    <Copy className="mr-2 h-4 w-4" /> Copy Project Link
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Active/Recent Projects Section */}
      <section className={publishedDisplayProjects.length > 0 ? "mt-10" : ""}> {/* Add margin if published projects are shown */}
        <h2 className="text-xl sm:text-2xl font-semibold text-foreground/90 mb-4 flex items-center">
          <FolderGit2 className="mr-3 h-6 w-6 text-primary/80" /> Your Active Projects
        </h2>
        {activeProjects.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeProjects.map((project) => (
              <Card
                key={project.id}
                className="bg-card/50 backdrop-blur-sm border-border/20 rounded-lg hover:shadow-xl hover:border-primary/30 transition-shadow cursor-pointer flex flex-col"
                onClick={() => router.push(`/project/${project.id}`)}
              >
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg text-foreground/90 line-clamp-1">{project.name}</CardTitle>
                  <CardDescription className="text-xs text-muted-foreground pt-1">
                    Last updated: {toDate(project.updatedAt)?.toLocaleDateString() || 'N/A'}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex-grow">
                  <p className="text-sm text-foreground/70 line-clamp-2 h-10 mb-4">{project.summary}</p>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Progress</span>
                      <span>{project.progress || 0}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-muted/50 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${project.isCompleted ? 'bg-green-500' : 'bg-primary'}`}
                        style={{ width: `${project.progress || 0}%` }}
                      />
                    </div>
                  </div>
                </CardContent>
                 <CardFooter className="pt-3">
                    {project.isCompleted && (
                      <span className="text-xs text-green-500 font-medium bg-green-500/10 px-2 py-0.5 rounded flex items-center">
                        <CheckCircle size={14} className="mr-1"/> Completed
                      </span>
                    )}
                    {!project.isCompleted && project.progress === 100 && ( // Assuming 100% progress but not marked complete
                         <span className="text-xs text-blue-500 font-medium bg-blue-500/10 px-2 py-0.5 rounded flex items-center">
                            Ready for Review
                        </span>
                    )}
                 </CardFooter>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-card/30 rounded-lg shadow-inner border border-border/20">
            <FolderGit2 className="w-16 h-16 text-muted-foreground/40 mx-auto mb-4" />
            <p className="text-lg text-muted-foreground">No active projects yet.</p>
            <p className="text-sm text-muted-foreground/80">Click "Create New Project" to get started!</p>
          </div>
        )}
      </section>

      {/* Main Content Grid - Timeline & Activity (Optional) */}
      {(projectTimeline.length > 0 || recentActivities.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-10">
            {projectTimeline.length > 0 && (
            <Card className="lg:col-span-2 bg-card/50 backdrop-blur-sm p-4">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold text-foreground/90 flex items-center">
                    <CalendarClock className="mr-2 h-5 w-5 text-primary/70"/> Project Timeline
                </h2>
                {/* <Button variant="outline" size="xs" className="rounded-lg border-border/50" onClick={() => router.push('/projects/all')}>
                View All
                </Button> */}
              </div>
              <ScrollArea className="h-[300px] pr-3">
                <div className="space-y-4">
                  {projectTimeline.map((milestone, i) => (
                    <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-background/60 hover:bg-background/80 transition-colors">
                      <div className={`h-2.5 w-2.5 mt-1.5 rounded-full ${milestone.type === 'completion' ? 'bg-green-500' : 'bg-primary/80'}`} />
                      <div className="flex-1">
                        <div className="flex justify-between items-center">
                          <p className="text-sm font-medium text-foreground/90">{milestone.title}</p>
                          <span className="text-xs text-muted-foreground/80">
                            {toDate(milestone.date)?.toLocaleDateString() || 'N/A'}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground/70 mt-0.5">{milestone.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </Card>
            )}

            {recentActivities.length > 0 && (
            <Card className={`bg-card/50 backdrop-blur-sm p-4 ${projectTimeline.length === 0 ? 'lg:col-span-3' : ''}`}> {/* Full width if no timeline */}
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold text-foreground/90 flex items-center">
                    <Activity className="mr-2 h-5 w-5 text-primary/70"/> Recent Activity
                </h2>
              </div>
              <ScrollArea className="h-[300px] pr-3">
                <div className="space-y-4">
                  {recentActivities.map((activity, i) => (
                    <div key={i} className="flex items-start gap-3">
                      <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${activity.type === 'completion' ? 'bg-gradient-to-br from-green-500/20 to-green-500/40' : 'bg-gradient-to-br from-primary/20 to-primary/40'}`}>
                        <div className={`h-4 w-4 rounded-md ${activity.type === 'completion' ? 'bg-green-500' : 'bg-primary/80'}`} />
                      </div>
                      <div>
                        <p className="text-sm text-foreground/90 leading-snug">{activity.description}</p>
                        <p className="text-xs text-muted-foreground/70 mt-0.5">
                          {toDate(activity.timestamp)?.toLocaleTimeString([], {hour: "2-digit", minute: "2-digit"}) || 'N/A'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </Card>
            )}
        </div>
      )}
    </div>
  );
}