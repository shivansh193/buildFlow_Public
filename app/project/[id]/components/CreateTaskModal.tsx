// app/project/[id]/components/CreateTaskModal.tsx
"use client";

import { useState, useEffect } from 'react';
import { Task, ProjectData } from "../page"; // Adjust path
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/app/components/ui/dialog";
import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import { Textarea } from "@/app/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/app/components/ui/select";
import { Label } from "@/app/components/ui/label";
import { PlusCircle } from 'lucide-react';

interface CreateTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateTask: (taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  columns: ProjectData['columns'];
  teamMembers: string[]; // User IDs
  projectId: string;
}

// Mock function to get user display name
const getUserDisplayName = (userId: string, teamDetails: any[]) => `User ${userId.substring(0,4)}`;

export function CreateTaskModal({
  isOpen,
  onClose,
  onCreateTask,
  columns,
  teamMembers,
  projectId
}: CreateTaskModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<Task['status']>('Not Started');
  const [assigneeIds, setAssigneeIds] = useState<string[]>([]);
  const [columnId, setColumnId] = useState<string>("");

  useEffect(() => {
    if (isOpen) {
      setTitle("");
      setDescription("");
      setStatus('Not Started');
      setAssigneeIds([]);
      if (columns.length > 0) {
        setColumnId(columns[0].id); // Default to first column
      }
    }
  }, [isOpen, columns]);

  const handleSubmit = async () => {
    if (!title.trim() || !columnId) {
      alert("Title and column are required.");
      return;
    }
    const taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt'> = {
      title,
      description,
      status,
      assigneeIds,
      columnId,
      // department, skillLevel etc. can be added here if needed
    };
    await onCreateTask(taskData);
    // onClose(); // ProjectClientWrapper will close it
  };

  const toggleAssignee = (userId: string) => {
    setAssigneeIds(prev =>
      prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg bg-card text-foreground">
        <DialogHeader>
          <DialogTitle className="flex items-center"><PlusCircle size={20} className="mr-2"/>Create New Task</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div>
            <Label htmlFor="task-title">Title</Label>
            <Input id="task-title" value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 bg-background" />
          </div>
          <div>
            <Label htmlFor="task-description">Description (Optional)</Label>
            <Textarea id="task-description" value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1 bg-background" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
                <Label htmlFor="task-status">Initial Status</Label>
                <Select value={status} onValueChange={(value) => setStatus(value as Task['status'])}>
                    <SelectTrigger className="mt-1 bg-background"><SelectValue /></SelectTrigger>
                    <SelectContent>
                    {['Not Started', 'Ideating/Researching', 'Implementation'].map(s => ( // 'Completed' usually not an initial status
                        <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                    </SelectContent>
                </Select>
            </div>
            <div>
                <Label htmlFor="task-column">Board Column</Label>
                <Select value={columnId} onValueChange={setColumnId} disabled={columns.length === 0}>
                    <SelectTrigger className="mt-1 bg-background"><SelectValue placeholder="Select column" /></SelectTrigger>
                    <SelectContent>
                    {columns.map(col => (
                        <SelectItem key={col.id} value={col.id}>{col.name}</SelectItem>
                    ))}
                    </SelectContent>
                </Select>
            </div>
          </div>
          <div>
              <Label>Assign To (Optional)</Label>
              <div className="mt-1 space-y-2 p-2 border border-border rounded-md max-h-32 overflow-y-auto bg-background">
                  {teamMembers.map(memberId => (
                      <div key={memberId} className="flex items-center justify-between">
                          <span>{getUserDisplayName(memberId, [])}</span>
                          <input
                              type="checkbox"
                              checked={assigneeIds.includes(memberId)}
                              onChange={() => toggleAssignee(memberId)}
                              className="form-checkbox h-4 w-4 text-primary rounded"
                          />
                      </div>
                  ))}
                  {teamMembers.length === 0 && <p className="text-xs text-muted-foreground">No team members to assign.</p>}
              </div>
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" onClick={onClose}>Cancel</Button>
          </DialogClose>
          <Button onClick={handleSubmit} disabled={!title.trim() || !columnId}>
            Create Task
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}