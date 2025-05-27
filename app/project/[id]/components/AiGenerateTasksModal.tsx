// app/project/[id]/components/AiGenerateTasksModal.tsx
"use client";

import { useState, useEffect } from 'react';
import { ProjectData, Task } from "../page";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "../../../components/ui/dialog";
import { Button } from "../../../components/ui/button";
import { ScrollArea } from "../../../components/ui/scroll-area";
import { Checkbox } from "../../../components/ui/checkbox"; // Assuming you have this
import { Label } from "../../../components/ui/label";
import { Loader2, Wand2 } from "lucide-react";
import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from "@google/generative-ai";

// --- IMPORTANT SECURITY WARNING ---
// API Key should be an environment variable, not hardcoded.
const API_KEY = "AIzaSyADqqdP3SRbWcBg7trSXOxroRsdJDq0S7o"; // WARNING: Hardcoded API Key

interface AiGeneratedTaskSuggestion {
  title: string;
  description: string;
  suggestedColumnId: string; // ID of the column it best fits
  selected: boolean;
}

interface AiGenerateTasksModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: ProjectData;
  onAddMultipleTasks: (tasksData: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>[]) => Promise<void>;
}

// ---- AI Configuration ----
let genAI: GoogleGenerativeAI | null = null;
if (API_KEY) {
  genAI = new GoogleGenerativeAI(API_KEY);
} else {
  console.warn("Gemini API Key for AI Task Generation is missing.");
}

const model = genAI?.getGenerativeModel({
  model: "gemini-1.5-flash-latest", // Or your preferred model
});

const generationConfig = {
  temperature: 0.7,
  topP: 0.95,
  topK: 64,
  maxOutputTokens: 2048,
  responseMimeType: "text/plain",
};
const safetySettings = [
  { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
  // ... other safety settings
];
// ---- End AI Configuration ----


export function AiGenerateTasksModal({
  isOpen,
  onClose,
  project,
  onAddMultipleTasks
}: AiGenerateTasksModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<AiGeneratedTaskSuggestion[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setSuggestions([]);
      setError(null);
      setIsLoading(false);
    }
  }, [isOpen]);

  const generateAiPrompt = () => {
    const columnNames = project.columns.map(col => col.name).join(", ");
    let prompt = `You are a project management assistant.
    For the project titled "${project.name}" with the summary: "${project.summary || 'No summary provided.'}",
    The project board has the following columns/stages: ${columnNames}.

    Please suggest a list of 5 to 10 relevant tasks to help complete this project.
    For each task, provide a concise title, a brief 1-2 sentence description, and suggest which of the existing columns it would best fit into.

    IMPORTANT: Format EACH task as follows, using "|||" as a separator between fields and "---TASK_END---" to mark the end of each task object:
    Title: [Task Title]|||Description: [Task Description]|||Suggested Column: [Exact Column Name from the list above]---TASK_END---

    Example:
    Title: Initial Market Research|||Description: Conduct research on target audience and competitor landscape.|||Suggested Column: Ideating/Researching---TASK_END---
    Title: Develop UI Mockups|||Description: Create visual mockups for the main screens of the application.|||Suggested Column: Ideating/Researching---TASK_END---

    Ensure you use the exact column names provided. Only output the list of tasks in the specified format.
    `;
    return prompt;
  };

  const parseAiResponse = (responseText: string): AiGeneratedTaskSuggestion[] => {
    const parsedSuggestions: AiGeneratedTaskSuggestion[] = [];
    const taskBlocks = responseText.split("---TASK_END---").map(block => block.trim()).filter(block => block);

    for (const block of taskBlocks) {
      const parts = block.split("|||").map(part => part.trim());
      let title = "";
      let description = "";
      let suggestedColumnName = "";

      parts.forEach(part => {
        if (part.startsWith("Title:")) title = part.replace("Title:", "").trim();
        else if (part.startsWith("Description:")) description = part.replace("Description:", "").trim();
        else if (part.startsWith("Suggested Column:")) suggestedColumnName = part.replace("Suggested Column:", "").trim();
      });

      if (title && description && suggestedColumnName) {
        const targetColumn = project.columns.find(col => col.name.toLowerCase() === suggestedColumnName.toLowerCase());
        parsedSuggestions.push({
          title,
          description,
          suggestedColumnId: targetColumn ? targetColumn.id : project.columns[0]?.id || "", // Default to first column if not found
          selected: true, // Default to selected
        });
      } else {
        console.warn("Could not parse task block:", block);
      }
    }
    return parsedSuggestions;
  };

  const handleGenerateTasks = async () => {
    if (!model) {
      setError("AI model is not initialized. Check API Key.");
      return;
    }
    setIsLoading(true);
    setError(null);
    setSuggestions([]);

    try {
      const prompt = generateAiPrompt();
      console.log("AI Prompt for tasks:", prompt); // For debugging
      const result = await model.generateContent(prompt);
      const responseText = result.response.text();
      console.log("AI Response for tasks:", responseText); // For debugging

      const parsed = parseAiResponse(responseText);
      if (parsed.length === 0 && responseText.length > 0) {
          setError("AI generated a response, but it could not be parsed into tasks. Please check the AI's output format or try rephrasing.");
      } else if (parsed.length === 0) {
          setError("AI did not generate any task suggestions. You can try again or add tasks manually.");
      }
      setSuggestions(parsed);
    } catch (e) {
      console.error("Error generating AI tasks:", e);
      setError(e instanceof Error ? e.message : "An unknown error occurred while generating tasks.");
    } finally {
      setIsLoading(false);
    }
  };

  const toggleSuggestionSelection = (index: number) => {
    setSuggestions(prev =>
      prev.map((s, i) => (i === index ? { ...s, selected: !s.selected } : s))
    );
  };

  const handleAddSelectedTasks = async () => {
    const tasksToAdd = suggestions
      .filter(s => s.selected)
      .map(s => ({
        title: s.title,
        description: s.description,
        columnId: s.suggestedColumnId,
        status: 'Not Started' as Task['status'], // Default status
        assigneeIds: [], // Default to unassigned
      }));

    if (tasksToAdd.length > 0) {
      await onAddMultipleTasks(tasksToAdd);
      onClose();
    } else {
      alert("Please select at least one task to add.");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-2xl bg-card text-foreground">
        <DialogHeader>
          <DialogTitle className="flex items-center"><Wand2 size={20} className="mr-2"/> AI Task Generation</DialogTitle>
        </DialogHeader>

        <div className="py-4 space-y-4">
          {!API_KEY && (
            <p className="text-destructive text-sm p-3 bg-destructive/10 rounded-md">
              Gemini API Key is not configured. AI task generation is unavailable.
            </p>
          )}
          {error && (
            <p className="text-destructive text-sm p-3 bg-destructive/10 rounded-md">{error}</p>
          )}

          {suggestions.length === 0 && !isLoading && API_KEY && (
            <div className="text-center">
              <p className="text-muted-foreground mb-4">
                Let AI suggest tasks based on your project details.
              </p>
              <Button onClick={handleGenerateTasks} disabled={isLoading || !API_KEY}>
                <Wand2 className="mr-2 h-4 w-4" /> Generate Suggestions
              </Button>
            </div>
          )}

          {isLoading && (
            <div className="text-center py-6">
              <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
              <p className="mt-2 text-muted-foreground">AI is thinking...</p>
            </div>
          )}

          {suggestions.length > 0 && !isLoading && (
            <>
              <p className="text-sm text-muted-foreground">
                Review and select the tasks you'd like to add to your project:
              </p>
              <ScrollArea className="h-72 border border-border rounded-md p-3 bg-background">
                {suggestions.map((suggestion, index) => (
                  <div key={index} className="flex items-start gap-3 p-2 border-b border-border/50 last:border-b-0 hover:bg-muted/30">
                    <Checkbox
                      id={`suggestion-${index}`}
                      checked={suggestion.selected}
                      onCheckedChange={() => toggleSuggestionSelection(index)}
                      className="mt-1"
                    />
                    <div className="grid gap-1.5 leading-none">
                      <Label htmlFor={`suggestion-${index}`} className="text-sm font-medium">
                        {suggestion.title}
                      </Label>
                      <p className="text-xs text-muted-foreground">{suggestion.description}</p>
                      <p className="text-xs text-blue-500">
                        Suggested Column: {project.columns.find(c => c.id === suggestion.suggestedColumnId)?.name || 'N/A'}
                      </p>
                    </div>
                  </div>
                ))}
              </ScrollArea>
               <Button onClick={handleGenerateTasks} variant="outline" size="sm" className="mt-2" disabled={isLoading || !API_KEY}>
                <Wand2 className="mr-2 h-4 w-4" /> Regenerate
              </Button>
            </>
          )}
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" onClick={onClose}>Cancel</Button>
          </DialogClose>
          <Button
            onClick={handleAddSelectedTasks}
            disabled={isLoading || suggestions.filter(s => s.selected).length === 0}
          >
            Add Selected Tasks ({suggestions.filter(s => s.selected).length})
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}