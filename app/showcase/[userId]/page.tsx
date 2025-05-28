// app/showcase/[userId]/page.tsx
import { db } from '@/lib/firebase';
import { doc, getDoc, collection, query, where, orderBy, getDocs, Timestamp, DocumentData } from 'firebase/firestore';
import { Metadata } from 'next';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { UserCircle, Briefcase, ExternalLink } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '../../components/ui/avatar'; // Assuming you have Avatar

// --- Embedded Type Definitions (from your types or page.tsx) ---
// Make sure these match the structure in Firestore
interface UserProfile {
  uid: string;
  email?: string | null;
  firstName?: string;
  lastName?: string;
  displayName?: string;
  photoURL?: string;
  bio?: string; // Add a bio field to your user profiles
  // Add other relevant public profile fields
}

interface PublishedProjectShowcaseData { // Simplified for display on this page
  originalProjectId: string;
  name: string;
  summary?: string;
  publishedAt: string; // ISO string
  // You might add a coverImageURL later
}
// --- End Type Definitions ---

const toISOStringSafe = (timestamp: any): string => {
  if (timestamp instanceof Timestamp) return timestamp.toDate().toISOString();
  if (timestamp && typeof timestamp === 'object' && 'seconds' in timestamp && 'nanoseconds' in timestamp) {
    return new Timestamp(timestamp.seconds, timestamp.nanoseconds).toDate().toISOString();
  }
  return new Date(0).toISOString();
};

async function getUserShowcaseData(userId: string): Promise<{ userProfile: UserProfile | null; publishedProjects: PublishedProjectShowcaseData[] }> {
  let userProfile: UserProfile | null = null;
  const publishedProjects: PublishedProjectShowcaseData[] = [];

  try {
    // Fetch user profile
    const userDocRef = doc(db, "users", userId);
    const userDocSnap = await getDoc(userDocRef);
    if (userDocSnap.exists()) {
      const data = userDocSnap.data();
      userProfile = {
        uid: userDocSnap.id,
        email: data.email || null,
        firstName: data.firstName || '',
        lastName: data.lastName || '',
        displayName: data.displayName || `${data.firstName || ''} ${data.lastName || ''}`.trim() || 'Anonymous User',
        photoURL: data.photoURL || '',
        bio: data.bio || 'This user has not set a bio yet.',
      };
    }

    // Fetch published projects by this user
    const publishedQuery = query(
      collection(db, "publishedProjects"),
      where("ownerId", "==", userId),
      orderBy("publishedAt", "desc")
    );
    const publishedSnapshot = await getDocs(publishedQuery);
    publishedSnapshot.forEach((docSnap) => {
      const data = docSnap.data() as DocumentData; // Cast from parent page's PublishedProjectData
      publishedProjects.push({
        originalProjectId: data.originalProjectId || docSnap.id,
        name: data.name || "Untitled Project",
        summary: data.summary || "No summary available.",
        publishedAt: toISOStringSafe(data.publishedAt),
      });
    });

  } catch (error) {
    console.error("Error fetching user showcase data:", error);
  }

  return { userProfile, publishedProjects };
}

export async function generateMetadata({ params }: { params: { userId: string } }): Promise<Metadata> {
  const { userProfile } = await getUserShowcaseData(params.userId);
  if (!userProfile) {
    return { title: 'User Showcase Not Found' };
  }
  return { title: `${userProfile.displayName}'s Published Projects` };
}

  export default async function UserShowcasePage({ params }: { params: { userId: string } }) {
    const { userId } = params;
    const { userProfile, publishedProjects } = await getUserShowcaseData(userId);
  
    if (!userProfile) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-background via-muted/20 to-background p-6 text-foreground">
          <UserCircle className="w-24 h-24 text-destructive/50 mb-4" />
          <h1 className="text-2xl font-semibold text-destructive mb-2">User Profile Not Found</h1>
          <p className="text-muted-foreground">The requested user profile does not exist or is private.</p>
        </div>
      );
    }
  
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background text-foreground p-4 md:p-8 selection:bg-primary/20">
        <div className="container mx-auto max-w-4xl">
          {/* User Profile Section */}
          <Card className="mb-12 shadow-xl bg-card/60 backdrop-blur-lg border-border/30 rounded-xl overflow-hidden">
            <div className="md:flex">
              <div className="md:flex-shrink-0 p-6 md:p-8 flex justify-center md:justify-start">
                <Avatar className="h-32 w-32 md:h-40 md:w-40 text-6xl border-4 border-primary/30 shadow-lg">
                  <AvatarImage src={userProfile.photoURL || undefined} alt={userProfile.displayName} className="object-cover"/>
                  <AvatarFallback className="bg-muted text-muted-foreground">
                    {userProfile.firstName?.charAt(0) || 'U'}
                    {userProfile.lastName?.charAt(0) || ''}
                  </AvatarFallback>
                </Avatar>
              </div>
              <div className="p-6 md:p-8 text-center md:text-left">
                <h1 className="text-3xl md:text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-primary via-accent-foreground to-secondary mb-1">
                  {userProfile.displayName}
                </h1>
                {userProfile.email && (
                  <a href={`mailto:${userProfile.email}`} className="text-sm text-primary/80 hover:text-primary transition-colors">
                    {userProfile.email}
                  </a>
                )}
                <p className="text-md text-foreground/80 mt-4 leading-relaxed">
                  {userProfile.bio || "This innovator is currently letting their work speak for itself! More details coming soon."}
                </p>
                {/* Add social links or website here later */}
              </div>
            </div>
          </Card>
  
          {/* Published Projects Section */}
          <div>
            <h2 className="text-2xl md:text-3xl font-semibold text-foreground mb-8 flex items-center justify-center md:justify-start">
              <Briefcase className="mr-3 h-7 w-7 text-primary" /> Published Projects
            </h2>
            {publishedProjects.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 md:gap-8">
                {publishedProjects.map((project) => (
                  <Card 
                    key={project.originalProjectId} 
                    className="group bg-card/50 backdrop-blur-md border-border/20 rounded-lg hover:shadow-primary/20 hover:shadow-xl hover:border-primary/40 transition-all duration-300 ease-in-out transform hover:-translate-y-1 flex flex-col justify-between"
                  >
                    <CardHeader className="pb-3">
                      <CardTitle className="text-xl text-foreground/90 group-hover:text-primary transition-colors">
                        {project.name}
                      </CardTitle>
                      <CardDescription className="text-xs text-muted-foreground pt-1">
                        Published: {new Date(project.publishedAt).toLocaleDateString()}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex-grow">
                      <p className="text-sm text-foreground/70 line-clamp-3 mb-4 h-16"> {/* Fixed height for summary */}
                        {project.summary}
                      </p>
                    </CardContent>
                    <div className="p-4 pt-0"> {/* Footer for button */}
                      <Link href={`/published-project/${project.originalProjectId}`} legacyBehavior passHref>
                        <Button variant="outline" size="sm" className="w-full border-primary/50 text-primary hover:bg-primary hover:text-primary-foreground transition-all duration-300 group-hover:scale-105">
                          View Details <ExternalLink className="ml-2 h-4 w-4" />
                        </Button>
                      </Link>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-16 bg-card/30 rounded-lg shadow-inner border border-border/20">
                <Briefcase className="w-16 h-16 text-muted-foreground/40 mx-auto mb-4" />
                <p className="text-lg text-muted-foreground">No masterpieces published yet.</p>
                <p className="text-sm text-muted-foreground/80">Stay tuned for future innovations!</p>
              </div>
            )}
          </div>
  
          <footer className="mt-16 text-center text-sm text-muted-foreground/70 py-8 border-t border-border/20">
              Powered by Innovation | © {new Date().getFullYear()} {userProfile.displayName}
          </footer>
        </div>
      </div>
    );
  }