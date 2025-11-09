import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Navigation } from "@/components/Navigation";
import { Bot, Home, Download, TrendingUp, Search, Filter, Zap, Target, Award } from "lucide-react";
import { availableAgents, categories } from "@/data/agents";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
const Marketplace = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [waitlistCounts, setWaitlistCounts] = useState<Record<string, number>>({});
  const [userWaitlists, setUserWaitlists] = useState<Set<string>>(new Set());
  const [user, setUser] = useState<any>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    // Check auth status
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    fetchWaitlistCounts();
    if (user) {
      fetchUserWaitlists();
    }

    // Subscribe to realtime updates
    const channel = supabase
      .channel('waitlist-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'waitlist'
        },
        () => {
          fetchWaitlistCounts();
          if (user) {
            fetchUserWaitlists();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const fetchWaitlistCounts = async () => {
    const { data, error } = await supabase
      .from('waitlist')
      .select('agent_id');
    
    if (!error && data) {
      const counts: Record<string, number> = {};
      data.forEach(entry => {
        counts[entry.agent_id] = (counts[entry.agent_id] || 0) + 1;
      });
      setWaitlistCounts(counts);
    }
  };

  const fetchUserWaitlists = async () => {
    if (!user) return;
    
    const { data, error } = await supabase
      .from('waitlist')
      .select('agent_id')
      .eq('user_id', user.id);
    
    if (!error && data) {
      setUserWaitlists(new Set(data.map(entry => entry.agent_id)));
    }
  };

  const handleJoinWaitlist = async (agentId: string) => {
    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please sign in to join the waitlist",
        variant: "destructive",
      });
      navigate("/auth");
      return;
    }

    const isJoined = userWaitlists.has(agentId);

    if (isJoined) {
      // Remove from waitlist
      const { error } = await supabase
        .from('waitlist')
        .delete()
        .eq('agent_id', agentId)
        .eq('user_id', user.id);

      if (error) {
        toast({
          title: "Error",
          description: "Failed to leave waitlist",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Left waitlist",
          description: "You've been removed from the waitlist",
        });
      }
    } else {
      // Add to waitlist
      const { error } = await supabase
        .from('waitlist')
        .insert({ agent_id: agentId, user_id: user.id });

      if (error) {
        toast({
          title: "Error",
          description: "Failed to join waitlist",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Joined waitlist!",
          description: "We'll notify you when this agent is available",
        });
      }
    }
  };
  const filteredAgents = availableAgents.filter(agent => {
    const matchesSearch = agent.name.toLowerCase().includes(searchQuery.toLowerCase()) || agent.description.toLowerCase().includes(searchQuery.toLowerCase()) || agent.capabilities.some(cap => cap.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = selectedCategory === "All" || agent.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur-xl">
        <div className="container flex h-14 items-center justify-between px-4 sm:px-6 max-w-6xl mx-auto">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center group-hover:scale-105 transition-transform">
              <Bot className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="text-lg font-semibold">NEO</span>
          </Link>
          
          <div className="flex items-center gap-2">
            <Navigation />
            <Button asChild variant="ghost" size="icon">
              <Link to="/">
                <Home className="h-4 w-4" />
              </Link>
            </Button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="border-b bg-muted/30">
        <div className="container px-4 sm:px-6 py-16 sm:py-20 max-w-6xl mx-auto text-center">
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight mb-4">
            Agent Marketplace
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto">
            Discover specialized AI agents designed to enhance your workflow
          </p>
        </div>
      </section>

      {/* Main Content */}
      <main className="container px-4 sm:px-6 py-12 sm:py-16 max-w-6xl mx-auto">
        {/* Agent Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {filteredAgents.map((agent, index) => (
            <Card 
              key={agent.id} 
              className="group relative overflow-hidden hover:shadow-lg transition-all duration-200 bg-card border"
            >
              <CardContent className="p-6 space-y-4">
                {/* Header */}
                <div className="space-y-2">
                  <h3 className="font-semibold text-lg leading-tight">
                    {agent.name}
                  </h3>
                  
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <TrendingUp className="h-3 w-3" />
                    <span>{waitlistCounts[agent.id] || 0} on waitlist</span>
                  </div>
                </div>

                {/* Description */}
                <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">
                  {agent.description.split(/(\bClado AI\b|\bApollo AI\b|\bScira AI\b|\bConsensus AI\b|\bPerplexity\b|\bOctagon AI\b|\bLink UP AI\b|\bExa AI\b|\bGPT Researcher\b)/g).map((part, i) => 
                    ['Clado AI', 'Apollo AI', 'Scira AI', 'Consensus AI', 'Perplexity', 'Octagon AI', 'Link UP AI', 'Exa AI', 'GPT Researcher'].includes(part) ? (
                      <span key={i} className="font-medium text-foreground">{part}</span>
                    ) : part
                  )}
                </p>

                {/* CTA */}
                <Button 
                  className="w-full gap-2" 
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleJoinWaitlist(agent.id);
                  }}
                  variant={userWaitlists.has(agent.id) ? "outline" : "default"}
                >
                  <Download className="h-4 w-4" />
                  {userWaitlists.has(agent.id) ? "Leave Waitlist" : "Join Waitlist"}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Empty State */}
        {filteredAgents.length === 0 && (
          <div className="text-center py-16">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-3">
              <Search className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="text-base font-semibold mb-1">No agents found</h3>
            <p className="text-sm text-muted-foreground">Try adjusting your search criteria</p>
          </div>
        )}
      </main>
    </div>
  );
};
export default Marketplace;