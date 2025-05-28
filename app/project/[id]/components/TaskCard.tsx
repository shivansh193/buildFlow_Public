// app/project/[id]/components/TaskCard.tsx
"use client";

import React from 'react'; // Import React
import { Task } from "../page"; // Adjust path
import { useDrag, DragSourceMonitor } from 'react-dnd'; // Import DragSourceMonitor for typing
import { ItemTypes } from './dndItemTypes';
import { Avatar, AvatarFallback } from "../../../components/ui/avatar"; // Removed AvatarImage if not used
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../../../components/ui/tooltip";
import { GripVertical, UserCircle2 } from "lucide-react";

interface TaskCardProps {
  task: Task;
  onClick: () => void;
  currentUserId?: string;
  teamMembers: string[]; // Kept for now, though not directly used in this snippet's logic
}

// Simplified getUserInitials as teamMembersDetails was unused
const getUserInitials = (userId: string): string => {
  // A more robust version might look up display names from teamMembers if it contained user objects
  return userId.substring(0, 2).toUpperCase();
};

// Define the type for the drag item
interface DragItem {
  id: string;
  currentColumnId: string;
  type: string; // Usually ItemTypes.TASK
}

export function TaskCard({ task, onClick, currentUserId, teamMembers }: TaskCardProps) {
  const [{ isDragging }, drag, preview] = useDrag(() => ({
    type: ItemTypes.TASK,
    item: { id: task.id, currentColumnId: task.columnId, type: ItemTypes.TASK } as DragItem, // Cast to DragItem
    collect: (monitor: DragSourceMonitor<DragItem, unknown>) => ({ // Type the monitor
      isDragging: !!monitor.isDragging(),
    }),
  }), [task.id, task.columnId]);

  const isUserAssigned = task.assigneeIds.includes(currentUserId || "");

  const getStatusBgClass = (status: Task['status']): string => {
    switch (status) {
      case 'Not Started': return 'bg-slate-400';
      case 'Ideating/Researching': return 'bg-blue-500';
      case 'Implementation': return 'bg-yellow-500';
      case 'Completed': return 'bg-green-500';
      default: return 'bg-gray-300';
    }
  };

  // Determine border color based on assignment and status
  const statusBgClass = getStatusBgClass(task.status); // e.g., "bg-blue-500"
  const colorNameAndShade = statusBgClass.replace('bg-', ''); // e.g., "blue-500"
  
  let borderColorClass = `border-${colorNameAndShade}/60`; // e.g., "border-blue-500/60" (Tailwind 3 JIT for opacity)
                                                         // Using 60% opacity as an example, adjust as needed
  if (isUserAssigned) {
    borderColorClass = 'border-primary'; // This should be a defined border color e.g., border-emerald-500
  }


  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div
            ref={(node) => {
              preview(node);
            }}
            onClick={onClick}
            className={`bg-card p-2 rounded-md shadow-sm hover:shadow-md cursor-pointer border-l-3
                        ${isDragging ? 'opacity-50 ring-2 ring-primary' : ''}
                        ${borderColorClass} 
                        transition-all duration-150 ease-in-out flex flex-col justify-between h-full`}
          >
            {/* Top section: Title and Drag Handle */}
            <div className="flex justify-between items-start mb-1.5">
              <div className="flex-grow min-w-0 pr-1.5">
                <p className="text-xs font-medium text-foreground line-clamp-2 break-words">
                  {task.title}
                </p>
              </div>
              <div
                ref={(node) => {
                  drag(node);
                }}
                className="text-muted-foreground hover:text-foreground cursor-grab p-0.5 -ml-0.5 -mt-0.5 flex-shrink-0"
              >
                <GripVertical size={12} />
              </div>
            </div>

            {/* Bottom section: Assignees and Status - Pushed to bottom */}
            <div className="flex justify-between items-center mt-auto pt-1.5">
              <div className="flex -space-x-1.5 flex-wrap items-center flex-grow min-w-0 mr-1.5">
                {task.assigneeIds.length === 0 && (
                  <div className="h-5 w-5 rounded-full border-2 border-dashed border-muted-foreground/50 flex items-center justify-center flex-shrink-0" title="Unassigned">
                    <UserCircle2 size={10} className="text-muted-foreground/70" />
                  </div>
                )}
                {task.assigneeIds.slice(0, 2).map((assigneeId) => (
                  <Avatar key={assigneeId} className="h-5 w-5 border-2 border-card flex-shrink-0">
                    <AvatarFallback className="text-xs">
                      {getUserInitials(assigneeId)}
                    </AvatarFallback>
                  </Avatar>
                ))}
                {task.assigneeIds.length > 2 && (
                  <Avatar className="h-5 w-5 border-2 border-card flex-shrink-0">
                    <AvatarFallback className="text-xs">+{task.assigneeIds.length - 2}</AvatarFallback>
                  </Avatar>
                )}
              </div>
              <span className={`text-xs px-1.5 py-0.5 rounded-full text-white whitespace-nowrap flex-shrink-0 ${getStatusBgClass(task.status)}`}>
                {task.status}
              </span>
            </div>
          </div>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-xs text-xs bg-popover text-popover-foreground p-2 rounded shadow-lg">
          <p className="font-semibold">{task.title}</p>
          {task.description && <p className="mt-1 text-muted-foreground line-clamp-3">{task.description}</p>}
          <p className="mt-1.5">Status: <span className="font-medium">{task.status}</span></p>
          {task.assigneeIds.length > 0 && (
            <p className="mt-0.5">Assigned to: {task.assigneeIds.map(id => getUserInitials(id)).join(', ')}</p>
          )}
          {!isUserAssigned && currentUserId && (
            <p className="mt-2 text-primary/80">Click to view details</p>
          )}
          {isUserAssigned && (
            <p className="mt-2 text-primary/80">This is your task. Click to view/edit.</p>
          )}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}