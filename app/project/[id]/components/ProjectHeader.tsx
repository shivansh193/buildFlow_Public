// app/project/[id]/components/ProjectHeader.tsx
"use client";

import { Button } from "@/app/components/ui/button";
import { ProjectData } from "../page"; // Adjust path if types are moved
import { PlusCircle, UserPlus, Settings, CheckCircle, Zap } from "lucide-react"; // Example icons

interface ProjectHeaderProps {
  project: ProjectData;
  onAddTeammate: () => void;
  onCreateTask: () => void;
  onConfigureColumns: () => void;
  onMarkComplete: (isComplete: boolean) => void;
  teamMemberCount: number;
  taskCount: number;
}

export function ProjectHeader({
  project,
  onAddTeammate,
  onCreateTask,
  onConfigureColumns,
  onMarkComplete,
  teamMemberCount,
  taskCount
}: ProjectHeaderProps) {
  return (
    <header className="bg-card/50 backdrop-blur-sm border-b border-border/50 p-4 md:p-6 sticky top-0 z-10">
      <div className="container mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground truncate max-w-md md:max-w-lg" title={project.name}>
            {project.name}
          </h1>
          <p className="text-sm text-muted-foreground mt-1 truncate max-w-md md:max-w-lg" title={project.summary}>
            {project.summary || "No summary provided."}
          </p>
          <div className="flex items-center gap-4 text-xs text-muted-foreground mt-2">
            <span>{teamMemberCount} Teammate{teamMemberCount !== 1 ? 's' : ''}</span>
            <span>•</span>
            <span>{taskCount} Task{taskCount !== 1 ? 's' : ''}</span>
            {project.isCompleted && <span className="text-green-500 font-semibold ml-2">• Completed</span>}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          <Button variant="outline" size="sm" onClick={onAddTeammate}>
            <UserPlus className="mr-2 h-4 w-4" /> Add Teammate
          </Button>
          <Button variant="default" size="sm" onClick={onCreateTask}>
            <PlusCircle className="mr-2 h-4 w-4" /> Create Task
          </Button>
          <Button variant="ghost" size="sm" onClick={onConfigureColumns}>
            <Settings className="mr-2 h-4 w-4" /> Configure Board
          </Button>
          <Button
            variant={project.isCompleted ? "destructive" : "secondary"}
            size="sm"
            onClick={() => onMarkComplete(!project.isCompleted)}
          >
            {project.isCompleted ? (
                <> <Zap className="mr-2 h-4 w-4" /> Mark as Active</>
            ) : (
                <> <CheckCircle className="mr-2 h-4 w-4" /> Mark as Complete</>
            )}
          </Button>
        </div>
      </div>
    </header>
  );
}