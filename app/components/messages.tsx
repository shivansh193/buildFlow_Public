"use client";

import { Card } from "../components/ui/card";
import { Plus, TrendingUp, Search } from "lucide-react";
import { useState, useMemo } from "react";

export type InteractionType = 'add-feature' | 'expand-tech' | 'market-research';

type InteractiveElement = {
  id: string;
  text: string;
  type: InteractionType;
  context?: string;
};

type MessageProps = {
  content: string;
  time: string;
  isSender: boolean;
  interactiveElements?: InteractiveElement[];
  onInteraction?: (text: string, type: InteractionType, context?: string) => void;
};

const getInteractionIcon = (type: InteractionType) => {
  const iconProps = { size: 14, className: "text-current shrink-0" };
  switch (type) {
    case 'add-feature': return <Plus {...iconProps} />;
    case 'expand-tech': return <TrendingUp {...iconProps} />;
    case 'market-research': return <Search {...iconProps} />;
    default: return <Plus {...iconProps} />;
  }
};

const getInteractionLabel = (type: InteractionType) => {
  switch (type) {
    case 'add-feature': return 'Add Feature';
    case 'expand-tech': return 'Expand Tech';
    case 'market-research': return 'Research Market';
    default: return 'Action';
  }
};

const parseInteractiveContent = (content: string): { parsedContent: string; elements: InteractiveElement[] } => {
  const elements: InteractiveElement[] = [];
  const finalSegments: string[] = [];
  let lastIndex = 0;
  let elementIdx = 0;

  // Pattern to match *suggestion text* followed by interaction markers
  const pattern = /\*(.*?)\*\s*⟨(add-feature|expand-tech|market-research)(?::([^⟩]+))?⟩/g;
  let match;

  while ((match = pattern.exec(content)) !== null) {
    const suggestionText = match[1].trim();
    const type = match[2] as InteractionType;
    const contextRaw = match[3];

    // Add text before this match
    finalSegments.push(content.substring(lastIndex, match.index));

    const elementId = `element-${elementIdx++}`;
    
    elements.push({ 
      id: elementId, 
      text: suggestionText,
      type, 
      context: contextRaw ? contextRaw.trim() : undefined 
    });

    // Add the suggestion text with styling and the interactive button marker
    finalSegments.push(`**${suggestionText}** [INTERACTIVE:${elementId}]`);

    lastIndex = pattern.lastIndex;
  }

  // Add any trailing text after the last match
  finalSegments.push(content.substring(lastIndex));
  
  const parsedContent = finalSegments.filter(s => s !== undefined && s !== null).join('');
  return { parsedContent, elements };
};

const InteractiveContent = ({ 
  content, 
  elements, 
  onInteraction, 
  isSender 
}: { 
  content: string; 
  elements: InteractiveElement[]; 
  onInteraction?: (text: string, type: InteractionType, context?: string) => void;
  isSender: boolean;
}) => {
  const [selectedElementIds, setSelectedElementIds] = useState<Set<string>>(new Set());

  const handleElementClick = (element: InteractiveElement) => {
    setSelectedElementIds(prev => {
      const newSet = new Set(prev);
      newSet.add(element.id);
      return newSet;
    });

    // Reset selection after visual feedback
    setTimeout(() => setSelectedElementIds(prev => {
      const newSet = new Set(prev);
      newSet.delete(element.id);
      return newSet;
    }), 1000);

    onInteraction?.(element.text, element.type, element.context);
  };

  const renderedParts = useMemo(() => {
    const parts = content.split(/(\[INTERACTIVE:[^\]]+\])/g);
    const result: JSX.Element[] = [];
    
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (part && part.startsWith('[INTERACTIVE:') && part.endsWith(']')) {
        const elementId = part.substring('[INTERACTIVE:'.length, part.length - 1);
        const element = elements.find(el => el.id === elementId);
        
        if (element) {
          const isSelected = selectedElementIds.has(element.id);
          result.push(
            <button
              key={element.id}
              onClick={() => handleElementClick(element)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 ml-2 my-1 rounded-full text-xs font-medium transition-all hover:scale-[1.05] active:scale-[0.95] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                isSelected
                  ? 'bg-green-500/20 text-green-600 dark:text-green-400 border border-green-500/40 shadow-lg'
                  : 'bg-blue-500/10 text-blue-600 hover:bg-blue-500/20 border border-blue-500/30 dark:bg-blue-500/20 dark:text-blue-400 dark:hover:bg-blue-500/30'
              }`}
              title={`${getInteractionLabel(element.type)}: ${element.text}`}
            >
              {getInteractionIcon(element.type)}
              <span>{getInteractionLabel(element.type)}</span>
            </button>
          );
        }
      } else {
        if (part) {
          // Parse markdown-style bold text
          const boldParsed = part.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
          result.push(
            <span 
              key={`text-${i}`} 
              dangerouslySetInnerHTML={{ __html: boldParsed }}
            />
          );
        }
      }
    }
    return result;
  }, [content, elements, onInteraction, selectedElementIds]);

  return <div className="leading-relaxed whitespace-pre-wrap">{renderedParts}</div>;
};

export default function Message({ content, time, isSender, interactiveElements: explicitElements, onInteraction }: MessageProps) {
  const shouldParse = !isSender && onInteraction;
  
  const { parsedContent, elements } = useMemo(() => {
    if (explicitElements) {
      return { parsedContent: content, elements: explicitElements };
    }
    if (shouldParse) {
      return parseInteractiveContent(content);
    }
    return { parsedContent: content, elements: [] };
  }, [content, explicitElements, shouldParse]);

  const hasInteractiveElements = elements.length > 0 && shouldParse;

  return (
    <div className={isSender ? "flex justify-end" : "flex justify-start"}>
      <div className={`max-w-[75%] md:max-w-[70%] ${isSender ? "animate-slide-in-right" : "animate-slide-in-left"}`}>
        <Card
          className={
            isSender
              ? "p-3 sm:p-4 bg-gradient-to-br from-primary/90 to-primary shadow-lg"
              : "p-3 sm:p-4 bg-card/60 shadow-sm backdrop-blur-sm"
          }
        >
          <div className={isSender ? "text-sm text-primary-foreground" : "text-sm text-foreground/90"}>
            {hasInteractiveElements ? (
              <InteractiveContent 
                content={parsedContent}
                elements={elements}
                onInteraction={onInteraction}
                isSender={isSender}
              />
            ) : (
              <p className="whitespace-pre-wrap">{content}</p>
            )}
          </div>
          <div
            className={
              isSender
                ? "text-xs mt-2 text-primary-foreground/70 text-right"
                : "text-xs mt-2 text-muted-foreground/70 text-left"
            }
          >
            {time}
          </div>
        </Card>
      </div>
    </div>
  );
}