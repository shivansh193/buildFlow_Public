// app/project/[id]/components/TaskDetailModal.tsx
"use client";

import { useState, useEffect } from 'react';
import { Task, ProjectData } from "../page"; // Adjust path
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/app/components/ui/dialog";
import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import { Textarea } from "../../../components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../components/ui/select";
import { Label } from "../../../components/ui/label";
import { X, Trash2, User, Users } from "lucide-react";
// For multi-select assignees, you might need a component like `react-select` or build a custom one
// For simplicity, we'll use a basic list here or just display. True multi-select UI is more complex.

interface TaskDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  task: Task | null;
  onUpdateTask: (taskId: string, updates: Partial<Task>) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
  columns: ProjectData['columns'];
  teamMembers: string[]; // User IDs. You'd need to fetch their names for display.
  currentUserId?: string;
}

// Mock function to get user display name - replace with actual data fetching/mapping
const getUserDisplayName = (userId: string, teamDetails: any[]) => {
  // const userDetail = teamDetails.find(member => member.id === userId);
  // return userDetail ? userDetail.name : userId;
  return `User ${userId.substring(0,4)}`;
};

export function TaskDetailModal({
  isOpen,
  onClose,
  task,
  onUpdateTask,
  onDeleteTask,
  columns,
  teamMembers,
  currentUserId
}: TaskDetailModalProps) {
  const [editedTitle, setEditedTitle] = useState("");
  const [editedDescription, setEditedDescription] = useState("");
  const [editedStatus, setEditedStatus] = useState<Task['status']>('Not Started');
  const [editedAssigneeIds, setEditedAssigneeIds] = useState<string[]>([]);
  const [editedColumnId, setEditedColumnId] = useState("");

  const [isEditing, setIsEditing] = useState(false); // To toggle edit mode

  useEffect(() => {
    if (task) {
      setEditedTitle(task.title);
      setEditedDescription(task.description || "");
      setEditedStatus(task.status);
      setEditedAssigneeIds([...task.assigneeIds]);
      setEditedColumnId(task.columnId);
      setIsEditing(false); // Reset edit mode when task changes
    }
  }, [task]);

  if (!task) return null;

  const canEdit = task.assigneeIds.includes(currentUserId || "") || true; // Or project owner logic

  const handleSaveChanges = async () => {
    if (!canEdit) return;
    const updates: Partial<Task> = {
      title: editedTitle,
      description: editedDescription,
      status: editedStatus,
      assigneeIds: editedAssigneeIds,
      columnId: editedColumnId,
    };
    await onUpdateTask(task.id, updates);
    setIsEditing(false);
  };
  
  const handleDelete = async () => {
    if (!canEdit) return;
    await onDeleteTask(task.id);
    // onClose(); // Already handled in ProjectClientWrapper
  }

  // Basic multi-select for assignees (very simplified)
  const toggleAssignee = (userId: string) => {
    setEditedAssigneeIds(prev =>
      prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl bg-card text-foreground">
        <DialogHeader>
          <DialogTitle className="text-xl">{isEditing ? "Edit Task" : task.title}</DialogTitle>
          {!isEditing && task.description && (
            <DialogDescription className="mt-1 text-muted-foreground">{task.description}</DialogDescription>
          )}
        </DialogHeader>

        {isEditing ? (
          <div className="grid gap-4 py-4">
            <div>
              <Label htmlFor="title">Title</Label>
              <Input id="title" value={editedTitle} onChange={(e) => setEditedTitle(e.target.value)} className="mt-1 bg-background" />
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" value={editedDescription} onChange={(e) => setEditedDescription(e.target.value)} className="mt-1 bg-background" rows={4}/>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <Label htmlFor="status">Status</Label>
                    <Select value={editedStatus} onValueChange={(value) => setEditedStatus(value as Task['status'])}>
                        <SelectTrigger className="mt-1 bg-background"><SelectValue /></SelectTrigger>
                        <SelectContent>
                        {['Not Started', 'Ideating/Researching', 'Implementation', 'Completed'].map(s => (
                            <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                        </SelectContent>
                    </Select>
                </div>
                <div>
                    <Label htmlFor="column">Board Column</Label>
                    <Select value={editedColumnId} onValueChange={setEditedColumnId}>
                        <SelectTrigger className="mt-1 bg-background"><SelectValue /></SelectTrigger>
                        <SelectContent>
                        {columns.map(col => (
                            <SelectItem key={col.id} value={col.id}>{col.name}</SelectItem>
                        ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>
            <div>
                <Label>Assignees</Label>
                <div className="mt-1 space-y-2 p-2 border border-border rounded-md max-h-40 overflow-y-auto bg-background">
                    {teamMembers.map(memberId => ( // Assuming teamMembers is array of user IDs
                        <div key={memberId} className="flex items-center justify-between">
                            <span>{getUserDisplayName(memberId, [])}</span>
                            <input
                                type="checkbox"
                                checked={editedAssigneeIds.includes(memberId)}
                                onChange={() => toggleAssignee(memberId)}
                                className="form-checkbox h-4 w-4 text-primary rounded"
                            />
                        </div>
                    ))}
                    {teamMembers.length === 0 && <p className="text-xs text-muted-foreground">No team members in this project yet.</p>}
                </div>
            </div>
          </div>
        ) : (
          <div className="py-4 space-y-3 text-sm">
            <p><strong>Status:</strong> <span className={`px-2 py-0.5 rounded-full text-xs text-white ${
                task.status === 'Completed' ? 'bg-green-500' :
                task.status === 'Implementation' ? 'bg-yellow-500' :
                task.status === 'Ideating/Researching' ? 'bg-blue-500' : 'bg-slate-400'
            }`}>{task.status}</span></p>
            <p><strong>Column:</strong> {columns.find(c => c.id === task.columnId)?.name || 'N/A'}</p>
            <div>
                <strong>Assigned to:</strong>
                {task.assigneeIds.length > 0 ? (
                    <div className="flex flex-wrap gap-2 mt-1">
                        {task.assigneeIds.map(id => (
                            <span key={id} className="bg-muted text-muted-foreground px-2 py-1 rounded text-xs flex items-center">
                                <User size={12} className="mr-1"/> {getUserDisplayName(id, [])}
                            </span>
                        ))}
                    </div>
                ) : <span className="text-muted-foreground ml-1">Unassigned</span>}
            </div>
            <p><strong>Created:</strong> {task.createdAt?.toDate?.().toLocaleDateString() || 'N/A'}</p>
            <p><strong>Last Updated:</strong> {task.updatedAt?.toDate?.().toLocaleDateString() || 'N/A'}</p>
          </div>
        )}

        <DialogFooter className="sm:justify-between mt-2">
            <div>
                {canEdit && (
                    <Button variant="destructive" size="sm" onClick={handleDelete} className="mr-auto">
                        <Trash2 size={14} className="mr-1.5" /> Delete Task
                    </Button>
                )}
            </div>
            <div className="flex gap-2">
                <DialogClose asChild>
                    <Button variant="outline" size="sm" onClick={() => { setIsEditing(false); onClose(); }}>Close</Button>
                </DialogClose>
                {canEdit && (
                    isEditing ? (
                        <Button size="sm" onClick={handleSaveChanges}>Save Changes</Button>
                    ) : (
                        <Button size="sm" onClick={() => setIsEditing(true)}>Edit Task</Button>
                    )
                )}
            </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}