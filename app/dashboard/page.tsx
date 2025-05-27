"use client"; // This entire file will be a client component due to DashboardContent

import { Card } from "@/app/components/ui/card";
import { Button } from "@/app/components/ui/button";
import { ScrollArea } from "@/app/components/ui/scroll-area";
import { Suspense, useContext, useEffect, useState } from "react"; // Added useEffect, useState
import { useRouter } from "next/navigation";
import { db } from "@/lib/firebase";
import {
  doc,
  getDoc,
  collection,
  query,
  where,
  orderBy,
  Timestamp, // Import Timestamp
  getDocs,
} from "firebase/firestore";
import { AuthContext } from "@/app/context/authContext"; // Assuming this exports { user: YourUserType | null }

// Types for our data
interface Project {
  id: string;
  name: string; // Changed from title to name to match your chat page's productInfo
  summary: string; // Changed from description to summary
  features: any[]; // Assuming features from your chat page
  createdAt: Timestamp | Date | string; // Be more specific with Timestamp
  updatedAt: Timestamp | Date | string;
  userId: string; // Changed from ownerId to userId to match your chat page
  teamMembers: string[];
  timeline?: { // Optional timeline
    startDate?: Timestamp | Date | string;
    endDate?: Timestamp | Date | string;
  };
  isCompleted: boolean;
  tasks?: any[]; // Added tasks from chat page
}

interface User {
  uid: string; // Make sure User type has uid
  email: string;
  firstName: string;
  lastName: string;
  occupation?: string; // Optional fields
  experience?: string;
  role?: string;
  goals?: string;
  interests?: string;
  createdAt?: string;
  updatedAt?: string;
  projects?: string[];
}

interface DashboardStats {
  totalProjects: number;
  completedProjects: number;
  activeProjects: number;
  completionRate: number;
}

// --- Helper function to safely convert Firestore Timestamp or Date string to Date ---
function toDate(dateValue: Timestamp | Date | string | undefined): Date | null {
  if (!dateValue) return null;
  if (dateValue instanceof Timestamp) {
    return dateValue.toDate();
  }
  if (dateValue instanceof Date) {
    return dateValue;
  }
  if (typeof dateValue === 'string') {
    const parsedDate = new Date(dateValue);
    return !isNaN(parsedDate.getTime()) ? parsedDate : null;
  }
  // If it's a Firestore-like object from direct data() but not a Timestamp instance
  if (typeof dateValue === 'object' && 'seconds' in dateValue && 'nanoseconds' in dateValue) {
    return new Timestamp((dateValue as any).seconds, (dateValue as any).nanoseconds).toDate();
  }
  return null;
}


// --- DashboardContent Component (Client Component) ---
// "use client"; // No longer needed here as the whole file is client-side

interface DashboardContentProps {
  userId: string;
}

function DashboardContent({ userId }: DashboardContentProps) {
  const router = useRouter();
  const [userData, setUserData] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      setIsLoading(true);
      setError(null);
      if (!userId) {
        setError("User ID is not available.");
        setIsLoading(false);
        return;
      }

      try {
        // Fetch user data
        const userDocRef = doc(db, "users", userId);
        const userDocSnap = await getDoc(userDocRef);
        if (userDocSnap.exists()) {
          setUserData({ uid: userDocSnap.id, ...userDocSnap.data() } as User);
        } else {
          console.warn("User document not found for ID:", userId);
          // Set a default user or handle as an error
          setUserData({ uid: userId, email: "N/A", firstName: "User", lastName: "" });
        }

        // Fetch user's projects
        const projectsQuery = query(
          collection(db, "projects"),
          where("userId", "==", userId), // Ensure this field name matches your DB
          orderBy("updatedAt", "desc")
        );
        const querySnapshot = await getDocs(projectsQuery);
        const fetchedProjects: Project[] = [];
        querySnapshot.forEach((docSnap) => {
          // Make sure to handle project data structure carefully
          const data = docSnap.data();
          fetchedProjects.push({
            id: docSnap.id,
            name: data.name || "Untitled Project", // Fallback
            summary: data.summary || "No summary available.", // Fallback
            features: data.features || [],
            createdAt: data.createdAt, // Keep as is, will be handled by toDate
            updatedAt: data.updatedAt,
            userId: data.userId,
            teamMembers: data.teamMembers || [],
            timeline: data.timeline,
            isCompleted: data.isCompleted || false,
            tasks: data.tasks || []
          } as Project);
        });
        setProjects(fetchedProjects);
        console.log("Fetched projects:", fetchedProjects);

      } catch (e) {
        console.error("Error fetching dashboard data:", e);
        setError(e instanceof Error ? e.message : "An unknown error occurred while fetching data.");
      } finally {
        setIsLoading(false);
      }
    }

    fetchData();
  }, [userId]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-pulse">
            <div className="h-8 w-48 bg-muted rounded mb-2 mx-auto"></div>
            <div className="h-4 w-32 bg-muted/60 rounded mx-auto"></div>
          </div>
          <p className="mt-4 text-muted-foreground">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background p-6 flex items-center justify-center">
        <Card className="p-8 text-center bg-destructive/10 border-destructive">
          <h2 className="text-xl font-semibold mb-2 text-destructive-foreground">Error Loading Dashboard</h2>
          <p className="text-destructive-foreground/80">{error}</p>
          <Button onClick={() => window.location.reload()} className="mt-4">Try Again</Button>
        </Card>
      </div>
    );
  }

  if (!userData) { // Should ideally be caught by isLoading or error, but good as a fallback
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background p-6 flex items-center justify-center">
        <Card className="p-8 text-center">
          <h2 className="text-xl font-semibold mb-2">User data not available</h2>
          <p className="text-muted-foreground">Could not load user information.</p>
        </Card>
      </div>
    );
  }

  // Calculate stats and generate timeline/activities
  const stats = calculateStats(projects);
  const recentActivities = generateRecentActivities(projects);
  const projectTimeline = generateProjectTimeline(projects);
  const recentProjects = projects.slice(0, 6); // Show up to 6 recent projects

  function calculateProjectProgress(project: Project): number {
    if (project.isCompleted) return 100;

    const now = new Date();
    const startDate = toDate(project.timeline?.startDate || project.createdAt);
    const endDate = toDate(project.timeline?.endDate);

    if (!startDate) return 0; // Cannot calculate without a start date

    // If no end date, assume a default duration (e.g., 30 days) or handle differently
    const effectiveEndDate = endDate || new Date(startDate.getTime() + (30 * 24 * 60 * 60 * 1000));

    const totalDuration = effectiveEndDate.getTime() - startDate.getTime();
    if (totalDuration <= 0) return project.isCompleted ? 100 : 0; // Avoid division by zero or negative duration

    const elapsed = now.getTime() - startDate.getTime();

    if (elapsed <= 0) return 0;
    if (elapsed >= totalDuration) return project.isCompleted ? 100 : 90; // 90% if past end date but not completed

    return Math.min(90, Math.round((elapsed / totalDuration) * 100));
  }

  // Function to calculate dashboard stats
  function calculateStats(projects: Project[]): DashboardStats {
    const totalProjects = projects.length;
    const completedProjects = projects.filter(p => p.isCompleted).length;
    const activeProjects = totalProjects - completedProjects;
    const completionRate = totalProjects > 0 ? Math.round((completedProjects / totalProjects) * 100) : 0;
    
    return {
      totalProjects,
      completedProjects,
      activeProjects,
      completionRate
    };
  }

  // Function to generate recent activities from projects
  function generateRecentActivities(projects: Project[]) {
    const activities = [];
    const recentProjects = [...projects]
      .sort((a, b) => {
        const dateA = toDate(a.updatedAt);
        const dateB = toDate(b.updatedAt);
        if (!dateA || !dateB) return 0;
        return dateB.getTime() - dateA.getTime();
      })
      .slice(0, 5);
    
    recentProjects.forEach(project => {
      activities.push({
        description: `${project.isCompleted ? 'Completed' : 'Updated'} project: ${project.name}`,
        timestamp: project.updatedAt,
        type: project.isCompleted ? 'completion' : 'update'
      });
    });
    return activities;
  }

  // Function to generate project timeline
  function generateProjectTimeline(projects: Project[]) {
    const timeline = [];
    projects.forEach(project => {
      timeline.push({
        title: `Started: ${project.name}`,
        description: project.summary.substring(0, 100) + (project.summary.length > 100 ? '...' : ''),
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
    return timeline.sort((a, b) => {
      const dateA = toDate(a.date);
      const dateB = toDate(b.date);
      if (!dateA || !dateB) return 0;
      return dateB.getTime() - dateA.getTime();
    }).slice(0, 10);
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center animate-fade-in">
        <div>
          <h1 className="text-2xl font-semibold text-foreground/90">
            Welcome back, {userData.firstName || "User"}!
          </h1>
          <p className="text-sm text-muted-foreground/70">
            Here's your project overview and recent activity.
          </p>
        </div>
        <Button
          className="rounded-xl bg-primary/90 hover:bg-primary shadow-sm"
          onClick={() => router.push('/chat')} // Assuming '/chat' is your new project page
        >
          New Project
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in">
        {[
          { label: "Total Projects", value: stats.totalProjects.toString(), trendKey: "total" },
          { label: "Active Projects", value: stats.activeProjects.toString(), trendKey: "active" },
          { label: "Completed", value: stats.completedProjects.toString(), trendKey: "completed" },
          { label: "Success Rate", value: stats.completionRate.toString() + "%", trendKey: "rate" },
        ].map((stat, i) => {
          let trendText = "";
          let trendColor = "primary"; // Default color
          if (stat.trendKey === "total") {
            const newLastWeek = projects.filter(p => {
              const createdDate = toDate(p.createdAt);
              if (!createdDate) return false;
              const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
              return createdDate > weekAgo;
            }).length;
            trendText = `+${newLastWeek} this week`;
            trendColor = "primary";
          } else if (stat.trendKey === "active") {
            trendText = `${stats.activeProjects} ongoing`;
            trendColor = "accent";
          } else if (stat.trendKey === "completed") {
            trendText = `${stats.completedProjects} finished`;
            trendColor = "green"; // Using green for completed
          } else if (stat.trendKey === "rate") {
            trendText = stats.completionRate >= 75 ? "Excellent" : stats.completionRate >= 50 ? "Good" : "Improving";
            trendColor = stats.completionRate >= 75 ? "green" : stats.completionRate >= 50 ? "yellow" : "orange";
          }

          return (
            <Card key={i} className="p-4 bg-card/50 backdrop-blur-sm hover:bg-card/60 transition-all">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm text-muted-foreground/70">{stat.label}</p>
                  <p className="text-2xl font-semibold mt-1 text-foreground/90">{stat.value}</p>
                </div>
                {trendText && (
                  <div className={`text-xs bg-${trendColor}-500/20 text-${trendColor}-600 dark:text-${trendColor}-400 px-2 py-1 rounded-lg whitespace-nowrap`}>
                    {trendText}
                  </div>
                )}
              </div>
            </Card>
          );
        })}
      </div>


      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Project Timeline */}
        <Card className="lg:col-span-2 bg-card/50 backdrop-blur-sm p-4 animate-slide-up">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-foreground/90">Project Timeline</h2>
            <Button variant="outline" className="text-xs rounded-lg border-border/50" onClick={() => router.push('/projects')}>
              View All Projects
            </Button>
          </div>
          <ScrollArea className="h-[300px]">
            <div className="space-y-4">
              {projectTimeline.length > 0 ? (
                projectTimeline.map((milestone, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-background/50 hover:bg-background/70 transition-colors">
                    <div className={`h-2 w-2 mt-2 rounded-full ${milestone.type === 'completion' ? 'bg-green-500' : 'bg-primary/80'}`} />
                    <div className="flex-1">
                      <div className="flex justify-between">
                        <p className="text-sm font-medium text-foreground/90">{milestone.title}</p>
                        <span className="text-xs text-muted-foreground/70">
                           {toDate(milestone.date)?.toLocaleDateString() || 'N/A'}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground/70 mt-1">{milestone.description}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-10 text-muted-foreground/70">No project milestones yet.</div>
              )}
            </div>
          </ScrollArea>
        </Card>

        {/* Activity Feed */}
        <Card className="bg-card/50 backdrop-blur-sm p-4 animate-slide-up delay-100">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-foreground/90">Recent Activity</h2>
            {/* <Button variant="outline" className="text-xs rounded-lg border-border/50">View All</Button> */}
          </div>
          <ScrollArea className="h-[300px]">
            <div className="space-y-4">
              {recentActivities.length > 0 ? (
                recentActivities.map((activity, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${activity.type === 'completion' ? 'bg-gradient-to-br from-green-500/20 to-green-500/40' : 'bg-gradient-to-br from-primary/20 to-primary/40'}`}>
                      <div className={`h-4 w-4 rounded-md ${activity.type === 'completion' ? 'bg-green-500' : 'bg-primary/80'}`} />
                    </div>
                    <div>
                      <p className="text-sm text-foreground/90">{activity.description}</p>
                      <p className="text-xs text-muted-foreground/70">
                        {toDate(activity.timestamp)?.toLocaleTimeString([], {hour: "2-digit", minute: "2-digit"}) || 'N/A'}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-10 text-muted-foreground/70">No recent activity.</div>
              )}
            </div>
          </ScrollArea>
        </Card>
      </div>

      {/* Projects Grid */}
      <h2 className="text-xl font-semibold text-foreground/90 mt-6 mb-0">Your Recent Projects</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-slide-up delay-200">
        {recentProjects.length > 0 ? (
          recentProjects.map((project) => {
            const progress = calculateProjectProgress(project);
            return (
              <Card
                key={project.id}
                className="p-4 bg-card/50 backdrop-blur-sm hover:bg-card/60 transition-all group cursor-pointer flex flex-col justify-between"
                onClick={() => router.push(`/project/${project.id}`)} // Corrected path
              >
                <div>
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-medium text-foreground/90 line-clamp-1">{project.name}</h3>
                      <p className="text-xs text-muted-foreground/70">
                        Last updated: {toDate(project.updatedAt)?.toLocaleDateString() || 'N/A'}
                      </p>
                    </div>
                    <div className={`h-8 w-8 rounded-lg flex items-center justify-center text-white ${project.isCompleted ? 'bg-green-500' : 'bg-primary'} group-hover:opacity-80 transition-all`}>
                      {project.isCompleted ? '✓' : <div className="h-3 w-3 icon-[lucide--clipboard-list]" />} {/* Example icon placeholder */}
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground/70 mb-3 line-clamp-2 h-8">{project.summary}</p>
                </div>
                
                <div className="mt-auto"> {/* Pushes content below to the bottom */}
                  <div className="space-y-2 mb-3">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground/70">Progress</span>
                      <span className="text-foreground/90">{progress}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-muted/30">
                      <div
                        className={`h-full rounded-full ${project.isCompleted ? 'bg-gradient-to-r from-green-500 to-green-600' : 'bg-gradient-to-r from-primary/80 to-primary'}`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <div className="flex -space-x-2">
                      {project.teamMembers.slice(0, 3).map((memberId, j) => ( // Assuming teamMembers are user IDs or initials
                        <div key={j} className="h-6 w-6 rounded-full ring-2 ring-background bg-muted flex items-center justify-center text-xs font-semibold">
                          {/* You'd fetch member initials or images here in a real app */}
                          {typeof memberId === 'string' ? memberId.charAt(0).toUpperCase() : '?'} 
                        </div>
                      ))}
                      {project.teamMembers.length > 3 && (
                        <div className="h-6 w-6 rounded-full ring-2 ring-background bg-muted flex items-center justify-center text-xs">
                          +{project.teamMembers.length - 3}
                        </div>
                      )}
                    </div>
                    {project.isCompleted && (
                      <span className="text-xs text-green-600 font-medium bg-green-500/10 px-2 py-0.5 rounded">Completed</span>
                    )}
                  </div>
                </div>
              </Card>
            );
          })
        ) : (
          <div className="md:col-span-2 lg:col-span-3 text-center py-16 bg-card/30 rounded-lg">
            <div className="max-w-md mx-auto">
               <div className="h-24 w-24 mx-auto mb-4 rounded-full bg-gradient-to-br from-primary/10 to-primary/20 flex items-center justify-center">
                <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center text-primary text-2xl">
                  <div className="icon-[lucide--folder-plus]" /> {/* Example icon */}
                </div>
              </div>
              <h3 className="text-lg font-semibold text-foreground/90 mb-2">No projects yet</h3>
              <p className="text-muted-foreground/70 mb-6">
                Get started by creating your first project. Our AI will help you plan and organize everything.
              </p>
              <Button onClick={() => router.push('/chat')} className="rounded-xl px-6">
                Create Your First Project
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// --- DashboardPage (Main Exported Component) ---
export default function DashboardPage() {
  const { user } = useContext(AuthContext); // Get user from your AuthContext
  const router = useRouter();

  // This effect handles redirection if the user is not available.
  useEffect(() => {
    if (user === null) { // Check for explicit null to know auth state has resolved
      // router.push('/auth/signin'); // Or your login page
      // For now, let's assume AuthProvider handles loading state or redirects.
      // If user is null after AuthContext has initialized, it means not logged in.
    }
  }, [user, router]);

  if (user === undefined) { // Auth state not yet determined
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background p-6 flex items-center justify-center">
        <p className="text-muted-foreground">Authenticating...</p>
      </div>
    );
  }
  
  if (!user) { // Auth state resolved, and user is not logged in
     // You might want to redirect here or show a login prompt
     // router.push('/auth/signin'); // Uncomment and adjust if needed
     return (
        <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background p-6 flex flex-col items-center justify-center">
          <p className="text-muted-foreground mb-4">Please sign in to view your dashboard.</p>
          <Button onClick={() => router.push('/auth/signin')}>Sign In</Button>
        </div>
     );
  }

  return (
    // Suspense is generally for Server Components. Since DashboardContent is now client-side
    // and handles its own loading state, Suspense here might not be as critical
    // unless DashboardContent itself was code-split with React.lazy.
    // For simplicity, direct rendering or client-side loading is fine.
    <DashboardContent userId={user.uid} />
  );
}