import { Card } from "@/app/components/ui/card";
import { Button } from "@/app/components/ui/button";
import { ScrollArea } from "@/app/components/ui/scroll-area";
import { fetchDashboardData } from "@/lib/firebaseServices";
import { Suspense } from "react";

// This component fetches and displays dashboard data
async function DashboardContent({ userId }: { userId: string }) {
  // In a real app, you would get the userId from the auth context
  const dashboardData = await fetchDashboardData(userId);
  const { stats, recentProjects, recentActivities, projectTimeline } =
    dashboardData;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center animate-fade-in">
        <div>
          <h1 className="text-2xl font-semibold text-foreground/90">
            Dashboard
          </h1>
          <p className="text-sm text-muted-foreground/70">
            Welcome back! Here's your project overview.
          </p>
        </div>
        <Button className="rounded-xl bg-primary/90 hover:bg-primary shadow-sm" onClick={()=>router.push('/chat')}>
          New Project
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in">
        {stats &&
          [
            {
              label: "Total Projects",
              value: stats.totalProjects.toString(),
              trend: "+3",
              color: "primary",
            },
            {
              label: "Active Tasks",
              value: stats.activeTasks.toString(),
              trend: "+5",
              color: "accent",
            },
            {
              label: "Team Members",
              value: stats.teamMembers.toString(),
              trend: "+1",
              color: "secondary",
            },
            {
              label: "Completed",
              value: stats.completionRate.toString() + "%",
              trend: "+12%",
              color: "muted",
            },
          ].map((stat, i) => (
            <Card
              key={i}
              className="p-4 bg-card/50 backdrop-blur-sm hover:bg-card/60 transition-all"
            >
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm text-muted-foreground/70">
                    {stat.label}
                  </p>
                  <p className="text-2xl font-semibold mt-1 text-foreground/90">
                    {stat.value}
                  </p>
                </div>
                <div
                  className={`text-xs bg-${stat.color}/20 text-${stat.color} px-2 py-1 rounded-lg`}
                >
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
            <h2 className="text-lg font-semibold text-foreground/90">
              Project Timeline
            </h2>
            <Button
              variant="outline"
              className="text-xs rounded-lg border-border/50"
            >
              View All
            </Button>
          </div>
          <ScrollArea className="h-[300px]">
            <div className="space-y-4">
              {projectTimeline && projectTimeline.length > 0 ? (
                projectTimeline.map((milestone, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-3 p-3 rounded-xl bg-background/50 hover:bg-background/70 transition-colors"
                  >
                    <div className="h-2 w-2 mt-2 rounded-full bg-primary/80" />
                    <div className="flex-1">
                      <div className="flex justify-between">
                        <p className="text-sm font-medium text-foreground/90">
                          {milestone.title}
                        </p>{" "}
                        <span className="text-xs text-muted-foreground/70">
                          {milestone.date instanceof Date
                            ? milestone.date.toLocaleDateString()
                            : new Date(
                                milestone.date.seconds * 1000
                              ).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground/70 mt-1">
                        {milestone.description}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-10 text-muted-foreground/70">
                  No milestones found
                </div>
              )}
            </div>
          </ScrollArea>
        </Card>

        {/* Activity Feed */}
        <Card className="bg-card/50 backdrop-blur-sm p-4 animate-slide-up delay-100">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-foreground/90">
              Recent Activity
            </h2>
            <Button
              variant="outline"
              className="text-xs rounded-lg border-border/50"
            >
              View All
            </Button>
          </div>
          <ScrollArea className="h-[300px]">
            <div className="space-y-4">
              {recentActivities && recentActivities.length > 0 ? (
                recentActivities.map((activity, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary/20 to-primary/40 flex items-center justify-center">
                      <div className="h-4 w-4 rounded-md bg-primary/80" />
                    </div>
                    <div>
                      <p className="text-sm text-foreground/90">
                        {activity.description}
                      </p>{" "}
                      <p className="text-xs text-muted-foreground/70">
                        {activity.timestamp instanceof Date
                          ? activity.timestamp.toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : new Date(
                              activity.timestamp.seconds * 1000
                            ).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-10 text-muted-foreground/70">
                  No recent activities
                </div>
              )}
            </div>
          </ScrollArea>
        </Card>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-slide-up delay-200">
        {recentProjects && recentProjects.length > 0 ? (
          recentProjects.map((project, i) => (
            <Card
              key={i}
              className="p-4 bg-card/50 backdrop-blur-sm hover:bg-card/60 transition-all group"
            >
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h3 className="font-medium text-foreground/90">
                    {project.name}
                  </h3>{" "}
                  <p className="text-xs text-muted-foreground/70">
                    Last updated{" "}
                    {project.lastUpdated instanceof Date
                      ? project.lastUpdated.toLocaleDateString()
                      : new Date(
                          project.lastUpdated.seconds * 1000
                        ).toLocaleDateString()}
                  </p>
                </div>
                <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary/20 to-primary/40 group-hover:from-primary/30 group-hover:to-primary/50 transition-all" />
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground/70">Progress</span>
                  <span className="text-foreground/90">
                    {project.progress}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-muted/30">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-primary/80 to-primary"
                    style={{ width: `${project.progress}%` }}
                  />
                </div>
              </div>
              <div className="mt-4 flex justify-between items-center">
                <div className="flex -space-x-2">
                  {project.teamMembers.slice(0, 3).map((memberId, j) => (
                    <div
                      key={j}
                      className="h-6 w-6 rounded-full ring-2 ring-background bg-muted"
                    />
                  ))}
                  {project.teamMembers.length > 3 && (
                    <div className="h-6 w-6 rounded-full ring-2 ring-background bg-muted flex items-center justify-center">
                      <span className="text-xs">
                        +{project.teamMembers.length - 3}
                      </span>
                    </div>
                  )}
                </div>
                <Button
                  variant="ghost"
                  className="text-xs h-8 px-3 rounded-lg hover:bg-primary/10"
                >
                  View Details
                </Button>
              </div>
            </Card>
          ))
        ) : (
          <div className="text-center py-10 text-muted-foreground/70 col-span-3">
            No projects found
          </div>
        )}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  // In a real app, you would get the userId from the auth context
  // For demo purposes, we're using a placeholder ID
  const mockUserId = "user123";

  return (
    <Suspense
      fallback={
        <div className="p-6 text-center">Loading dashboard data...</div>
      }
    >
      <DashboardContent userId={mockUserId} />
    </Suspense>
  );
}
