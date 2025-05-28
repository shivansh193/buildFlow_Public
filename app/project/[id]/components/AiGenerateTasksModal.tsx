// app/project/[id]/components/AiGenerateTasksModal.tsx
"use client";

import { useState, useEffect } from 'react';
import { ProjectData, Task } from "../page"; // Assuming these types are correct
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "../../../components/ui/dialog";
import { Button } from "../../../components/ui/button";
import { ScrollArea } from "../../../components/ui/scroll-area";
import { Checkbox } from "../../../components/ui/checkbox";
import { Label } from "../../../components/ui/label";
import { Loader2, Wand2 } from "lucide-react";
// Removed: import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from "@google/generative-ai";


const PPLX_API_KEY = process.env.NEXT_PUBLIC_PPLX_API_KEY || ""; // WARNING: Replace with your actual key retrieval method

if (!PPLX_API_KEY || PPLX_API_KEY === "pplx-YOUR_PERPLEXITY_API_KEY_HERE") {
  console.warn("Perplexity API Key for AI Task Generation is missing or is the placeholder. Please set NEXT_PUBLIC_PPLX_API_KEY.");
}

interface AiGeneratedTaskSuggestion {
  title: string;
  description: string;
  suggestedColumnId: string;
  selected: boolean;
}

interface AiGenerateTasksModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: ProjectData;
  onAddMultipleTasks: (tasksData: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>[]) => Promise<void>;
}

// ---- Sonar API Configuration ----
const SONAR_API_URL = "https://api.perplexity.ai/chat/completions";
const SONAR_MODEL = "sonar"; // Or "sonar-medium-online", "sonar-pro" - choose based on needs/cost
const SONAR_TEMPERATURE = 0.7;
const SONAR_MAX_TOKENS = 2048;
// Safety settings are handled by Perplexity; not configured via API as with Gemini.
// ---- End Sonar API Configuration ----

// Helper function to call Sonar API
async function callSonarAPI(prompt: string): Promise<string> {
  if (!PPLX_API_KEY || PPLX_API_KEY === "pplx-YOUR_PERPLEXITY_API_KEY_HERE") {
    throw new Error("Perplexity API Key is not configured.");
  }

  const response = await fetch(SONAR_API_URL, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${PPLX_API_KEY}`,
      "Content-Type": "application/json",
      "Accept": "application/json",
    },
    body: JSON.stringify({
      model: SONAR_MODEL,
      messages: [
        // You could add a system role here if desired, but for one-off generation, user role with detailed instructions often suffices.
        // { role: "system", content: "You are a project management assistant." },
        { role: "user", content: prompt }
      ],
      temperature: SONAR_TEMPERATURE,
      max_tokens: SONAR_MAX_TOKENS,
      // Perplexity API generally expects text for simple generation.
      // If you explicitly need JSON and Sonar Pro supports it via a response_format param, you could add it.
      // For now, we rely on the prompt to enforce text structure for parsing.
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ message: "Unknown API error" }));
    throw new Error(`Sonar API Error: ${response.status} ${response.statusText} - ${errorData.error?.message || JSON.stringify(errorData)}`);
  }

  const data = await response.json();
  if (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) {
    return data.choices[0].message.content;
  } else {
    throw new Error("Invalid response structure from Sonar API.");
  }
}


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
    // The prompt is largely the same, as it's about instructing the LLM.
    // Ensure the LLM (Sonar) can follow this structured output.
    // If Sonar struggles, you might need to simplify the formatting request
    // or experiment with its JSON mode if available and suitable.
    let prompt = `You are a helpful project management assistant.
    For the project titled "${project.name}" with the summary: "${project.summary || 'No summary provided.'}",
    The project board has the following columns/stages: ${columnNames}.

    Please suggest a list of 5 to 10 relevant tasks to help complete this project.
    For each task, provide a concise title, a brief 1-2 sentence description, and suggest which of the existing columns it would best fit into.

    IMPORTANT: Format EACH task as follows, using "|||" as a separator between fields and "---TASK_END---" to mark the end of each task object.
    This is the ONLY format you should use for your response. Do not add any introductory or concluding text.

    Example:
    Title: Initial Market Research|||Description: Conduct research on target audience and competitor landscape.|||Suggested Column: Ideating/Researching---TASK_END---
    Title: Develop UI Mockups|||Description: Create visual mockups for the main screens of the application.|||Suggested Column: Ideating/Researching---TASK_END---

    Ensure you use the exact column names provided from the list: ${columnNames}. Only output the list of tasks in the specified format.
    `;
    return prompt;
  };

  // parseAiResponse function can likely remain unchanged, as it parses a specific text format.
  // Test thoroughly with Sonar's output.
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
          suggestedColumnId: targetColumn ? targetColumn.id : project.columns[0]?.id || "",
          selected: true,
        });
      } else {
        console.warn("Could not parse task block from Sonar response:", block, "Full response:", responseText);
      }
    }
    return parsedSuggestions;
  };

  const handleGenerateTasks = async () => {
    if (!PPLX_API_KEY || PPLX_API_KEY === "pplx-YOUR_PERPLEXITY_API_KEY_HERE") {
      setError("Perplexity API Key is not configured.");
      return;
    }
    setIsLoading(true);
    setError(null);
    setSuggestions([]);

    try {
      const prompt = generateAiPrompt();
      console.log("Sonar API Prompt for tasks:", prompt);
      const responseText = await callSonarAPI(prompt); // Use the new helper function
      console.log("Sonar API Response for tasks:", responseText);

      const parsed = parseAiResponse(responseText);
      if (parsed.length === 0 && responseText.length > 0) {
          setError("AI generated a response, but it could not be parsed into tasks. Please check the AI's output format or try rephrasing. Ensure the prompt's formatting instructions are clear for the Sonar model.");
      } else if (parsed.length === 0) {
          setError("AI did not generate any task suggestions. You can try again or add tasks manually.");
      }
      setSuggestions(parsed);
    } catch (e) {
      console.error("Error generating AI tasks with Sonar:", e);
      setError(e instanceof Error ? `AI Error: ${e.message}` : "An unknown error occurred while generating tasks.");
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
        status: 'Not Started' as Task['status'],
        assigneeIds: [],
      }));

    if (tasksToAdd.length > 0) {
      await onAddMultipleTasks(tasksToAdd);
      onClose();
    } else {
      alert("Please select at least one task to add.");
    }
  };

  // --- UI Section (Main changes are API Key checks and error messages) ---
  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-2xl bg-card text-foreground">
        <DialogHeader>
          <DialogTitle className="flex items-center"><Wand2 size={20} className="mr-2"/> AI Task Generation</DialogTitle>
        </DialogHeader>

        <div className="py-4 space-y-4">
          {(!PPLX_API_KEY || PPLX_API_KEY === "pplx-YOUR_PERPLEXITY_API_KEY_HERE") && (
            <p className="text-destructive text-sm p-3 bg-destructive/10 rounded-md">
              Perplexity API Key is not configured. AI task generation is unavailable.
            </p>
          )}
          {error && (
            <p className="text-destructive text-sm p-3 bg-destructive/10 rounded-md">{error}</p>
          )}

          {suggestions.length === 0 && !isLoading && PPLX_API_KEY && PPLX_API_KEY !== "pplx-YOUR_PERPLEXITY_API_KEY_HERE" && (
            <div className="text-center">
              <p className="text-muted-foreground mb-4">
                Let AI suggest tasks based on your project details using Perplexity Sonar.
              </p>
              <Button onClick={handleGenerateTasks} disabled={isLoading || !PPLX_API_KEY || PPLX_API_KEY === "pplx-YOUR_PERPLEXITY_API_KEY_HERE"}>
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
               <Button onClick={handleGenerateTasks} variant="outline" size="sm" className="mt-2" disabled={isLoading || !PPLX_API_KEY || PPLX_API_KEY === "pplx-YOUR_PERPLEXITY_API_KEY_HERE"}>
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