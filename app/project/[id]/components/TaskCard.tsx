// app/project/[id]/components/TaskCard.tsx
"use client";

import { Task } from "../page"; // Adjust path
import { useDrag } from 'react-dnd';
import { ItemTypes } from './dndItemTypes';
import { Avatar, AvatarFallback, AvatarImage } from "@/app/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/app/components/ui/tooltip";
import { GripVertical, UserCircle2 } from "lucide-react"; // Example icons

interface TaskCardProps {
  task: Task;
  onClick: () => void;
  currentUserId?: string;
  teamMembers: string[]; // Array of user IDs. You'll need to fetch their details.
}

// Mock function to get user initials - replace with actual data fetching/mapping
const getUserInitials = (userId: string, teamMembersDetails: any[] /* Array of user objects */) => {
  // In a real app, you'd have a way to get user details (name, avatar) from their ID
  // For now, just use a placeholder or the first two letters of the ID
  // const userDetail = teamMembersDetails.find(member => member.id === userId);
  // return userDetail ? `${userDetail.firstName?.charAt(0)}${userDetail.lastName?.charAt(0)}` : userId.substring(0, 2).toUpperCase();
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

  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div
            ref={preview} // Attach preview to the entire card
            onClick={onClick}
            className={`bg-card p-3 rounded-md shadow-sm hover:shadow-md cursor-pointer border-l-4
                        ${isDragging ? 'opacity-50 ring-2 ring-primary' : ''}
                        ${isUserAssigned ? 'border-primary' : `border-${getStatusColor(task.status).replace('bg-', '')}-500/50`} 
                        transition-all duration-150 ease-in-out`}
            style={{ borderColor: isUserAssigned ? 'var(--primary)' : undefined }} // Keep primary color for assigned user
          >
            <div className="flex justify-between items-start">
              <p className="text-sm font-medium text-foreground mb-1.5 line-clamp-2">{task.title}</p>
              <div ref={drag} className="text-muted-foreground hover:text-foreground cursor-grab p-1 -mr-1 -mt-1">
                  <GripVertical size={16} />
              </div>
            </div>
            
            <div className="flex justify-between items-center mt-2">
              <div className="flex -space-x-2">
                {task.assigneeIds.slice(0, 3).map((assigneeId) => (
                  <Avatar key={assigneeId} className="h-6 w-6 border-2 border-card">
                    {/* <AvatarImage src={`URL_TO_AVATAR_FOR_${assigneeId}`} /> */}
                    <AvatarFallback className="text-xs">
                      {getUserInitials(assigneeId, []) /* Pass actual team member details */}
                    </AvatarFallback>
                  </Avatar>
                ))}
                {task.assigneeIds.length > 3 && (
                  <Avatar className="h-6 w-6 border-2 border-card">
                    <AvatarFallback className="text-xs">+{task.assigneeIds.length - 3}</AvatarFallback>
                  </Avatar>
                )}
                 {task.assigneeIds.length === 0 && (
                    <div className="h-6 w-6 rounded-full border-2 border-dashed border-muted-foreground/50 flex items-center justify-center" title="Unassigned">
                        <UserCircle2 size={12} className="text-muted-foreground/70"/>
                    </div>
                 )}
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full text-white ${getStatusColor(task.status)}`}>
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