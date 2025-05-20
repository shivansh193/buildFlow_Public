import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import { Card } from "@/app/components/ui/card";
import { ScrollArea } from "@/app/components/ui/scroll-area";

export default function ChatPage() {
  return (
    <div className="flex h-screen bg-gradient-to-br from-background via-muted/20 to-background">
      {/* Sidebar */}
      <div className="w-72 border-r border-border/50 bg-card/50 backdrop-blur-sm p-4 flex flex-col gap-4 animate-fade-in">
        <div className="flex items-center gap-3 pb-4 border-b border-border/50">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/40 animate-pulse flex items-center justify-center">
            <div className="h-6 w-6 rounded-lg bg-primary/80" />
          </div>
          <div className="font-semibold text-foreground/90">Your Workspace</div>
        </div>
        
        <div className="space-y-2.5">
          <div className="text-sm font-medium text-muted-foreground/80">Recent Chats</div>
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="p-3 rounded-xl hover:bg-accent/50 cursor-pointer transition-all duration-200 group hover:shadow-sm"
            >
              <div className="font-medium text-sm group-hover:text-primary/90 transition-colors">
                Chat #{i}
              </div>
              <div className="text-xs text-muted-foreground/70 truncate">
                Last message preview...
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-background/50">
        {/* Chat Header */}
        <div className="h-16 border-b border-border/50 bg-card/50 backdrop-blur-sm flex items-center px-6 animate-fade-in">
          <div className="font-semibold text-foreground/90">Current Chat</div>
        </div>

        {/* Messages Area */}
        <ScrollArea className="flex-1 p-6">
          <div className="space-y-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className={i % 2 === 0 ? 'flex justify-end' : 'flex justify-start'}
              >
                <div
                  className={`max-w-[70%] ${i % 2 === 0 ? 'animate-slide-in-right' : 'animate-slide-in-left'}`}
                >
                  <Card
                    className={i % 2 === 0 
                      ? 'p-4 bg-gradient-to-br from-primary/90 to-primary shadow-lg' 
                      : 'p-4 bg-card/60 shadow-sm backdrop-blur-sm'}
                  >
                    <p className={i % 2 === 0 ? "text-sm text-primary-foreground" : "text-sm text-foreground/90"}>
                      This is a sample message that shows how the chat will look
                      like with some content.
                    </p>
                    <div
                      className={i % 2 === 0 
                        ? 'text-xs mt-2 text-primary-foreground/70' 
                        : 'text-xs mt-2 text-muted-foreground/70'}
                    >
                      12:34 PM
                    </div>
                  </Card>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>

        {/* Input Area */}
        <div className="h-24 border-t border-border/50 bg-card/50 backdrop-blur-sm p-4 animate-slide-up">
          <div className="max-w-4xl mx-auto flex gap-3">
            <Input
              placeholder="Type your message..."
              className="bg-background/50 border-border/50 focus:border-primary/50 rounded-xl"
            />
            <Button className="rounded-xl bg-primary/90 hover:bg-primary shadow-sm">Send</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
  