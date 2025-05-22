import { Card } from "@/app/components/ui/card";
import { Button } from "@/app/components/ui/button";
import { ScrollArea } from "@/app/components/ui/scroll-area";
import { useState } from "react";
import { useEffect } from "react";
import { User, onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useRouter } from "next/navigation";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
export default function DashboardPage() {
    const router=useRouter();
    const [user, setUser] = useState<User | null>(null);
    const [projects, setProjects] = useState<any[]>([]);
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
          setUser(firebaseUser);
          if (firebaseUser) {
            const userRef = doc(db, 'projects', firebaseUser.uid);
            const docSnap = await getDoc(userRef);
            if (docSnap.exists()) {
              const userData = docSnap.data();
              console.log(userData);
              setProjects(userData.projects);
            }
          }
        });
      
        return () => unsubscribe();
      }, []);
      
      

  if (!user) {
    router.push('/auth');
  }
  

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center animate-fade-in">
        <div>
          <h1 className="text-2xl font-semibold text-foreground/90">Dashboard</h1>
          <p className="text-sm text-muted-foreground/70">Welcome back! Here's your project overview.</p>
        </div>
        <Button className="rounded-xl bg-primary/90 hover:bg-primary shadow-sm" onClick={()=>router.push('/chat')}>
          New Project
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in">
        {[
          { label: "Total Projects", value: "12", trend: "+3", color: "primary" },
          { label: "Active Tasks", value: "28", trend: "+5", color: "accent" },
          { label: "Team Members", value: "8", trend: "+1", color: "secondary" },
          { label: "Completed", value: "64%", trend: "+12%", color: "muted" },
        ].map((stat, i) => (
          <Card key={i} className="p-4 bg-card/50 backdrop-blur-sm hover:bg-card/60 transition-all">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm text-muted-foreground/70">{stat.label}</p>
                <p className="text-2xl font-semibold mt-1 text-foreground/90">{stat.value}</p>
              </div>
              <div className={`text-xs bg-${stat.color}/20 text-${stat.color} px-2 py-1 rounded-lg`}>
                {stat.trend}
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Project Timeline */}
        <Card className="lg:col-span-2 bg-card/50 backdrop-blur-sm p-4 animate-slide-up">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-foreground/90">Project Timeline</h2>
            <Button variant="outline" className="text-xs rounded-lg border-border/50">
              View All
            </Button>
          </div>
          <ScrollArea className="h-[300px]">
            <div className="space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-background/50 hover:bg-background/70 transition-colors">
                  <div className="h-2 w-2 mt-2 rounded-full bg-primary/80" />
                  <div className="flex-1">
                    <div className="flex justify-between">
                      <p className="text-sm font-medium text-foreground/90">Project Milestone {i}</p>
                      <span className="text-xs text-muted-foreground/70">2h ago</span>
                    </div>
                    <p className="text-xs text-muted-foreground/70 mt-1">
                      Team completed the latest milestone ahead of schedule.
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </Card>

        {/* Activity Feed */}
        <Card className="bg-card/50 backdrop-blur-sm p-4 animate-slide-up delay-100">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-foreground/90">Recent Activity</h2>
            <Button variant="outline" className="text-xs rounded-lg border-border/50">
              View All
            </Button>
          </div>
          <ScrollArea className="h-[300px]">
            <div className="space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary/20 to-primary/40 flex items-center justify-center">
                    <div className="h-4 w-4 rounded-md bg-primary/80" />
                  </div>
                  <div>
                    <p className="text-sm text-foreground/90">User_{i} updated Task_{i}</p>
                    <p className="text-xs text-muted-foreground/70">10 min ago</p>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </Card>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-slide-up delay-200">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="p-4 bg-card/50 backdrop-blur-sm hover:bg-card/60 transition-all group">
            <div className="flex justify-between items-start mb-3">
              <div>
                <h3 className="font-medium text-foreground/90">Project {i}</h3>
                <p className="text-xs text-muted-foreground/70">Last updated 2h ago</p>
              </div>
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary/20 to-primary/40 group-hover:from-primary/30 group-hover:to-primary/50 transition-all" />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground/70">Progress</span>
                <span className="text-foreground/90">65%</span>
              </div>
              <div className="h-1.5 rounded-full bg-muted/30">
                <div className="h-full w-[65%] rounded-full bg-gradient-to-r from-primary/80 to-primary" />
              </div>
            </div>
            <div className="mt-4 flex justify-between items-center">
              <div className="flex -space-x-2">
                {[1, 2, 3].map((j) => (
                  <div key={j} className="h-6 w-6 rounded-full ring-2 ring-background bg-muted" />
                ))}
              </div>
              <Button variant="ghost" className="text-xs h-8 px-3 rounded-lg hover:bg-primary/10">
                View Details
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
} 