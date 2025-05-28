// app/dashboard/page.tsx
"use client"; // Keep this if DashboardPage itself needs client-side hooks like useContext for Auth

import { useContext, useEffect } from "react"; // Keep if using AuthContext here
import { useRouter } from "next/navigation"; // Keep if using AuthContext here for redirect
import DashboardContent from "./component/dashboardContent"; // Assuming DashboardContent is in the same folder
import { AuthContext } from "../context/authContext"; // Path to your AuthContext
import { Loader2 } from "lucide-react";
import { Button } from "../components/ui/button";
export default function DashboardPage() {
  const { user } = useContext(AuthContext);
  const router = useRouter();

  useEffect(() => {
    // If AuthContext indicates user is resolved but not logged in
    if (user === null) {
      router.push('/auth/signin'); // Or your login page
    }
  }, [user, router]);

  if (user === undefined) { // Auth state not yet determined by AuthContext
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background p-6 flex items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="ml-3 text-muted-foreground">Authenticating...</p>
      </div>
    );
  }
  
  if (!user) { // Auth state resolved, and user is not logged in (already handled by useEffect but good failsafe)
     return ( // Or redirect as done in useEffect
        <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background p-6 flex flex-col items-center justify-center">
          <p className="text-muted-foreground mb-4">Please sign in to view your dashboard.</p>
          <Button onClick={() => router.push('/auth/signin')}>Sign In</Button>
        </div>
     );
  }

  // If user is authenticated, render the DashboardContent
  return <DashboardContent userId={user.uid} />;
}