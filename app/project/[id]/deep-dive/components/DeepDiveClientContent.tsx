// app/project/[id]/deep-dive/components/DeepDiveClientContent.tsx
"use client";

import { useState, useMemo, useEffect, useCallback } from 'react';
import { ProjectData, Task, ProjectDeepDiveStoredData, PublishedProjectData } from '../page';
import { Button } from '../../../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../../components/ui/card';
import { Loader2, Wand2, ArrowLeft, FileUp, Info, Users, BarChart3, Search, Lightbulb } from 'lucide-react';
import Link from 'next/link';
import { db } from '@/lib/firebase';
import { doc, getDoc, setDoc, serverTimestamp, Timestamp, DocumentReference } from 'firebase/firestore'; // Explicitly import DocumentReference

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

import Confetti from 'react-confetti';
import { useWindowSize } from '@uidotdev/usehooks';

// --- Perplexity API Key Configuration ---
const PPLX_API_KEY = process.env.NEXT_PUBLIC_PPLX_API_KEY || ""; // WARNING: Replace with your actual key retrieval method

if (!PPLX_API_KEY || PPLX_API_KEY === "pplx-YOUR_PERPLEXITY_API_KEY_HERE") {
  console.warn("Perplexity API Key for Deep Dive is missing or is placeholder. Please set NEXT_PUBLIC_PPLX_API_KEY.");
}
const IS_API_KEY_MISSING = !PPLX_API_KEY || PPLX_API_KEY === "pplx-YOUR_PERPLEXITY_API_KEY_HERE";
// ---- End Perplexity API Key Configuration ----

// ---- Sonar API Configuration ----
const SONAR_API_URL = "https://api.perplexity.ai/chat/completions";

const SONAR_GENERAL_MODEL_CONFIG = {
  model: "sonar-small-online", // Faster, cheaper for general tasks
  temperature: 0.65,
  max_tokens: 4000, // Standard token limit for general output
};

const SONAR_DEEP_RESEARCH_MODEL_CONFIG = {
  model: "sonar-pro", // Perplexity's most capable model for in-depth research
  temperature: 0.5,   // Lower temperature for more factual, less "creative" research
  max_tokens: 7500,   // High token limit for comprehensive research output (ensure this is within sonar-pro's limits)
};
// ---- End Sonar API Configuration ----

type AiSectionKey = "marketResearch" | "productDeepDive" | "competitorAnalysis" | "targetAudience" | "keyDifferentiators";

interface AiSectionDetail {
  title: string;
  icon: React.ElementType;
  promptInstruction: string;
  persona: string;
  isDeepResearch: boolean; // Flag to determine which model configuration to use
}

const sectionDetails: Record<AiSectionKey, AiSectionDetail> = {
  marketResearch: {
    title: "Market Research", icon: BarChart3, persona: "a seasoned business analyst and market researcher",
    promptInstruction: "Generate a comprehensive Market Research section for a pitch deck. Cover target market size (with data if possible), key industry trends, growth drivers, market challenges, and potential opportunities. Emphasize data-driven insights. Present in well-structured paragraphs or bullet points. Use markdown. Assume location is US unless specified in project details. State any assumptions made.",
    isDeepResearch: true
  },
  productDeepDive: {
    title: "Product Deep Dive", icon: Lightbulb, persona: "a product manager with deep technical understanding",
    promptInstruction: "Provide an in-depth Product Deep Dive. Explain core functionalities, unique selling propositions (USPs), potential underlying technology considerations (if relevant and inferable), key architectural components, and the primary value it delivers. Structure for a pitch deck. Use markdown.",
    isDeepResearch: true // Marked as deep research
  },
  competitorAnalysis: {
    title: "Competitor Analysis", icon: Search, persona: "a competitive intelligence expert",
    promptInstruction: "Conduct an in-depth Competitor Analysis. Identify 2-4 key competitors. For each, detail their main offerings, strengths, weaknesses, market positioning, and pricing strategy if inferable. Highlight how this project differentiates itself with specific advantages. Format for a pitch deck. Use markdown.",
    isDeepResearch: true
  },
  targetAudience: {
    title: "Target Audience", icon: Users, persona: "a marketing strategist specializing in user personas",
    promptInstruction: "Develop detailed Target Audience personas (1-2 distinct personas if applicable). Describe their demographics, psychographics, behaviors, needs, pain points, and motivations relevant to this project. Explain how the project solves their specific problems. Make it suitable for a pitch deck. Use markdown.",
    isDeepResearch: true
  },
  keyDifferentiators: { // This section will use the general model
    title: "Key Differentiators", icon: Info, persona: "a strategic consultant",
    promptInstruction: "Outline the Key Differentiators of this project. What 3-5 core aspects make this project stand out from alternatives? Explain why these are significant competitive advantages. For a pitch deck. Use markdown.",
    isDeepResearch: false
  },
};

// Helper function to call Sonar API
async function callSonarAPI(
  prompt: string,
  modelConfig: { model: string; temperature: number; max_tokens: number }
): Promise<string> {
  if (IS_API_KEY_MISSING) {
    throw new Error("Perplexity API Key is not configured.");
  }

  const payload = {
    model: modelConfig.model,
    messages: [{ role: "user", content: prompt }],
    temperature: modelConfig.temperature,
    max_tokens: modelConfig.max_tokens,
  };

  console.log(`[Sonar API Call] Model: ${modelConfig.model}, Max Tokens: ${modelConfig.max_tokens}, Temp: ${modelConfig.temperature}`);

  const response = await fetch(SONAR_API_URL, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${PPLX_API_KEY}`,
      "Content-Type": "application/json",
      "Accept": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    let errorData;
    try {
      errorData = await response.json();
    } catch (e) {
      errorData = { error: { message: `Unknown API error (${response.statusText})` } };
    }
    console.error("[Sonar API Error] Status:", response.status, "Response:", errorData);
    throw new Error(`Sonar API Error (${modelConfig.model}): ${response.status} ${response.statusText} - ${errorData.error?.message || JSON.stringify(errorData)}`);
  }

  const data = await response.json();
  if (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) {
    return data.choices[0].message.content;
  } else {
    console.error("[Sonar API Error] Invalid response structure:", data);
    throw new Error("Invalid response structure from Sonar API.");
  }
}

interface DeepDiveClientContentProps {
  initialProject: ProjectData;
  initialTasks: Task[];
}

export default function DeepDiveClientContent({ initialProject, initialTasks }: DeepDiveClientContentProps) {
  const [project] = useState<ProjectData>(initialProject);
  const [tasks] = useState<Task[]>(initialTasks);

  const [aiContents, setAiContents] = useState<Partial<Record<AiSectionKey, string>>>({});
  const [loadingStates, setLoadingStates] = useState<Record<AiSectionKey, boolean>>(() => {
    const initialState: Record<AiSectionKey, boolean> = {} as Record<AiSectionKey, boolean>;
    (Object.keys(sectionDetails) as AiSectionKey[]).forEach(key => {
      initialState[key] = false;
    });
    return initialState;
  });
  const [isFetchingInitialContent, setIsFetchingInitialContent] = useState(true);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isPublished, setIsPublished] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null); // Renamed error to globalError for clarity

  const { width, height } = useWindowSize();

  const deepDiveDocRef = useMemo(() => {
    if (!project?.id) return null;
    return doc(db, 'projectDeepDives', project.id) as DocumentReference<ProjectDeepDiveStoredData>;
  }, [project?.id]);

  const publishedProjectDocRef = useMemo(() => {
    if (!project?.id) return null;
    return doc(db, 'publishedProjects', project.id) as DocumentReference<PublishedProjectData>;
  }, [project?.id]);

  const checkIfAlreadyPublished = useCallback(async () => {
    if (!publishedProjectDocRef) return;
    try {
      const pubSnap = await getDoc(publishedProjectDocRef);
      setIsPublished(pubSnap.exists());
    } catch (e) {
      console.error("Error checking published status:", e);
      setIsPublished(false);
    }
  }, [publishedProjectDocRef]);

  const fetchExistingDeepDiveContent = useCallback(async () => {
    if (!deepDiveDocRef) {
      setIsFetchingInitialContent(false); // Ensure loading stops if no ref
      return;
    }
    setIsFetchingInitialContent(true);
    setGlobalError(null);
    try {
      const docSnap = await getDoc(deepDiveDocRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        const initialContents: Partial<Record<AiSectionKey, string>> = {};
        (Object.keys(sectionDetails) as AiSectionKey[]).forEach(key => {
          initialContents[key] = data[key] || "";
        });
        setAiContents(initialContents);
      } else {
        const emptyContents: Partial<Record<AiSectionKey, string>> = {};
        (Object.keys(sectionDetails) as AiSectionKey[]).forEach(key => {
          emptyContents[key] = "";
        });
        setAiContents(emptyContents);
      }
    } catch (e) {
      console.error("Error fetching existing deep dive content:", e);
      setGlobalError("Failed to load saved deep dive content.");
    } finally {
      setIsFetchingInitialContent(false);
    }
  }, [deepDiveDocRef]);

  useEffect(() => {
    if (project?.id) {
      fetchExistingDeepDiveContent();
      checkIfAlreadyPublished();
    } else {
      setIsFetchingInitialContent(false); // If no project.id, stop fetching
    }
  }, [project?.id, fetchExistingDeepDiveContent, checkIfAlreadyPublished]);

  const saveAiContentToFirestore = useCallback(async (section: AiSectionKey, content: string) => {
    if (!deepDiveDocRef) return;
    try {
      await setDoc(deepDiveDocRef, {
        projectId: project.id, // Ensure projectId is part of ProjectDeepDiveStoredData if needed
        [section]: content,
        updatedAt: serverTimestamp(),
      }, { merge: true });
    } catch (e) {
      console.error(`Error saving content for ${section} to Firestore:`, e);
      // Optionally set a section-specific error or a global one
    }
  }, [deepDiveDocRef, project?.id]);

  const generateAiContent = useCallback(async (section: AiSectionKey) => {
    if (IS_API_KEY_MISSING) {
      alert("Perplexity API Key is not configured. Please check your settings.");
      return;
    }
    setLoadingStates(prev => ({ ...prev, [section]: true }));
    setGlobalError(null); // Clear global error when starting a new generation

    const taskTitles = tasks.slice(0, 10).map(t => t.title).join(", ") || "No specific tasks listed yet.";
    const columnNames = project.columns.map(c => c.name).join(", ") || "No specific modules/stages defined.";
    const sectionConfig = sectionDetails[section];

    const prompt = `
      You are ${sectionConfig.persona}.
      Your goal is to generate content for a pitch deck.
      Project Name: "${project.name}"
      Project Summary: "${project.summary || 'No summary provided.'}"
      Key Tasks/Features (sample): ${taskTitles}
      Project Modules/Stages: ${columnNames}

      Instruction for "${sectionConfig.title}": ${sectionConfig.promptInstruction}

      Please provide the output as well-structured text using Markdown for formatting (headings, lists, bolding, etc.).
      The content should be directly usable for a pitch deck presentation.
      Avoid conversational fluff like "Sure, here is..." or "I can help with that...". Directly provide the content.
      Ensure comprehensive and insightful content, especially for research-intensive sections.
    `;

    const modelToUseConfig = sectionConfig.isDeepResearch
      ? SONAR_DEEP_RESEARCH_MODEL_CONFIG
      : SONAR_GENERAL_MODEL_CONFIG;

    console.log(`[Sonar AI] Generating for section: ${section}, Model: ${modelToUseConfig.model}`);

    try {
      const responseText = await callSonarAPI(prompt, modelToUseConfig);
      setAiContents(prev => ({ ...prev, [section]: responseText }));
      await saveAiContentToFirestore(section, responseText);
    } catch (e) {
      console.error(`Error generating content for ${section} with Sonar:`, e);
      const errorMessage = e instanceof Error ? e.message : "An unknown AI error occurred.";
      setAiContents(prev => ({ ...prev, [section]: `Error generating content for this section: ${errorMessage}. Please try again or check console.` }));
      setGlobalError(`Failed to generate content for ${sectionConfig.title}. Details: ${errorMessage}`);
    } finally {
      setLoadingStates(prev => ({ ...prev, [section]: false }));
    }
  }, [project, tasks, saveAiContentToFirestore]);

  const handlePublishProject = useCallback(async () => {
    if (!publishedProjectDocRef) return;
    if (isPublished) { alert("This project is already published."); return; }
    if (IS_API_KEY_MISSING) { alert("Cannot publish: Perplexity API Key is missing."); return; }

    setIsPublishing(true); setGlobalError(null);
    try {
      const dataToPublish: Omit<PublishedProjectData, 'publishedAt' | 'id'> & { publishedAt: any } = { // Assuming 'id' isn't needed on PublishedProjectData if it's the doc ID
        originalProjectId: project.id,
        name: project.name,
        summary: project.summary || "",
        ownerId: project.userId,
        teamMembers: project.teamMembers, // Ensure this is part of ProjectData and correctly passed
        publishedAt: serverTimestamp(),
        marketResearch: aiContents.marketResearch || "",
        productDeepDive: aiContents.productDeepDive || "",
        competitorAnalysis: aiContents.competitorAnalysis || "",
        targetAudience: aiContents.targetAudience || "",
        keyDifferentiators: aiContents.keyDifferentiators || "",
      };
      await setDoc(publishedProjectDocRef, dataToPublish);
      setIsPublished(true); setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 7000);
    } catch (e) {
      console.error("Error publishing project:", e);
      setGlobalError("Failed to publish project. Please try again.");
    } finally {
      setIsPublishing(false);
    }
  }, [isPublished, project, aiContents, publishedProjectDocRef]);

  const allSectionsHaveSufficientContent = (Object.keys(sectionDetails) as AiSectionKey[]).every(
    key => aiContents[key] && aiContents[key]!.length > 20 && !aiContents[key]!.toLowerCase().startsWith("error")
  );

  if (isFetchingInitialContent && project?.id) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-100px)]">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="mt-4 text-lg text-muted-foreground">Loading Deep Dive Data...</p>
      </div>
    );
  }

  if (!project?.id && !isFetchingInitialContent) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-100px)]">
        <p className="mt-4 text-lg text-destructive">Project data not available or project ID is missing.</p>
      </div>
    );
  }

  return (
    <>
      {showConfetti && <Confetti width={width || undefined} height={height || undefined} recycle={false} numberOfPieces={500} />}
      <div className="container mx-auto py-8 px-4 md:px-6">
        <header className="mb-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
            <Link href={`/project/${project.id}`} className="inline-flex items-center self-start sm:self-center">
              <Button variant="outline" size="sm">
                <ArrowLeft className="mr-2 h-4 w-4" /> Back to Project Board
              </Button>
            </Link>
            <Button
              onClick={handlePublishProject}
              disabled={!allSectionsHaveSufficientContent || isPublishing || isPublished || IS_API_KEY_MISSING}
              size="sm"
              className="self-end sm:self-center"
            >
              {isPublishing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileUp className="mr-2 h-4 w-4" />}
              {isPublished ? "Project Published" : "Publish Project"}
            </Button>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-foreground">{project.name} - Deep Dive</h1>
        </header>

        {globalError && (
          <Card className="mb-6 bg-destructive/10 border-destructive">
            <CardContent className="p-4">
              <p className="text-sm text-destructive-foreground">{globalError}</p>
            </CardContent>
          </Card>
        )}
        {IS_API_KEY_MISSING && (
          <Card className="mb-6 bg-destructive/10 border-destructive">
            <CardContent className="p-4">
              <p className="text-sm text-destructive-foreground">
                Perplexity API Key is not configured. AI generation features are unavailable. Please set NEXT_PUBLIC_PPLX_API_KEY.
              </p>
            </CardContent>
          </Card>
        )}

        <div className="space-y-8">
          <Card className="shadow-md">
            <CardHeader><CardTitle className="flex items-center text-xl"><Info className="mr-3 h-6 w-6 text-primary" /> Project Overview</CardTitle></CardHeader>
            <CardContent>
              <h3 className="font-semibold text-lg mb-2 text-foreground/90">{project.name}</h3>
              <div className="prose prose-sm dark:prose-invert max-w-none text-muted-foreground">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {project.summary || "No summary has been provided for this project."}
                </ReactMarkdown>
              </div>
            </CardContent>
          </Card>

          {(Object.keys(sectionDetails) as AiSectionKey[]).map((sectionKey) => {
            const sectionConfig = sectionDetails[sectionKey];
            const IconComponent = sectionConfig.icon;
            const currentContent = aiContents[sectionKey] || "";
            const isLoading = loadingStates[sectionKey];

            return (
              <Card key={sectionKey} className="shadow-md">
                <CardHeader>
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                    <CardTitle className="flex items-center text-xl">
                      <IconComponent className="mr-3 h-6 w-6 text-primary flex-shrink-0" />
                      {sectionConfig.title}
                      {sectionConfig.isDeepResearch && (
                        <span className="ml-2 text-xs font-normal text-purple-600 bg-purple-100 dark:bg-purple-700 dark:text-purple-200 px-2 py-0.5 rounded-full">
                          Deep Research
                        </span>
                      )}
                    </CardTitle>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => generateAiContent(sectionKey)}
                      disabled={isLoading || IS_API_KEY_MISSING}
                      className="self-start sm:self-center border-primary/50 text-primary hover:bg-primary/10"
                    >
                      {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
                      {currentContent && !currentContent.toLowerCase().startsWith("error") ? "Regenerate" : "Generate with AI"}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="min-h-[100px]">
                  {isLoading && (
                    <div className="flex flex-col items-center justify-center h-full py-6">
                      <Loader2 className="h-8 w-8 animate-spin text-primary" />
                      <p className="mt-3 text-sm text-muted-foreground">AI is crafting content ({sectionConfig.isDeepResearch ? "deep research model" : "general model"})...</p>
                    </div>
                  )}
                  {!isLoading && currentContent && (
                    <div className="prose prose-sm dark:prose-invert max-w-none text-foreground/90">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{currentContent}</ReactMarkdown>
                    </div>
                  )}
                  {!isLoading && !currentContent && !IS_API_KEY_MISSING && (
                    <div className="flex flex-col items-center justify-center h-full py-6 text-center">
                      <p className="text-sm text-muted-foreground">No content yet for this section.</p>
                      <p className="text-xs text-muted-foreground/80 mt-1">Click "Generate with AI" to create it.</p>
                    </div>
                  )}
                  {IS_API_KEY_MISSING && !isLoading && !currentContent && (
                    <div className="flex flex-col items-center justify-center h-full py-6 text-center">
                      <p className="text-sm text-destructive">AI features unavailable.</p>
                      <p className="text-xs text-destructive/80 mt-1">Perplexity API Key is missing.</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </>
  );
}