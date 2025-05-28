// app/published-project/[projectId]/page.tsx
import { db } from '@/lib/firebase';
import { doc, getDoc, Timestamp, DocumentData } from 'firebase/firestore';
import { Metadata } from 'next';
import Link from 'next/link';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { ArrowLeft, Info, Users, BarChart3, Search, Lightbulb, CheckCircle, CalendarDays } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

// --- Embedded Type Definition (from your types or DeepDive page.tsx) ---
interface PublishedProjectDetails {
  originalProjectId: string;
  name: string;
  summary?: string;
  ownerId: string;
  teamMembers: string[]; // User IDs
  publishedAt: string; // ISO String
  marketResearch?: string;
  productDeepDive?: string;
  competitorAnalysis?: string;
  targetAudience?: string;
  keyDifferentiators?: string;
  // Add owner's display name if you want to show it
  ownerDisplayName?: string;
}
// --- End Type Definitions ---

const toISOStringSafe = (timestamp: any): string => {
  if (timestamp instanceof Timestamp) return timestamp.toDate().toISOString();
   if (timestamp && typeof timestamp === 'object' && 'seconds' in timestamp && 'nanoseconds' in timestamp) {
    return new Timestamp(timestamp.seconds, timestamp.nanoseconds).toDate().toISOString();
  }
  return new Date(0).toISOString();
};

async function getPublishedProjectDetails(projectId: string): Promise<PublishedProjectDetails | null> {
  try {
    const projectDocRef = doc(db, "publishedProjects", projectId);
    const projectSnap = await getDoc(projectDocRef);

    if (projectSnap.exists()) {
      const data = projectSnap.data() as DocumentData; // Use PublishedProjectData type from parent
      
      // Optionally fetch owner's display name
      let ownerName = 'Owner';
      if (data.ownerId) {
        const userSnap = await getDoc(doc(db, "users", data.ownerId));
        if (userSnap.exists()) {
            ownerName = userSnap.data()?.displayName || userSnap.data()?.firstName || ownerName;
        }
      }

      return {
        originalProjectId: data.originalProjectId || projectSnap.id,
        name: data.name || "Untitled Project",
        summary: data.summary || "",
        ownerId: data.ownerId,
        teamMembers: data.teamMembers || [],
        publishedAt: toISOStringSafe(data.publishedAt),
        marketResearch: data.marketResearch || "",
        productDeepDive: data.productDeepDive || "",
        competitorAnalysis: data.competitorAnalysis || "",
        targetAudience: data.targetAudience || "",
        keyDifferentiators: data.keyDifferentiators || "",
        ownerDisplayName: ownerName
      };
    }
    return null;
  } catch (error) {
    console.error("Error fetching published project details:", error);
    return null;
  }
}

export async function generateMetadata({ params }: { params: { projectId: string } }): Promise<Metadata> {
  const project = await getPublishedProjectDetails(params.projectId);
  if (!project) {
    return { title: 'Published Project Not Found' };
  }
  return { title: project.name, description: project.summary };
}


// Helper component for rendering sections
const DetailSection: React.FC<{ title: string; content?: string; icon: React.ElementType; defaultOpen?: boolean }> = ({ title, content, icon: Icon }) => {
    if (!content || content.trim().length < 10) return null; // Don't render if content is too short or non-existent
    return (
        <Card className="shadow-lg bg-card/70 backdrop-blur-md border-border/20 rounded-lg overflow-hidden">
            <CardHeader className="bg-card/50 border-b border-border/20 p-4">
                <CardTitle className="flex items-center text-lg font-semibold text-foreground/90">
                    <Icon className="mr-3 h-5 w-5 text-primary flex-shrink-0" /> {title}
                </CardTitle>
            </CardHeader>
            <CardContent className="p-4 md:p-6 prose prose-sm dark:prose-invert max-w-none text-foreground/80 leading-relaxed">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
            </CardContent>
        </Card>
    );
};

export default async function PublishedProjectPage({ params }: { params: { projectId: string } }) {
  const project = await getPublishedProjectDetails(params.projectId);

  if (!project) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-background via-muted/20 to-background p-6 text-foreground">
        <Search className="w-24 h-24 text-destructive/50 mb-4" />
        <h1 className="text-2xl font-semibold text-destructive mb-2">Published Project Not Found</h1>
        <p className="text-muted-foreground">This project may not exist or is no longer publicly available.</p>
        <Link href="/dashboard" className="mt-4"><Button variant="outline">Go to Dashboard</Button></Link>
      </div>
    );
  }

  const sections: Array<{key: keyof PublishedProjectDetails; title: string; icon: React.ElementType}> = [
      { key: 'marketResearch', title: 'Market Insights', icon: BarChart3 },
      { key: 'productDeepDive', title: 'Product Vision', icon: Lightbulb },
      { key: 'competitorAnalysis', title: 'Competitive Landscape', icon: Search },
      { key: 'targetAudience', title: 'Target Audience', icon: Users },
      { key: 'keyDifferentiators', title: 'Our Edge', icon: Info },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/10 to-background text-foreground py-8 px-4 md:px-6 selection:bg-primary/20">
      <div className="container mx-auto max-w-3xl">
      <div className="mb-8">
          <Button variant="outline" size="sm" asChild> 
            <Link href={`/showcase/${project.ownerId}`} className="inline-flex items-center">
                <ArrowLeft className="mr-2 h-4 w-4" /> Back to {project.ownerDisplayName || 'Owner'}'s Showcase
            </Link>
          </Button>
        </div>

        <header className="mb-12 text-center p-6 bg-card/30 backdrop-blur-sm rounded-xl shadow-inner border border-border/10">
          <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-primary via-accent-foreground to-secondary mb-4">
            {project.name}
          </h1>
          <div className="prose prose-base dark:prose-invert max-w-2xl mx-auto text-muted-foreground">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{project.summary || "An innovative project."}</ReactMarkdown>
          </div>
          <div className="mt-6 text-xs text-muted-foreground/80 flex items-center justify-center">
            <CalendarDays className="mr-1.5 h-4 w-4" />
            <span>Published on: {new Date(project.publishedAt).toLocaleDateString()}</span>
            {project.ownerDisplayName && <span className="mx-1">•</span>}
            {project.ownerDisplayName && <span>By: {project.ownerDisplayName}</span>}
          </div>
        </header>

        <div className="space-y-10">
          {sections.map(section => (
            <DetailSection 
              key={section.key}
              title={section.title}
              content={project[section.key] as string | undefined}
              icon={section.icon}
            />
          ))}
        </div>

        <footer className="mt-20 text-center text-xs text-muted-foreground/60 py-8 border-t border-border/10">
          Showcasing innovation | {project.name}
        </footer>
      </div>
    </div>
  );
}