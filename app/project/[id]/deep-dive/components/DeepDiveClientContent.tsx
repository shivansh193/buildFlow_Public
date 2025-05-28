// app/project/[id]/deep-dive/components/DeepDiveClientContent.tsx
"use client";

import { useState,useMemo, useEffect, useCallback } from 'react';
import { ProjectData, Task, ProjectDeepDiveStoredData, PublishedProjectData } from '../page'; // Path to parent's types
import { Button } from '../../../../components/ui/button'; // Standard Shadcn/ui import path with alias
import { Card, CardContent, CardHeader, CardTitle } from '../../../../components/ui/card'; // Standard Shadcn/ui import path
import { Loader2, Wand2, ArrowLeft, FileUp, Info, Users, BarChart3, Search, Lightbulb } from 'lucide-react';
import Link from 'next/link';
import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from "@google/generative-ai";
import { db } from '@/lib/firebase';
import { doc, getDoc, setDoc, serverTimestamp, Timestamp } from 'firebase/firestore';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

import Confetti from 'react-confetti';
import { useWindowSize } from '@uidotdev/usehooks';

const API_KEY = "AIzaSyADqqdP3SRbWcBg7trSXOxroRsdJDq0S7o"; // WARNING: Use process.env

// ... (AI setup: genAI, model, generationConfig, safetySettings, AiSectionKey, sectionDetails - same as before) ...
let genAI: GoogleGenerativeAI | null = null;
if (API_KEY) {
  try {
    genAI = new GoogleGenerativeAI(API_KEY);
  } catch (error) {
    console.error("Failed to initialize GoogleGenerativeAI:", error);
  }
} else {
  console.warn("Gemini API Key for Deep Dive is missing.");
}

const model = genAI?.getGenerativeModel({ model: "gemini-1.5-flash-latest" });

const generationConfig = { temperature: 0.6, topP: 0.95, topK: 64, maxOutputTokens: 4096, responseMimeType: "text/plain" };

const safetySettings = [ { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE }, { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE }, { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE }, { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE }];

type AiSectionKey = "marketResearch" | "productDeepDive" | "competitorAnalysis" | "targetAudience" | "keyDifferentiators";

interface AiSectionDetail { title: string; icon: React.ElementType; promptInstruction: string; persona: string; }

const sectionDetails: Record<AiSectionKey, AiSectionDetail> = {
  marketResearch: { title: "Market Research", icon: BarChart3, persona: "a seasoned business analyst and market researcher", promptInstruction: "Generate a concise Market Research section suitable for a pitch deck. Focus on target market size, key industry trends, growth drivers, and potential opportunities. Present the information in well-structured paragraphs or bullet points. Use markdown for lists if appropriate. Assume the location as United States, clearly state in your response the same."},
  productDeepDive: { title: "Product Deep Dive", icon: Lightbulb, persona: "a product manager with deep technical understanding", promptInstruction: "Provide a detailed Product Deep Dive. Explain the core functionalities, unique selling propositions (USPs), underlying technology stack (if relevant and inferable), and the primary value it delivers to users. Structure it clearly for a pitch deck. Use markdown for lists if appropriate."},
  competitorAnalysis: { title: "Competitor Analysis", icon: Search, persona: "a competitive intelligence expert", promptInstruction: "Conduct a Competitor Analysis. Identify 2-3 key competitors, outline their main strengths and weaknesses, and highlight how this project differentiates itself or offers a superior alternative. Format for a pitch deck. Use markdown for lists if appropriate."},
  targetAudience: { title: "Target Audience", icon: Users, persona: "a marketing strategist specializing in user personas", promptInstruction: "Describe the primary Target Audience for this project. Detail their demographics, psychographics, needs, and pain points that this project addresses. Make it suitable for a pitch deck presentation. Use markdown for lists if appropriate."},
  keyDifferentiators: { title: "Key Differentiators", icon: Info, persona: "a strategic consultant", promptInstruction: "Outline the Key Differentiators of this project. What makes it stand out from potential alternatives or existing solutions? Focus on 2-4 core differentiating factors for a pitch deck. Use markdown for lists if appropriate."},
};


interface DeepDiveClientContentProps {
  initialProject: ProjectData; // Now receives ProjectData with date strings
  initialTasks: Task[];       // Now receives Tasks with date strings
}

export default function DeepDiveClientContent({ initialProject, initialTasks }: DeepDiveClientContentProps) {
  const [project] = useState<ProjectData>(initialProject);
  const [tasks] = useState<Task[]>(initialTasks);

  const [aiContents, setAiContents] = useState<Partial<Record<AiSectionKey, string>>>({});
  const [loadingStates, setLoadingStates] = useState<Record<AiSectionKey, boolean>>({
    marketResearch: false, productDeepDive: false, competitorAnalysis: false, targetAudience: false, keyDifferentiators: false,
  });
  const [isFetchingInitialContent, setIsFetchingInitialContent] = useState(true);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isPublished, setIsPublished] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { width, height } = useWindowSize();

  const deepDiveDocRef = useMemo(() => {
    if (!project?.id) return null;
    // Cast to DocumentReference with ProjectDeepDiveStoredData (which expects string dates now)
    return doc(db, 'projectDeepDives', project.id) as DocumentReference<Omit<ProjectDeepDiveStoredData, 'updatedAt'> & {updatedAt?: Timestamp | string}>;
  }, [project?.id]);

  const publishedProjectDocRef = useMemo(() => {
    if (!project?.id) return null;
    // Cast to DocumentReference with PublishedProjectData (which expects string dates now)
    return doc(db, 'publishedProjects', project.id) as DocumentReference<Omit<PublishedProjectData, 'publishedAt'> & {publishedAt?: Timestamp | string}>;
  }, [project?.id]);


  const checkIfAlreadyPublished = useCallback(async () => {
    if (!publishedProjectDocRef) return;
    try {
        const pubSnap = await getDoc(publishedProjectDocRef);
        if (pubSnap.exists()) setIsPublished(true);
        else setIsPublished(false);
    } catch (e) { console.error("Error checking published status:", e); setIsPublished(false); }
  }, [publishedProjectDocRef]);

  const fetchExistingDeepDiveContent = useCallback(async () => {
    if (!deepDiveDocRef) return;
    setIsFetchingInitialContent(true);
    setError(null);
    try {
      const docSnap = await getDoc(deepDiveDocRef);
      if (docSnap.exists()) {
        const data = docSnap.data(); // data() will have Timestamps if that's what's in Firestore
        // No need to convert here if ProjectDeepDiveStoredData in page.tsx already expects strings for these
        // But if the Firestore data HAS Timestamps, you'd convert them before setting state,
        // OR ensure the ProjectDeepDiveStoredData type on the client also expects strings.
        // For consistency with props, let's assume we want strings in aiContents state.
        setAiContents({
          marketResearch: data.marketResearch || "",
          productDeepDive: data.productDeepDive || "",
          competitorAnalysis: data.competitorAnalysis || "",
          targetAudience: data.targetAudience || "",
          keyDifferentiators: data.keyDifferentiators || "",
        });
      } else {
        setAiContents({ marketResearch: "", productDeepDive: "", competitorAnalysis: "", targetAudience: "", keyDifferentiators: ""});
      }
    } catch (e) { console.error("Error fetching existing deep dive content:", e); setError("Failed to load saved deep dive content."); }
    finally { setIsFetchingInitialContent(false); }
  }, [deepDiveDocRef]);

  useEffect(() => {
    if (deepDiveDocRef) fetchExistingDeepDiveContent();
    if (publishedProjectDocRef) checkIfAlreadyPublished();
  }, [fetchExistingDeepDiveContent, checkIfAlreadyPublished, deepDiveDocRef, publishedProjectDocRef]);

  const saveAiContentToFirestore = useCallback(async (section: AiSectionKey, content: string) => {
    if (!deepDiveDocRef) return;
    try {
      // When saving, use serverTimestamp() which is a Firestore specific type
      await setDoc(deepDiveDocRef, {
        projectId: project.id,
        [section]: content,
        updatedAt: serverTimestamp(), // Firestore handles this on the server
      }, { merge: true });
    } catch (e) { console.error(`Error saving content for ${section} to Firestore:`, e); }
  }, [deepDiveDocRef, project?.id]);

  const generateAiContent = useCallback(async (section: AiSectionKey) => {
    if (!model || !API_KEY) {
      alert("AI Model is not available. Please check API Key configuration.");
      return;
    }
    setLoadingStates(prev => ({ ...prev, [section]: true }));
    setError(null);

    const taskTitles = tasks.slice(0, 10).map(t => t.title).join(", ") || "No specific tasks listed yet.";
    const columnNames = project.columns.map(c => c.name).join(", ") || "No specific modules/stages defined.";

    const prompt = `
      You are ${sectionDetails[section].persona}.
      Project Name: "${project.name}"
      Project Summary: "${project.summary || 'No summary provided.'}"
      Key Tasks/Features (sample): ${taskTitles}
      Project Modules/Stages: ${columnNames}
      Instruction: ${sectionDetails[section].promptInstruction}
      Please provide the output as well-structured text. Use markdown for lists, bolding, and headings where appropriate to enhance readability for a pitch deck presentation.
      Ensure the output is directly usable for display.
      Avoid conversational fluff like "Sure, here is..." or "I can help with that...". Directly provide the content.
    `;

    try {
      const result = await model.generateContent({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig,
        safetySettings
      });
      const responseText = result.response.text();
      setAiContents(prev => ({ ...prev, [section]: responseText }));
      await saveAiContentToFirestore(section, responseText); // saveAiContentToFirestore is now memoized
    } catch (e) {
      console.error(`Error generating content for ${section}:`, e);
      const errorMessage = e instanceof Error ? e.message : "An unknown AI error occurred.";
      setAiContents(prev => ({ ...prev, [section]: `Error: ${errorMessage}. Please try again.` }));
      setError(`Failed to generate content for ${sectionDetails[section].title}.`);
    } finally {
      setLoadingStates(prev => ({ ...prev, [section]: false }));
    }
  }, [project, tasks, saveAiContentToFirestore]); // Added saveAiContentToFirestore and other stable dependencies


  const handlePublishProject = useCallback(async () => {
    if (!publishedProjectDocRef) return;
    if (isPublished) { alert("This project is already published."); return; }
    setIsPublishing(true); setError(null);
    try {
      // Data prepared for 'publishedProjects' collection.
      // It uses serverTimestamp() for publishedAt.
      // The aiContents are already strings.
      const dataToPublish: Omit<PublishedProjectData, 'publishedAt'> & {publishedAt: any} = { // Use 'any' for serverTimestamp
        originalProjectId: project.id,
        name: project.name,
        summary: project.summary || "",
        ownerId: project.userId,
        teamMembers: project.teamMembers,
        publishedAt: serverTimestamp(), // Let Firestore set the timestamp
        marketResearch: aiContents.marketResearch || "",
        productDeepDive: aiContents.productDeepDive || "",
        competitorAnalysis: aiContents.competitorAnalysis || "",
        targetAudience: aiContents.targetAudience || "",
        keyDifferentiators: aiContents.keyDifferentiators || "",
      };
      await setDoc(publishedProjectDocRef, dataToPublish);
      setIsPublished(true); setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 7000);
    } catch (e) { console.error("Error publishing project:", e); setError("Failed to publish project. Please try again.");}
    finally { setIsPublishing(false); }
  }, [isPublished, project, aiContents, publishedProjectDocRef]);
  const allSectionsHaveSufficientContent = (Object.keys(sectionDetails) as AiSectionKey[]).every(
    key => aiContents[key] && aiContents[key]!.length > 20 && !aiContents[key]!.startsWith("Error")
  );
  if (isFetchingInitialContent) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-100px)]">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="mt-4 text-lg text-muted-foreground">Loading Deep Dive Data...</p>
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
              disabled={!allSectionsHaveSufficientContent || isPublishing || isPublished}
              size="sm"
              className="self-end sm:self-center"
            >
              {isPublishing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileUp className="mr-2 h-4 w-4" />}
              {isPublished ? "Project Published" : "Publish Project"}
            </Button>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-foreground">{project.name} - Deep Dive</h1>
        </header>

        {error && (
          <Card className="mb-6 bg-destructive/10 border-destructive">
              <CardContent className="p-4">
                  <p className="text-sm text-destructive-foreground">{error}</p>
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
            const IconComponent = sectionDetails[sectionKey].icon;
            const currentContent = aiContents[sectionKey] || "";
            const isLoading = loadingStates[sectionKey];
            return (
                <Card key={sectionKey} className="shadow-md">
                <CardHeader>
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                    <CardTitle className="flex items-center text-xl">
                        <IconComponent className="mr-3 h-6 w-6 text-primary flex-shrink-0" />
                        {sectionDetails[sectionKey].title}
                    </CardTitle>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => generateAiContent(sectionKey)}
                        disabled={isLoading || !API_KEY || !model}
                        className="self-start sm:self-center border-primary/50 text-primary hover:bg-primary/10"
                    >
                        {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
                        {currentContent && !currentContent.startsWith("Error") ? "Regenerate" : "Generate with AI"}
                    </Button>
                    </div>
                </CardHeader>
                <CardContent className="min-h-[100px]">
                    {isLoading && ( <div className="flex flex-col items-center justify-center h-full py-6"><Loader2 className="h-8 w-8 animate-spin text-primary" /><p className="mt-3 text-sm text-muted-foreground">AI is crafting content...</p></div>)}
                    {!isLoading && currentContent && (
                    <div className="prose prose-sm dark:prose-invert max-w-none text-foreground/90">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{currentContent}</ReactMarkdown>
                    </div>
                    )}
                    {!isLoading && !currentContent && API_KEY && model && ( <div className="flex flex-col items-center justify-center h-full py-6 text-center"><p className="text-sm text-muted-foreground">No content yet for this section.</p><p className="text-xs text-muted-foreground/80 mt-1">Click "Generate with AI" to create it.</p></div>)}
                    {(!API_KEY || !model) && !isLoading && !currentContent && ( <div className="flex flex-col items-center justify-center h-full py-6 text-center"><p className="text-sm text-destructive">AI features unavailable.</p><p className="text-xs text-destructive/80 mt-1">API Key might be missing or AI model failed to initialize.</p></div>)}
                </CardContent>
                </Card>
            );
          })}
        </div>
      </div>
    </>
  );
}
