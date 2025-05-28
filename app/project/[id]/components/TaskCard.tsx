// app/project/[id]/components/TaskCard.tsx
"use client";

import { Task } from "../page"; // Adjust path
import { useDrag } from 'react-dnd';
import { ItemTypes } from './dndItemTypes';
import { Avatar, AvatarFallback, AvatarImage } from "../../../components/ui/avatar"; // Corrected import path
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../../../components/ui/tooltip"; // Corrected import path
import { GripVertical, UserCircle2 } from "lucide-react";

interface TaskCardProps {
  task: Task;
  onClick: () => void;
  currentUserId?: string;
  teamMembers: string[];
}

const getUserInitials = (userId: string, teamMembersDetails: any[]) => {
  return userId.substring(0, 2).toUpperCase();
};

export function TaskCard({ task, onClick, currentUserId, teamMembers }: TaskCardProps) {
  const [{ isDragging }, drag, preview] = useDrag(() => ({
    type: ItemTypes.TASK,
    item: { id: task.id, currentColumnId: task.columnId },
    collect: (monitor) => ({
      isDragging: !!monitor.isDragging(),
    }),
  }), [task.id, task.columnId]);

  const isUserAssigned = task.assigneeIds.includes(currentUserId || "");

  const getStatusColor = (status: Task['status']) => {
    switch (status) {
      case 'Not Started': return 'bg-slate-400';
      case 'Ideating/Researching': return 'bg-blue-500';
      case 'Implementation': return 'bg-yellow-500';
      case 'Completed': return 'bg-green-500';
      default: return 'bg-gray-300';
    }
  };

  // Determine border color based on assignment and status
  let borderColorClass = `border-${getStatusColor(task.status).replace('bg-', '')}-500/50`;
  if (isUserAssigned) {
    borderColorClass = 'border-primary';
  }


  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div
            ref={preview}
            onClick={onClick}
            className={`bg-card p-3 rounded-md shadow-sm hover:shadow-md cursor-pointer border-l-4
                        ${isDragging ? 'opacity-50 ring-2 ring-primary' : ''}
                        ${borderColorClass} 
                        transition-all duration-150 ease-in-out flex flex-col justify-between h-full`} // Added flex flex-col for layout
            // Removed inline style for borderColor, relying on borderColorClass
          >
            {/* Top section: Title and Drag Handle */}
            <div className="flex justify-between items-start mb-2"> {/* Added mb-2 for spacing */}
              {/* Title container to enforce width for line-clamp */}
              <div className="flex-grow min-w-0 pr-2"> {/* Added min-w-0 and pr-2 */}
                <p className="text-sm font-medium text-foreground line-clamp-2 break-words"> {/* Ensured line-clamp-2 and break-words */}
                  {task.title}
                </p>
              </div>
              <div ref={drag} className="text-muted-foreground hover:text-foreground cursor-grab p-1 -ml-1 -mt-1 flex-shrink-0"> {/* Added flex-shrink-0 */}
                <GripVertical size={16} />
              </div>
            </div>

            {/* Bottom section: Assignees and Status - Pushed to bottom */}
            <div className="flex justify-between items-center mt-auto pt-2"> {/* Added mt-auto and pt-2 */}
              {/* Assignees container with flex-wrap and constrained width */}
              <div className="flex -space-x-2 flex-wrap items-center flex-grow min-w-0 mr-2"> {/* Added flex-wrap, min-w-0, mr-2 */}
                {task.assigneeIds.length === 0 && (
                  <div className="h-6 w-6 rounded-full border-2 border-dashed border-muted-foreground/50 flex items-center justify-center flex-shrink-0" title="Unassigned">
                    <UserCircle2 size={12} className="text-muted-foreground/70" />
                  </div>
                )}
                {task.assigneeIds.slice(0, 2).map((assigneeId) => ( // Limit to 2 visible, then +N
                  <Avatar key={assigneeId} className="h-6 w-6 border-2 border-card flex-shrink-0">
                    <AvatarFallback className="text-xs">
                      {getUserInitials(assigneeId, [])}
                    </AvatarFallback>
                  </Avatar>
                ))}
                {task.assigneeIds.length > 2 && ( // If more than 2 assignees
                  <Avatar className="h-6 w-6 border-2 border-card flex-shrink-0">
                    <AvatarFallback className="text-xs">+{task.assigneeIds.length - 2}</AvatarFallback>
                  </Avatar>
                )}
              </div>
              {/* Status badge with flex-shrink-0 to prevent it from being squeezed too much */}
              <span className={`text-xs px-2 py-0.5 rounded-full text-white whitespace-nowrap flex-shrink-0 ${getStatusColor(task.status)}`}> {/* Added whitespace-nowrap */}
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
            <p className="mt-0.5">Assigned to: {task.assigneeIds.map(id => getUserInitials(id, [])).join(', ')}</p>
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