"use client";

import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Card } from "../components/ui/card";
import { ScrollArea } from "../components/ui/scroll-area";
import Message from "../components/messages";
import { useEffect, useRef, useState } from "react";
import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold, ChatSession } from "@google/generative-ai";
import { InteractionType } from "../components/messages";
import { ChevronRight, ChevronLeft, Lightbulb, TrendingUp, Search, X, Save, RefreshCw } from "lucide-react";

// Firebase imports
import { db } from "../../lib/firebase"; // Assuming db is exported from your firebase config
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { useAuth } from "../context/authContext"; // Your AuthContext

interface AppMessage {
  id: string;
  content: string;
  time: string;
  isSender: boolean;
}

interface ProductFeature {
  id: string;
  title: string;
  description: string;
  type: 'feature' | 'tech' | 'research';
  addedAt: string;
}

interface ProductInfo {
  name: string;
  summary: string;
  features: ProductFeature[];
}

// --- IMPORTANT SECURITY WARNING ---
// The API Key "AIzaSy..." is visible here.
// In a real application, this key MUST be kept secret and NOT hardcoded in client-side code.
// Use environment variables (e.g., process.env.NEXT_PUBLIC_GEMINI_API_KEY)
// and ensure your build process handles them correctly.
const API_KEY = "AIzaSyADqqdP3SRbWcBg7trSXOxroRsdJDq0S7o"; // WARNING: Hardcoded API Key
if (!API_KEY) {
  console.warn("Gemini API Key is missing. Please set NEXT_PUBLIC_GEMINI_API_KEY environment variable.");
}

const genAI = new GoogleGenerativeAI(API_KEY);
const model = genAI.getGenerativeModel({
  model: "gemini-1.5-flash-latest",
});

const generationConfig = {
  temperature: 0.8,
  topP: 0.95,
  topK: 64,
  maxOutputTokens: 8192,
  // responseMimeType: "text/plain", // Let's set this per session for clarity
};

const safetySettings = [
  { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
  { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
  { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
  { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
];

const mainChatSystemPrompt = `You are an AI brainstorming assistant helping users develop and refine product ideas. Your responses should be conversational and focused on creative exploration.

IMPORTANT FORMATTING RULES:
When suggesting features, technical topics, or market research opportunities, use this specific syntax:
- For suggested features: *feature description* ⟨add-feature⟩
- For technical topics that can be expanded: *technical concept* ⟨expand-tech:specific_area⟩  
- For market research opportunities: *market/industry* ⟨market-research:research_focus⟩

Examples:
- "You could implement *real-time data synchronization* ⟨add-feature⟩ to keep all users updated."
- "Consider *distributed database architecture* ⟨expand-tech:scalability⟩ for handling large datasets."
- "Research the *SaaS database market* ⟨market-research:competitive_landscape⟩ to understand positioning."

Only use these markers for:
1. Concrete features that can be added to a product
2. Technical concepts that warrant deeper exploration
3. Specific markets/industries that can be researched

Keep your tone conversational and focus on brainstorming. Don't overuse the interactive markers - only when genuinely helpful for the user's product development process.`;

const rightPanelSystemPrompt = `You are an AI assistant that specializes in refining product information.
Your tasks are:
1. Given an initial product description or chat transcript, generate a concise and catchy product name and a brief (1-2 sentence) summary.
   Respond ONLY with a valid JSON object like this: {"name": "PRODUCT_NAME", "summary": "PRODUCT_SUMMARY"}. Do NOT use markdown like \`\`\`json ... \`\`\`. Ensure the JSON is well-formed.
2. Given an existing product summary and a newly added feature/tech item/research point, update the summary to incorporate the new information while keeping it concise.
   Respond ONLY with a valid JSON object like this: {"summary": "UPDATED_SUMMARY"}. Do NOT use markdown like \`\`\`json ... \`\`\`. Ensure the JSON is well-formed.
Do not add any conversational fluff, just the JSON.`;


export default function ChatPage() {
  const { user } = useAuth(); // Get user from AuthContext
  const [messages, setMessages] = useState<AppMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false); // For main chat
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(true);
  const [productInfo, setProductInfo] = useState<ProductInfo>({
    name: "Your Product Idea",
    summary: "Start brainstorming. The AI will generate a name and summary here.",
    features: []
  });
  const [isRightPanelLoading, setIsRightPanelLoading] = useState(false); // For right panel AI activity
  const [isCommitting, setIsCommitting] = useState(false); // For "Commit to DB" button

  // Main chat session
  const [mainChatSession, setMainChatSession] = useState<ChatSession | null>(() => {
    if (!API_KEY) return null;
    try {
      return model.startChat({
        generationConfig: {...generationConfig, responseMimeType: "text/plain"},
        safetySettings,
        history: [
          { role: "user", parts: [{ text: mainChatSystemPrompt }] },
          { role: "model", parts: [{ text: "I'm ready to help you brainstorm and develop your product idea! What kind of product are you thinking about creating?" }] }
        ],
      });
    } catch (error) {
      console.error("Failed to initialize main chat session:", error);
      return null;
    }
  });

  // Right panel agent chat session
  const [rightPanelChatSession, setRightPanelChatSession] = useState<ChatSession | null>(() => {
    if (!API_KEY) return null;
    try {
      return model.startChat({
        generationConfig: { ...generationConfig, responseMimeType: "application/json" }, // Explicitly ask for JSON
        safetySettings,
        history: [{ role: "user", parts: [{ text: rightPanelSystemPrompt }] }],
      });
    } catch (error) {
      console.error("Failed to initialize right panel chat session:", error);
      return null;
    }
  });

  const scrollAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages([
      {
        id: "initial-ai-message",
        content: "Hello! I'm here to help you brainstorm and develop your product idea. What kind of product are you thinking about creating? For example, you could describe a *database management system* ⟨add-feature⟩ or any other concept you have in mind!",
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isSender: false,
      },
    ]);
  }, []);

  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollViewport = scrollAreaRef.current.querySelector('div[data-radix-scroll-area-viewport]');
      if (scrollViewport) {
        scrollViewport.scrollTop = scrollViewport.scrollHeight;
      }
    }
  }, [messages]);

  const updateProductInfoWithAI = async (contextText: string, isInitial: boolean = false) => {
    if (!rightPanelChatSession || !API_KEY) {
      console.warn("Right panel AI session not available.");
      return;
    }
    console.log(`[RightPanelAI] Requesting update. Initial: ${isInitial}. Context:`, contextText);
    setIsRightPanelLoading(true);
    try {
      let promptToPanelAI = "";
      if (isInitial) {
        promptToPanelAI = `Context for new product: "${contextText}". Generate a product name and summary.`;
      } else {
        promptToPanelAI = `Current product summary: "${productInfo.summary}". A new element ("${contextText}") was added. Update the summary.`;
      }
      console.log("[RightPanelAI] Sending prompt:", promptToPanelAI);

      const result = await rightPanelChatSession.sendMessage(promptToPanelAI);
      const responseText = result.response.text();
      console.log("[RightPanelAI] Raw response text:", responseText);

      let jsonData;
      try {
        jsonData = JSON.parse(responseText);
        console.log("[RightPanelAI] Parsed JSON data:", jsonData);
      } catch (parseError) {
        console.error("[RightPanelAI] Failed to parse JSON. Raw text was:", responseText, "Error:", parseError);
        setProductInfo(prev => ({
          ...prev,
          summary: prev.summary + "\n(AI summary update failed: invalid format)"
        }));
        setIsRightPanelLoading(false);
        return;
      }

      if (isInitial && jsonData.name && jsonData.summary) {
        setProductInfo(prev => ({
          ...prev,
          name: jsonData.name,
          summary: jsonData.summary,
        }));
        console.log("[RightPanelAI] Updated initial product info:", {name: jsonData.name, summary: jsonData.summary});
      } else if (!isInitial && jsonData.summary) {
        setProductInfo(prev => ({
          ...prev,
          summary: jsonData.summary,
        }));
        console.log("[RightPanelAI] Updated product summary:", jsonData.summary);
      } else {
        console.warn("[RightPanelAI] AI did not return expected JSON structure:", jsonData);
        setProductInfo(prev => ({
            ...prev,
            summary: prev.summary + "\n(AI summary update failed: unexpected structure)"
          }));
      }

    } catch (error) {
      console.error("[RightPanelAI] Error communicating with AI:", error);
      setProductInfo(prev => ({
        ...prev,
        summary: prev.summary + "\n(AI summary update failed: API error)"
      }));
    } finally {
      setIsRightPanelLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (inputValue.trim() === "" || isLoading || !mainChatSession || !API_KEY) return;

    const userMessage: AppMessage = {
      id: Date.now().toString(),
      content: inputValue,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isSender: true,
    };
    setMessages((prevMessages) => [...prevMessages, userMessage]);
    const currentInputValue = inputValue;
    setInputValue("");
    setIsLoading(true);

    const isFirstBrainstormMessage = messages.filter(m => m.isSender).length === 0 && currentInputValue.length > 10;

    try {
      const result = await mainChatSession.sendMessage(currentInputValue);
      const aiResponse = result.response.text();

      const aiMessage: AppMessage = {
        id: (Date.now() + 1).toString(),
        content: aiResponse,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isSender: false,
      };
      setMessages((prevMessages) => [...prevMessages, aiMessage]);

      if (isFirstBrainstormMessage && API_KEY && rightPanelChatSession) {
        console.log("[MainChat] First brainstorm message detected. Triggering right panel AI for initial summary.");
        const initialContext = `User's initial product idea: "${currentInputValue}". AI's first thought: "${aiResponse}"`;
        await updateProductInfoWithAI(initialContext, true);
      }

    } catch (error) {
      console.error("Error sending message to Gemini:", error);
      const errorMessage: AppMessage = {
        id: (Date.now() + 1).toString(),
        content: "Sorry, I encountered an error communicating with the AI. Please check your API key and try again.",
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isSender: false,
      };
      setMessages((prevMessages) => [...prevMessages, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInteraction = async (
    text: string,
    type: InteractionType,
    context?: string
  ) => {
    if (isLoading || !mainChatSession || !API_KEY) return;

    let promptForMainAI = "";
    let featureTitle = text;
    let featureDescription = context || `Details for: ${text}`;
    let featureType: 'feature' | 'tech' | 'research' = 'feature';

    switch (type) {
      case "add-feature":
        promptForMainAI = `Great! I've added "${text}" as a feature. Can you elaborate on how this feature would work and suggest any related functionality or considerations?`;
        break;
      case "expand-tech":
        featureType = 'tech';
        featureTitle = `Tech: ${text}`;
        featureDescription = context ? `Technical deep-dive on ${text}: ${context}` : `Technical concept: ${text}`;
        promptForMainAI = `Let's dive deeper into ${text}${context ? ` focusing on ${context}` : ""}. Can you explain the technical implementation, benefits, and potential challenges?`;
        break;
      case "market-research":
        featureType = 'research';
        featureTitle = `Research: ${text}`;
        featureDescription = context ? `Market research for ${text}: ${context}` : `Market analysis: ${text}`;
        promptForMainAI = `I'd like to research ${text}${context ? ` with focus on ${context}` : ""}. Can you provide market insights, key players, trends, and opportunities?`;
        break;
      default:
        promptForMainAI = `Tell me more about ${text}.`;
    }

    const newFeature: ProductFeature = {
      id: Date.now().toString(),
      title: featureTitle,
      description: featureDescription,
      type: featureType,
      addedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    
    setProductInfo(prev => ({
      ...prev,
      features: [...prev.features, newFeature]
    }));

    if (rightPanelChatSession && API_KEY) {
      console.log("[MainChat] Interaction detected. Triggering right panel AI for summary update.");
      await updateProductInfoWithAI(`Added ${featureType}: "${text}" (Context: ${featureDescription})`, false);
    }
    
    setIsLoading(true);

    try {
      const result = await mainChatSession.sendMessage(promptForMainAI);
      const aiResponse = result.response.text();
      
      const aiMessage: AppMessage = {
        id: (Date.now() + 1).toString(),
        content: aiResponse,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isSender: false,
      };
      setMessages((prevMessages) => [...prevMessages, aiMessage]);
    } catch (error) {
      console.error("Error sending interaction to Gemini:", error);
       setMessages((prevMessages) => [...prevMessages, {
        id: (Date.now() + 1).toString(),
        content: "Sorry, I encountered an error processing that request.",
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isSender: false,
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const removeFeature = (featureId: string) => {
    setProductInfo(prev => ({
      ...prev,
      features: prev.features.filter(f => f.id !== featureId)
    }));
    // Optionally, trigger summary update after removal if desired
    // if (rightPanelChatSession && API_KEY) {
    //   const removedFeature = productInfo.features.find(f => f.id === featureId);
    //   if (removedFeature) {
    //      updateProductInfoWithAI(`The element "${removedFeature.title}" was removed. Please regenerate the summary based on remaining items.`, false);
    //   }
    // }
  };
  
  const regenerateProductInfo = async () => {
    if (!rightPanelChatSession || !API_KEY) {
      alert("Right panel AI is not available. Check API Key.");
      return;
    }
    console.log("[ManualTrigger] Regenerating product info.");
    let contextForRegeneration = `Current product name: ${productInfo.name}\nCurrent summary: ${productInfo.summary}\n`;
    if (messages.length > 1) {
      contextForRegeneration += "Recent conversation highlights (last 3 messages from user/AI):\n";
      messages.slice(-6) // Take last 6 messages to get up to 3 user/AI pairs
        .forEach(msg => {
          contextForRegeneration += `${msg.isSender ? "User" : "AI"}: ${msg.content.substring(0, 150)}...\n`;
        });
    }
    if (productInfo.features.length > 0) {
      contextForRegeneration += "\nCurrent features/elements:\n";
      productInfo.features.forEach(f => {
        contextForRegeneration += `- ${f.title}: ${f.description.substring(0,100)}...\n`;
      });
    } else {
        contextForRegeneration += "No features added yet. Base it on the conversation if possible, or provide a generic starting point."
    }
    
    await updateProductInfoWithAI(contextForRegeneration, true); // true for initial, to get name and summary
  };

  const handleCommitToDB = async () => {
    if (!user) {
      alert("Please log in to save your project.");
      return;
    }
    if (!productInfo.name || productInfo.name === "Your Product Idea") {
        alert("Please generate a product name first (e.g., send a message or use 'Regenerate Info').");
        return;
    }

    setIsCommitting(true);
    console.log("[DB] Attempting to commit product info:", productInfo);

    const projectData = {
      userId: user.uid,
      name: productInfo.name,
      summary: productInfo.summary,
      features: productInfo.features,
      tasks: [], // Empty as requested
      teamMembers: [], // Empty as requested
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      const docRef = await addDoc(collection(db, "projects"), projectData);
      console.log("[DB] Project saved with ID:", docRef.id);
      alert(`Project "${projectData.name}" saved successfully!`);
    } catch (error) {
      console.error("[DB] Error saving project:", error);
      alert("Failed to save project. See console for details.");
    } finally {
      setIsCommitting(false);
    }
  };

  const getFeatureIcon = (type: 'feature' | 'tech' | 'research') => {
    switch (type) {
      case 'feature': return <Lightbulb size={16} className="text-blue-500" />;
      case 'tech': return <TrendingUp size={16} className="text-green-500" />;
      case 'research': return <Search size={16} className="text-purple-500" />;
    }
  };

  return (
    <div className="flex h-screen bg-gradient-to-br from-background via-muted/20 to-background">
      {/* Sidebar (content assumed unchanged) */}
      <div className="w-72 border-r border-border/50 bg-card/50 backdrop-blur-sm p-4 flex flex-col gap-4 animate-fade-in">
        <div className="flex items-center gap-3 pb-4 border-b border-border/50">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/40 animate-pulse flex items-center justify-center">
            <div className="h-6 w-6 rounded-lg bg-primary/80" />
          </div>
          <div className="font-semibold text-foreground/90">Brainstorm Hub</div>
        </div>
        <div className="space-y-2.5">
          <div className="text-sm font-medium text-muted-foreground/80">Brainstorming Tips</div>
          <div className="p-3 rounded-xl bg-accent/30 text-sm text-muted-foreground">
            💡 Describe your product idea to get started
          </div>
          <div className="p-3 rounded-xl bg-accent/30 text-sm text-muted-foreground">
            🚀 Click on suggestions to add features
          </div>
          <div className="p-3 rounded-xl bg-accent/30 text-sm text-muted-foreground">
            📊 Research markets and expand on technical concepts
          </div>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className={`flex-1 flex flex-col bg-background/50 transition-all duration-300 ${isRightPanelOpen ? 'mr-80' : 'mr-0'}`}>
        <div className="h-16 border-b border-border/50 bg-card/50 backdrop-blur-sm flex items-center justify-between px-6 animate-fade-in">
          <div className="font-semibold text-foreground/90">Product Brainstorming {user ? `(User: ${user.displayName || user.email?.split('@')[0]})` : '(Not Logged In)'}</div>
          <Button variant="ghost" size="sm" onClick={() => setIsRightPanelOpen(!isRightPanelOpen)} className="flex items-center gap-2">
            {isRightPanelOpen ? <ChevronRight size={16} /> : <ChevronLeft size={16} />} Product Info
          </Button>
        </div>

        <ScrollArea className="flex-1 p-6" ref={scrollAreaRef}>
          <div className="space-y-6">
            {messages.map((msg) => (
              <Message
                key={msg.id}
                content={msg.content}
                time={msg.time}
                isSender={msg.isSender}
                onInteraction={!msg.isSender && API_KEY && mainChatSession ? handleInteraction : undefined} 
              />
            ))}
            {isLoading && (
               <div className="flex justify-start">
                <Card className="p-3 bg-card/60 shadow-sm backdrop-blur-sm max-w-[70%]">
                  <div className="text-sm text-foreground/90 flex items-center gap-2">
                    <div className="w-2 h-2 bg-primary rounded-full animate-pulse delay-75"></div>
                    <div className="w-2 h-2 bg-primary rounded-full animate-pulse delay-150"></div>
                    <div className="w-2 h-2 bg-primary rounded-full animate-pulse delay-300"></div>
                    <span className="ml-1">AI is thinking...</span>
                  </div>
                </Card>
               </div>
            )}
             {!API_KEY && messages.length === 1 && (
              <Message
                key="no-api-key-warn"
                content="Gemini API Key is not configured. Please set NEXT_PUBLIC_GEMINI_API_KEY. Interactive features are disabled."
                time={new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                isSender={false}
              />
            )}
          </div>
        </ScrollArea>

        <div className="h-24 border-t border-border/50 bg-card/50 backdrop-blur-sm p-4 animate-slide-up">
          <div className="max-w-4xl mx-auto flex gap-3">
            <Input
              placeholder={!API_KEY ? "Gemini API Key missing..." : (user ? "Describe your product idea or ask questions..." : "Please log in to start brainstorming...")}
              className="bg-background/50 border-border/50 focus:border-primary/50 rounded-xl"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && !isLoading && API_KEY && mainChatSession && user && handleSendMessage()}
              disabled={isLoading || !API_KEY || !mainChatSession || !user}
            />
            <Button 
              className="rounded-xl bg-primary/90 hover:bg-primary shadow-sm" 
              onClick={handleSendMessage}
              disabled={isLoading || !API_KEY || !mainChatSession || !user || inputValue.trim() === ""}
            >
              Send
            </Button>
          </div>
        </div>
      </div>

      {/* Right Panel - Product Information */}
      <div className={`fixed right-0 top-0 h-full w-80 bg-card/50 backdrop-blur-sm border-l border-border/50 transform transition-transform duration-300 ${isRightPanelOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="p-4 h-full flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-semibold text-foreground/90">Product Overview</h2>
            <Button variant="ghost" size="icon" onClick={() => setIsRightPanelOpen(false)} className="h-7 w-7">
              <X size={16} />
            </Button>
          </div>
          
          <div className="flex items-center gap-2 mb-4">
            <Button
              variant="outline"
              size="sm"
              onClick={regenerateProductInfo}
              disabled={isRightPanelLoading || !API_KEY || !rightPanelChatSession || !user}
              className="flex-1 text-xs"
            >
              <RefreshCw size={14} className={`mr-2 ${isRightPanelLoading ? 'animate-spin' : ''}`} />
              {isRightPanelLoading ? 'Updating...' : 'Regenerate Info'}
            </Button>
            <Button 
              variant="default" 
              size="sm" 
              onClick={handleCommitToDB} 
              disabled={isRightPanelLoading || !API_KEY || !user || isCommitting}
              className="flex-1 text-xs"
            >
              {isCommitting ? (
                <RefreshCw size={14} className="mr-2 animate-spin" />
              ) : (
                <Save size={14} className="mr-2" />
              )}
              {isCommitting ? 'Saving...' : 'Commit to DB'}
            </Button>
          </div>

          <Card className="p-4 mb-4 bg-background/50">
            <h3 className="font-medium text-sm text-foreground/90 mb-1">{productInfo.name}</h3>
            {isRightPanelLoading && productInfo.summary.includes("Start brainstorming") && (
                <p className="text-xs text-muted-foreground animate-pulse">AI is generating initial summary...</p>
            )}
            {!isRightPanelLoading && productInfo.summary.includes("Start brainstorming") && (
                <p className="text-xs text-muted-foreground">AI will generate summary after your first message.</p>
            )}
            {productInfo.summary && !productInfo.summary.includes("Start brainstorming") && (
                <p className="text-xs text-muted-foreground whitespace-pre-wrap">{productInfo.summary}</p>
            )}
            {isRightPanelLoading && productInfo.summary && !productInfo.summary.includes("Start brainstorming") && (
                 <p className="text-xs text-muted-foreground/70 mt-1 animate-pulse">AI updating summary...</p>
            )}
          </Card>

          <div className="flex-1 min-h-0">
            <div className="text-sm font-medium text-muted-foreground/80 mb-3">
              Added Elements ({productInfo.features.length})
            </div>
            <ScrollArea className="h-full pb-12">
              <div className="space-y-3">
                {productInfo.features.map((feature) => (
                  <Card key={feature.id} className="p-3 bg-background/30">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 flex-1">
                        {getFeatureIcon(feature.type)}
                        <div className="flex-1">
                          <h4 className="text-sm font-medium text-foreground/90 mb-1">{feature.title}</h4>
                          <p className="text-xs text-muted-foreground">{feature.description}</p>
                          <div className="text-xs text-muted-foreground/60 mt-1">Added at {feature.addedAt}</div>
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" onClick={() => removeFeature(feature.id)} className="h-6 w-6 p-0 hover:bg-destructive/20">
                        <X size={12} />
                      </Button>
                    </div>
                  </Card>
                ))}
                {productInfo.features.length === 0 && !isRightPanelLoading && (
                  <div className="text-center py-8 text-muted-foreground/60">
                    <Lightbulb size={24} className="mx-auto mb-2 opacity-50" />
                    <p className="text-sm">Start brainstorming to add features, research, and technical insights to your product!</p>
                  </div>
                )}
              </div>
            </ScrollArea>
          </div>
        </div>
      </div>
    </div>
  );
}