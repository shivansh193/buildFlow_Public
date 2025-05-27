// app/project/[id]/components/AddTeammateModal.tsx
"use client";

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/app/components/ui/dialog";
import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import { ScrollArea } from '@/app/components/ui/scroll-area';
import { UserPlus } from 'lucide-react';

interface AddTeammateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddTeammate: (newTeammateId: string) => Promise<void>;
  currentTeamMembers: string[];
  projectId: string;
}

interface FoundUser { // Define a type for users found in search
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
}

export function AddTeammateModal({
  isOpen,
  onClose,
  onAddTeammate,
  currentTeamMembers,
  projectId
}: AddTeammateModalProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<FoundUser[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setSearchTerm("");
      setSearchResults([]);
      setSelectedUserId(null);
    }
  }, [isOpen]);

  const handleSearch = async () => {
    if (searchTerm.trim().length < 3) {
      setSearchResults([]);
      return;
    }
    setIsLoading(true);
    try {
      // Search by email (you might want to search by name too, requiring more complex queries or a search service)
      const usersRef = collection(db, "users");
      const q = query(
        usersRef,
        where("email", ">=", searchTerm.toLowerCase()),
        where("email", "<=", searchTerm.toLowerCase() + '\uf8ff'), // \uf8ff is a high Unicode character for prefix matching
        limit(10)
      );
      const querySnapshot = await getDocs(q);
      const users: FoundUser[] = [];
      querySnapshot.forEach((doc) => {
        if (!currentTeamMembers.includes(doc.id)) { // Exclude current team members
          const data = doc.data();
          users.push({
            id: doc.id,
            email: data.email,
            firstName: data.firstName,
            lastName: data.lastName
          });
        }
      });
      setSearchResults(users);
    } catch (error) {
      console.error("Error searching users:", error);
      alert("Failed to search for users.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddClick = async () => {
    if (selectedUserId) {
      await onAddTeammate(selectedUserId);
      // onClose(); // ProjectClientWrapper will close it after successful addition
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md bg-card text-foreground">
        <DialogHeader>
          <DialogTitle className="flex items-center"><UserPlus size={20} className="mr-2"/> Add Teammate</DialogTitle>
        </DialogHeader>
        <div className="py-4 space-y-4">
          <div className="flex gap-2">
            <Input
              placeholder="Search by email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-background"
            />
            <Button onClick={handleSearch} disabled={isLoading || searchTerm.trim().length < 3}>
              {isLoading ? "Searching..." : "Search"}
            </Button>
          </div>
          {searchResults.length > 0 && (
            <ScrollArea className="h-48 border border-border rounded-md p-2 bg-background">
              <p className="text-xs text-muted-foreground mb-2">Select a user to add:</p>
              {searchResults.map((user) => (
                <div
                  key={user.id}
                  onClick={() => setSelectedUserId(user.id)}
                  className={`p-2 rounded cursor-pointer hover:bg-muted/50
                              ${selectedUserId === user.id ? 'bg-primary/20 text-primary-foreground' : ''}`}
                >
                  <p className="font-medium text-sm">{user.firstName || ''} {user.lastName || ''}</p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                </div>
              ))}
            </ScrollArea>
          )}
          {searchTerm.trim().length >=3 && searchResults.length === 0 && !isLoading && (
             <p className="text-sm text-center text-muted-foreground py-4">No users found matching your search, or they are already on the team.</p>
          )}
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" onClick={onClose}>Cancel</Button>
          </DialogClose>
          <Button onClick={handleAddClick} disabled={!selectedUserId}>
            Add Teammate
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}