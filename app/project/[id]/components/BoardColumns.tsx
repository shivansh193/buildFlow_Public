// app/project/[id]/components/BoardColumn.tsx
"use client";

import React from 'react'; // It's good practice to import React when using JSX/hooks
import { ProjectData, Task } from "../page"; // Adjust path
import { TaskCard } from "./TaskCard";
import { useDrop } from 'react-dnd';
import { ItemTypes } from './dndItemTypes'; // We'll define this
import { ScrollArea } from "@/app/components/ui/scroll-area";

interface BoardColumnProps {
  column: ProjectData['columns'][0];
  tasks: Task[];
  onTaskClick: (task: Task) => void;
  onMoveTask: (taskId: string, newColumnId: string) => void;
  currentUserId?: string;
  teamMembers: string[];
}

export function BoardColumn({
  column,
  tasks,
  onTaskClick,
  onMoveTask,
  currentUserId,
  teamMembers
}: BoardColumnProps) {
  const [{ isOver, canDrop }, drop] = useDrop(() => ({
    accept: ItemTypes.TASK,
    drop: (item: { id: string; currentColumnId: string }) => {
      if (item.currentColumnId !== column.id) {
        onMoveTask(item.id, column.id);
      }
    },
    collect: (monitor) => ({
      isOver: !!monitor.isOver(),
      canDrop: !!monitor.canDrop(),
    }),
  }), [column.id, onMoveTask]);

  return (
    <div
      ref={(node: HTMLDivElement | null) => {
        // This callback wrapper ensures the ref assignment is type-correct.
        // `drop` (the ConnectDropTarget) is called with the DOM node.
        // The callback itself implicitly returns `void` because it's a block
        // statement without an explicit return, satisfying React's RefCallback type.
        drop(node);
      }}
      className={`h-[calc(100vh-180px)] md:h-[calc(100vh-200px)] w-72 md:w-80 flex-shrink-0 rounded-lg p-3
                  ${isOver && canDrop ? 'bg-primary/10 ring-2 ring-primary' : 'bg-muted/30'}
                  transition-colors duration-200 ease-in-out`}
    >
      <div className="flex justify-between items-center mb-3">
        <h3 className="font-semibold text-sm text-foreground px-1">{column.name}</h3>
        <span className="text-xs text-muted-foreground bg-background px-2 py-0.5 rounded-full">
          {tasks.length}
        </span>
      </div>
      <ScrollArea className="h-[calc(100%-40px)] pr-2"> {/* Adjust height based on header */}
        <div className="space-y-3">
          {tasks.length === 0 && !isOver && (
            <div className="text-center text-xs text-muted-foreground pt-10">
              No tasks here yet.
              {canDrop && " Drop a task to add it."}
            </div>
          )}
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onClick={() => onTaskClick(task)}
              currentUserId={currentUserId}
              teamMembers={teamMembers} // Pass for assignee info
            />
          ))}
          {isOver && canDrop && (
            <div className="h-20 rounded-md border-2 border-dashed border-primary bg-primary/5 flex items-center justify-center text-sm text-primary">
              Drop Task Here
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}