// app/project/[id]/components/ProjectClientWrapper.tsx
"use client";

import { useState, useEffect } from 'react';
import { ProjectHeader } from './ProjectHeader';    
import { ProjectBoard } from './ProjectBoard';
import { AddTeammateModal } from './AddTeammateModal';
import { CreateTaskModal } from './CreateTaskModal';
import { TaskDetailModal } from './TaskDetailModal';
import { ProjectData, Task } from '../page'; // Import types from parent
import { db } from '@/lib/firebase';
import { collection, query, where, orderBy, onSnapshot, doc, updateDoc, addDoc, serverTimestamp, deleteDoc, writeBatch } from 'firebase/firestore';
import { useAuth } from '@/app/context/authContext'; // Assuming this provides { user: User | null }
import { Button } from '@/app/components/ui/button'; // Your Shadcn button
import { DndProvider } from 'react-dnd'; // For drag and drop
import { HTML5Backend } from 'react-dnd-html5-backend'; // For drag and drop
import { AiGenerateTasksModal } from './AiGenerateTasksModal';
import { Wand2 } from 'lucide-react'; // For the button icon

interface ProjectClientWrapperProps {
  initialProjectData: ProjectData;
}

export default function ProjectClientWrapper({ initialProjectData }: ProjectClientWrapperProps) {
  const { user } = useAuth();
  const [project, setProject] = useState<ProjectData>(initialProjectData);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoadingTasks, setIsLoadingTasks] = useState(true);

  const [isAddTeammateModalOpen, setIsAddTeammateModalOpen] = useState(false);
  const [isCreateTaskModalOpen, setIsCreateTaskModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null); // For TaskDetailModal
  const [editingColumnConfig, setEditingColumnConfig] = useState(false);
  const [isAiGenerateTasksModalOpen, setIsAiGenerateTasksModalOpen] = useState(false);


  // Fetch tasks in real-time
  useEffect(() => {
    if (!project.id) return;
    setIsLoadingTasks(true);
    const tasksQuery = query(
      collection(db, 'projects', project.id, 'tasks'), // Assuming tasks as a subcollection
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(tasksQuery, (querySnapshot) => {
      const fetchedTasks: Task[] = [];
      querySnapshot.forEach((doc) => {
        fetchedTasks.push({ id: doc.id, ...doc.data() } as Task);
      });
      setTasks(fetchedTasks);
      setIsLoadingTasks(false);
    }, (error) => {
      console.error("Error fetching tasks:", error);
      setIsLoadingTasks(false);
    });

    return () => unsubscribe(); // Cleanup subscription
  }, [project.id]);

  // Handle adding a teammate
  const handleAddMultipleTasks = async (tasksData: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>[]) => {
    if (tasksData.length === 0) return;

    try {
      const batch = writeBatch(db);
      const tasksCollectionRef = collection(db, 'projects', project.id, 'tasks');

      tasksData.forEach(taskData => {
        const newTaskRef = doc(tasksCollectionRef); // Use doc() to get a new ref for each task
        batch.set(newTaskRef, {
          ...taskData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      await batch.commit();
      console.log(`${tasksData.length} AI generated tasks added.`);
      // Optionally, update local tasks state if not relying solely on onSnapshot for immediate UI feedback
      // setTasks(prevTasks => [...prevTasks, ...newlyAddedTasksFromBatchResponse]); // This is tricky with batch
    } catch (error) {
      console.error("Error adding multiple tasks:", error);
      alert("Failed to add AI generated tasks.");
    }
  };

  const handleAddTeammate = async (newTeammateId: string) => {
    if (project.teamMembers.includes(newTeammateId)) {
      alert("This user is already a teammate.");
      return;
    }
    const updatedTeamMembers = [...project.teamMembers, newTeammateId];
    try {
      const projectRef = doc(db, 'projects', project.id);
      await updateDoc(projectRef, {
        teamMembers: updatedTeamMembers,
        updatedAt: serverTimestamp()
      });
      setProject(prev => ({ ...prev!, teamMembers: updatedTeamMembers }));
      setIsAddTeammateModalOpen(false);
      // Consider sending a notification to the new teammate
    } catch (error) {
      console.error("Error adding teammate:", error);
      alert("Failed to add teammate.");
    }
  };

  // Handle creating a task
  const handleCreateTask = async (taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const tasksCollectionRef = collection(db, 'projects', project.id, 'tasks');
      await addDoc(tasksCollectionRef, {
        ...taskData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setIsCreateTaskModalOpen(false);
    } catch (error) {
      console.error("Error creating task:", error);
      alert("Failed to create task.");
    }
  };

  // Handle updating a task (status, assignment, etc.)
  const handleUpdateTask = async (taskId: string, updates: Partial<Task>) => {
    try {
      const taskRef = doc(db, 'projects', project.id, 'tasks', taskId);
      await updateDoc(taskRef, {
        ...updates,
        updatedAt: serverTimestamp(),
      });
      setSelectedTask(null); // Close modal if open
    } catch (error) {
      console.error("Error updating task:", error);
      alert("Failed to update task.");
    }
  };

  // Handle deleting a task
  const handleDeleteTask = async (taskId: string) => {
    if (!window.confirm("Are you sure you want to delete this task?")) return;
    try {
      const taskRef = doc(db, 'projects', project.id, 'tasks', taskId);
      await deleteDoc(taskRef);
      setSelectedTask(null); // Close modal if open
    } catch (error) {
      console.error("Error deleting task:", error);
      alert("Failed to delete task.");
    }
  };

  const handleTaskClick = (task: Task) => {
    setSelectedTask(task);
  };

  const handleColumnConfigChange = async (newColumns: Array<{ id: string; name: string }>) => {
    if (newColumns.length < 2 || newColumns.length > 10) {
        alert("Number of columns must be between 2 and 10.");
        return;
    }
    try {
        const projectRef = doc(db, 'projects', project.id);
        await updateDoc(projectRef, {
            columns: newColumns,
            updatedAt: serverTimestamp()
        });
        setProject(prev => ({ ...prev, columns: newColumns }));
        setEditingColumnConfig(false); // Close config UI
    } catch (error) {
        console.error("Error updating column configuration:", error);
        alert("Failed to update columns.");
    }
  };
  
  const handleMoveTask = async (taskId: string, newColumnId: string, newStatus?: Task['status']) => {
    const taskToMove = tasks.find(t => t.id === taskId);
    if (!taskToMove) return;

    let statusUpdate: Task['status'] = taskToMove.status; // Default to current status

    // Optional: map column ID to a default status if needed
    // For example, if moving to 'done' column, set status to 'Completed'
    const targetColumn = project.columns.find(col => col.id === newColumnId);
    if (targetColumn) {
        if (targetColumn.name.toLowerCase().includes('completed') || targetColumn.name.toLowerCase().includes('done')) {
            statusUpdate = 'Completed';
        } else if (targetColumn.name.toLowerCase().includes('implementation') || targetColumn.name.toLowerCase().includes('progress')) {
            statusUpdate = 'Implementation';
        } else if (targetColumn.name.toLowerCase().includes('research') || targetColumn.name.toLowerCase().includes('ideating')) {
            statusUpdate = 'Ideating/Researching';
        } else if (targetColumn.name.toLowerCase().includes('to do') || targetColumn.name.toLowerCase().includes('not started')) {
            statusUpdate = 'Not Started';
        }
    }
    if (newStatus) { // If a specific status is provided by the drop, use it
        statusUpdate = newStatus;
    }


    try {
        const taskRef = doc(db, 'projects', project.id, 'tasks', taskId);
        await updateDoc(taskRef, {
            columnId: newColumnId,
            status: statusUpdate, // Also update status based on column
            updatedAt: serverTimestamp()
        });
        // Optimistic update or rely on onSnapshot
    } catch (error) {
        console.error("Error moving task:", error);
        alert("Failed to move task.");
    }
  };

  const handleMarkProjectComplete = async (isComplete: boolean) => {
    try {
        const projectRef = doc(db, 'projects', project.id);
        await updateDoc(projectRef, {
            isCompleted: isComplete,
            updatedAt: serverTimestamp()
        });
        setProject(prev => ({ ...prev, isCompleted: isComplete }));
        // Optionally, if marking complete, update all non-completed tasks to 'Completed'
        if (isComplete) {
            const batch = writeBatch(db);
            tasks.forEach(task => {
                if (task.status !== 'Completed') {
                    const taskRef = doc(db, 'projects', project.id, 'tasks', task.id);
                    batch.update(taskRef, { status: 'Completed', updatedAt: serverTimestamp() });
                }
            });
            await batch.commit();
        }

    } catch (error) {
        console.error("Error updating project completion status:", error);
        alert("Failed to update project status.");
    }
  };


  if (!project) return <div>Loading project data...</div>; // Should be caught by parent if project is null

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="flex flex-col h-screen bg-gradient-to-br from-background via-muted/20 to-background text-foreground">
        <ProjectHeader
          project={project}
          onAddTeammate={() => setIsAddTeammateModalOpen(true)}
          onCreateTask={() => setIsCreateTaskModalOpen(true)}
          onConfigureColumns={() => setEditingColumnConfig(true)}
          onMarkComplete={handleMarkProjectComplete}
          teamMemberCount={project.teamMembers.length}
          taskCount={tasks.length}
        />
        <div className="p-4 md:px-6 flex justify-end">
            <Button variant="outline" size="sm" onClick={() => setIsAiGenerateTasksModalOpen(true)} >
                <Wand2 className="mr-2 h-4 w-4" /> AI Generate Tasks
            </Button>
        </div>
        <main className="flex-1 overflow-x-auto p-4 md:p-6">
          {editingColumnConfig ? (
            <ColumnConfiguration
                currentColumns={project.columns}
                onSave={handleColumnConfigChange}
                onCancel={() => setEditingColumnConfig(false)}
            />
          ) : isLoadingTasks ? (
            <div className="text-center py-10">Loading tasks...</div>
          ) : (
            <ProjectBoard
              columns={project.columns}
              tasks={tasks}
              onTaskClick={handleTaskClick}
              onMoveTask={handleMoveTask}
              currentUserId={user?.uid}
              teamMembers={project.teamMembers} // Pass team members for avatar display
            />
          )}
        </main>

        {isAddTeammateModalOpen && (
          <AddTeammateModal
            isOpen={isAddTeammateModalOpen}
            onClose={() => setIsAddTeammateModalOpen(false)}
            onAddTeammate={handleAddTeammate}
            currentTeamMembers={project.teamMembers}
            projectId={project.id}
          />
        )}

        {isCreateTaskModalOpen && (
          <CreateTaskModal
            isOpen={isCreateTaskModalOpen}
            onClose={() => setIsCreateTaskModalOpen(false)}
            onCreateTask={handleCreateTask}
            columns={project.columns}
            teamMembers={project.teamMembers} // Pass for assignee dropdown
            projectId={project.id}
          />
        )}

        {selectedTask && (
          <TaskDetailModal
            isOpen={!!selectedTask}
            onClose={() => setSelectedTask(null)}
            task={selectedTask}
            onUpdateTask={handleUpdateTask}
            onDeleteTask={handleDeleteTask}
            columns={project.columns}
            teamMembers={project.teamMembers}
            currentUserId={user?.uid}
          />
        )}
        {isAiGenerateTasksModalOpen && (
          <AiGenerateTasksModal
            isOpen={isAiGenerateTasksModalOpen}
            onClose={() => setIsAiGenerateTasksModalOpen(false)}
            project={project}
            onAddMultipleTasks={handleAddMultipleTasks}
          />
        )}
      </div>
    </DndProvider>
  );
}


// Placeholder for ColumnConfiguration component - create this in a new file
// app/project/[id]/components/ColumnConfiguration.tsx
interface ColumnConfigurationProps {
    currentColumns: Array<{ id: string; name: string }>;
    onSave: (newColumns: Array<{ id: string; name: string }>) => void;
    onCancel: () => void;
}

function ColumnConfiguration({ currentColumns, onSave, onCancel }: ColumnConfigurationProps) {
    const [columns, setColumns] = useState(currentColumns.map(col => ({...col}))); // Create a local copy

    const handleNameChange = (index: number, newName: string) => {
        const updated = [...columns];
        updated[index].name = newName;
        setColumns(updated);
    };

    const handleAddColumn = () => {
        if (columns.length < 10) {
            setColumns([...columns, { id: `col-${Date.now()}`, name: `New Column ${columns.length + 1}` }]);
        } else {
            alert("Maximum of 10 columns allowed.");
        }
    };

    const handleRemoveColumn = (index: number) => {
        if (columns.length > 2) {
            const updated = columns.filter((_, i) => i !== index);
            setColumns(updated);
        } else {
            alert("Minimum of 2 columns required.");
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(columns);
    };

    return (
        <div className="p-6 bg-card rounded-lg shadow-lg max-w-2xl mx-auto my-8">
            <h2 className="text-xl font-semibold mb-4">Configure Board Columns</h2>
            <form onSubmit={handleSubmit}>
                {columns.map((col, index) => (
                    <div key={col.id || index} className="flex items-center gap-2 mb-3">
                        <input
                            type="text"
                            value={col.name}
                            onChange={(e) => handleNameChange(index, e.target.value)}
                            className="input flex-grow bg-background border border-border rounded px-3 py-2" // Example input class
                            placeholder={`Column ${index + 1} Name`}
                            required
                        />
                        {columns.length > 2 && (
                            <Button type="button" variant="destructive" size="sm" onClick={() => handleRemoveColumn(index)}>
                                Remove
                            </Button>
                        )}
                    </div>
                ))}
                {columns.length < 10 && (
                    <Button type="button" variant="outline" onClick={handleAddColumn} className="mt-2 mb-4">
                        Add Column
                    </Button>
                )}
                 <div className="text-xs text-muted-foreground mb-4">
                    You can have between 2 and 10 columns.
                </div>
                <div className="flex justify-end gap-3">
                    <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
                    <Button type="submit" variant="default">Save Columns</Button>
                </div>
            </form>
        </div>
    );
}