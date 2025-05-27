// app/project/[id]/components/ProjectBoard.tsx
"use client";

import { ProjectData, Task } from "../page"; // Adjust path
import { BoardColumn } from "./BoardColumns";
import { ScrollArea, ScrollBar } from "@/app/components/ui/scroll-area"; // For horizontal scrolling

interface ProjectBoardProps {
  columns: ProjectData['columns'];
  tasks: Task[];
  onTaskClick: (task: Task) => void;
  onMoveTask: (taskId: string, newColumnId: string) => void;
  currentUserId?: string;
  teamMembers: string[]; // For passing to TaskCard for assignee info
}

export function ProjectBoard({
  columns,
  tasks,
  onTaskClick,
  onMoveTask,
  currentUserId,
  teamMembers
}: ProjectBoardProps) {
  if (!columns || columns.length === 0) {
    return <div className="p-10 text-center text-muted-foreground">Board columns are not configured. Please configure them.</div>;
  }
  
  return (
    <ScrollArea className="w-full whitespace-nowrap pb-4"> {/* Added pb-4 for scrollbar visibility */}
      <div className="flex gap-4 p-1"> {/* p-1 to prevent scrollbar overlap cutting content */}
        {columns.map((column) => (
          <BoardColumn
            key={column.id}
            column={column}
            tasks={tasks.filter((task) => task.columnId === column.id)}
            onTaskClick={onTaskClick}
            onMoveTask={onMoveTask}
            currentUserId={currentUserId}
            teamMembers={teamMembers}
          />
        ))}
      </div>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
}