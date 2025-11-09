import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Message, Agent } from "@/types/agent";
import { ChatMessage } from "@/components/ChatMessage";
import { ChatInput } from "@/components/ChatInput";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Navigation } from "@/components/Navigation";
import { Sidebar } from "@/components/Sidebar";
import { Sparkles, Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { z } from "zod";
import { NeoAiLogo } from "@/components/NeoAiLogo";

const authSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  fullName: z.string().min(2, "Name must be at least 2 characters").optional(),
});
interface QueryHistory {
  id: string;
  content: string;
  agents: Agent[];
  timestamp: Date;
}
const Index = () => {
  const navigate = useNavigate();
  const {
    toast
  } = useToast();
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [queryHistory, setQueryHistory] = useState<QueryHistory[]>([]);
  const [user, setUser] = useState<any>(null);
  const [showAuthDialog, setShowAuthDialog] = useState(false);
  const [pendingMessage, setPendingMessage] = useState<{ content: string; agents: Agent[] } | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Handle demo query from URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const demoQuery = params.get('q');
    if (demoQuery) {
      // Scroll to input and focus
      setTimeout(() => {
        const input = document.querySelector('textarea') as HTMLTextAreaElement;
        if (input) {
          input.value = demoQuery;
          input.focus();
        }
      }, 100);
    }
  }, []);
  
  useEffect(() => {
    supabase.auth.getSession().then(({
      data: {
        session
      }
    }) => {
      setUser(session?.user || null);
    });
    const {
      data: {
        subscription
      }
    } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user || null);
    });
    return () => subscription.unsubscribe();
  }, []);
  const handleSendMessage = async (content: string, agents: Agent[]) => {
    // Show signup widget for anonymous users but allow search to continue
    if (!user) {
      setShowAuthDialog(true);
    }
    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content,
      agents,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    // Scroll to top after a brief delay to allow render
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);

    // Send webhook with user ID (or anonymous) and query
    try {
      const userId = user?.id || 'anonymous';
      const webhookUrl = `https://niket512.app.n8n.cloud/webhook/234b1f8a-34a2-419e-89af-41390841992d?user_id=${encodeURIComponent(userId)}&query=${encodeURIComponent(content)}`;
      console.log("Sending webhook to:", webhookUrl);
      const response = await fetch(webhookUrl, {
        method: "GET",
        mode: "no-cors"
      });
      console.log("Webhook sent successfully");
    } catch (error) {
      console.error("Webhook error:", error);
    }

    // Add to query history
    const newQuery: QueryHistory = {
      id: userMessage.id,
      content,
      agents,
      timestamp: new Date()
    };
    setQueryHistory(prev => [newQuery, ...prev]);

    // Simulate agent processing
    setTimeout(() => {
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: `I've analyzed your request and routed it to ${agents.length} agent(s): ${agents.map(a => a.name).join(", ")}. In a production environment, these agents would now execute their specialized tasks to fulfill your request.`,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, assistantMessage]);
      setIsLoading(false);
    }, 1500);
  };
  const handleLoadQuery = (queryId: string) => {
    const query = queryHistory.find(q => q.id === queryId);
    if (!query) return;

    // Clear current messages and show the historical query
    const historicalMessage: Message = {
      id: query.id,
      role: "user",
      content: query.content,
      agents: query.agents,
      timestamp: query.timestamp
    };
    
    setMessages([historicalMessage]);
    
    toast({
      title: "Loaded from history",
      description: "Viewing previous query"
    });
  };

  const handleNewThread = () => {
    // Clear current messages to start fresh
    setMessages([]);
    
    toast({
      title: "New conversation started",
      description: "Ready for your next query"
    });
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const validated = authSchema.parse({ email, password, fullName });
      setAuthLoading(true);

      const redirectUrl = `${window.location.origin}/`;
      
      const { error } = await supabase.auth.signUp({
        email: validated.email,
        password: validated.password,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            full_name: validated.fullName,
          },
        },
      });

      if (error) throw error;

      toast({
        title: "Account created!",
        description: "Welcome to NEO.",
      });
      
      setShowAuthDialog(false);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        toast({
          title: "Validation Error",
          description: error.errors[0].message,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const validated = authSchema.omit({ fullName: true }).parse({ email, password });
      setAuthLoading(true);

      const { error } = await supabase.auth.signInWithPassword({
        email: validated.email,
        password: validated.password,
      });

      if (error) throw error;

      toast({
        title: "Welcome back!",
        description: "Successfully signed in.",
      });
      
      setShowAuthDialog(false);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        toast({
          title: "Validation Error",
          description: error.errors[0].message,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setAuthLoading(true);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/`,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      });

      if (error) throw error;
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
      setAuthLoading(false);
    }
  };
  return (
    <>
      {showAuthDialog && !user && (
        <div className="fixed top-20 right-4 z-50 w-80 animate-slide-up">
          <Card className="shadow-lg border-border/50 bg-card/95 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-lg">Sign in to save your searches</CardTitle>
                  <CardDescription className="text-sm mt-1">
                    Create an account to track your queries
                  </CardDescription>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0"
                  onClick={() => setShowAuthDialog(false)}
                >
                  ×
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={handleGoogleSignIn}
                disabled={authLoading}
              >
                <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    fill="#EA4335"
                  />
                </svg>
                {authLoading ? "Signing in..." : "Continue with Google"}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
      
      <div className="min-h-screen bg-background flex">
      {/* Left Sidebar */}
      <Sidebar isOpen={sidebarOpen} onToggle={() => setSidebarOpen(!sidebarOpen)} queryHistory={queryHistory} onLoadQuery={handleLoadQuery} onNewThread={handleNewThread} />

      <div className={cn("flex-1 flex flex-col min-w-0 transition-all duration-300", sidebarOpen ? "ml-64" : "ml-16")}>
        {/* Header */}
        <header className="sticky top-0 z-50 w-full border-b border-border/50 bg-card/80 backdrop-blur-sm">
        <div className="container flex h-14 items-center justify-between px-4">
          <Link to="/">
            <NeoAiLogo />
          </Link>
          
          <div className="flex items-center gap-4">
            <Navigation />
            <ThemeToggle />
          </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 flex flex-col">
          {/* Welcome Section with Centered Input */}
          {messages.length === 0 && (
            <div className="flex-1 flex items-center justify-center px-4">
              <div className="w-full max-w-4xl space-y-8 animate-slide-up">
                <div className="text-center">
                  <h2 className="text-3xl font-semibold mb-3 text-foreground">
                    NEO Super Agent
                  </h2>
                  <p className="text-base text-muted-foreground mb-8">The fastest way to the right answer.</p>
                </div>
                <ChatInput onSend={handleSendMessage} disabled={isLoading} />
              </div>
            </div>
          )}

          {/* Messages with Input at Bottom */}
          {messages.length > 0 && (
            <>
              <div className="flex-1 overflow-y-auto px-4 py-8">
                <div className="max-w-4xl mx-auto space-y-8">
                  <div ref={messagesEndRef} />
                  {messages.map(message => (
                    <ChatMessage key={message.id} message={message} />
                  ))}
                  
                  {isLoading && (
                    <div className="flex gap-4 animate-slide-up">
                      <div className="flex-shrink-0 h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <Sparkles className="h-5 w-5 text-primary animate-spin" />
                      </div>
                      <div className="flex items-center gap-2 bg-card border border-border rounded-2xl px-4 py-3">
                        <div className="flex gap-1">
                          <div className="h-2 w-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "0ms" }} />
                          <div className="h-2 w-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "150ms" }} />
                          <div className="h-2 w-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "300ms" }} />
                        </div>
                        <span className="text-sm text-muted-foreground ml-2">
                          Agents are working...
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Input Area at Bottom */}
              <div className="sticky bottom-0 bg-card/50 backdrop-blur-sm border-t border-border/50 px-4 py-4">
                <ChatInput onSend={handleSendMessage} disabled={isLoading} />
              </div>
            </>
          )}
        </main>
      </div>
    </div>
    </>
  );
};
export default Index;