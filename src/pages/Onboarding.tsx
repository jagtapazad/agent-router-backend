import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Bot } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Onboarding() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    useCase: "",
    workNeed: "",
    industry: "",
    teamSize: "",
  });

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        navigate("/auth");
      } else {
        setUserId(session.user.id);
        checkOnboarding(session.user.id);
      }
    });
  }, [navigate]);

  const checkOnboarding = async (uid: string) => {
    const { data } = await supabase
      .from("user_onboarding")
      .select("*")
      .eq("user_id", uid)
      .single();

    if (data) {
      navigate("/");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!userId) return;

    try {
      setLoading(true);

      const { error } = await supabase.from("user_onboarding").insert({
        user_id: userId,
        use_case: formData.useCase,
        work_need: formData.workNeed,
        industry: formData.industry,
        team_size: formData.teamSize,
      });

      if (error) throw error;

      toast({
        title: "Welcome to NEO!",
        description: "Your preferences have been saved.",
      });

      navigate("/");
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-2xl">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-xl bg-primary/10 backdrop-blur-xl border border-primary/20 mb-4 relative">
            <div className="absolute inset-0 bg-primary/20 rounded-xl blur-2xl animate-pulse" />
            <Bot className="h-8 w-8 text-primary relative z-10" />
          </div>
          <h1 className="text-3xl font-bold">Welcome to NEO</h1>
          <p className="text-muted-foreground mt-2">Let's personalize your experience</p>
        </div>

        <form onSubmit={handleSubmit}>
          <Card>
            <CardHeader>
              <CardTitle>Tell us about yourself</CardTitle>
              <CardDescription>This helps us customize NEO for your needs</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-3">
                <Label>What's your primary use case?</Label>
                <RadioGroup value={formData.useCase} onValueChange={(v) => setFormData({ ...formData, useCase: v })}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="automation" id="automation" />
                    <Label htmlFor="automation" className="font-normal cursor-pointer">Task Automation</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="research" id="research" />
                    <Label htmlFor="research" className="font-normal cursor-pointer">Research & Analysis</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="content" id="content" />
                    <Label htmlFor="content" className="font-normal cursor-pointer">Content Creation</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="development" id="development" />
                    <Label htmlFor="development" className="font-normal cursor-pointer">Development & Coding</Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-3">
                <Label>What do you need help with most?</Label>
                <RadioGroup value={formData.workNeed} onValueChange={(v) => setFormData({ ...formData, workNeed: v })}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="productivity" id="productivity" />
                    <Label htmlFor="productivity" className="font-normal cursor-pointer">Increasing Productivity</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="quality" id="quality" />
                    <Label htmlFor="quality" className="font-normal cursor-pointer">Improving Quality</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="learning" id="learning" />
                    <Label htmlFor="learning" className="font-normal cursor-pointer">Learning New Skills</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="innovation" id="innovation" />
                    <Label htmlFor="innovation" className="font-normal cursor-pointer">Innovation & Ideation</Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-3">
                <Label>What industry are you in?</Label>
                <RadioGroup value={formData.industry} onValueChange={(v) => setFormData({ ...formData, industry: v })}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="tech" id="tech" />
                    <Label htmlFor="tech" className="font-normal cursor-pointer">Technology</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="finance" id="finance" />
                    <Label htmlFor="finance" className="font-normal cursor-pointer">Finance</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="healthcare" id="healthcare" />
                    <Label htmlFor="healthcare" className="font-normal cursor-pointer">Healthcare</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="education" id="education" />
                    <Label htmlFor="education" className="font-normal cursor-pointer">Education</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="other" id="other" />
                    <Label htmlFor="other" className="font-normal cursor-pointer">Other</Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-3">
                <Label>Team size?</Label>
                <RadioGroup value={formData.teamSize} onValueChange={(v) => setFormData({ ...formData, teamSize: v })}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="solo" id="solo" />
                    <Label htmlFor="solo" className="font-normal cursor-pointer">Just me</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="small" id="small" />
                    <Label htmlFor="small" className="font-normal cursor-pointer">2-10 people</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="medium" id="medium" />
                    <Label htmlFor="medium" className="font-normal cursor-pointer">11-50 people</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="large" id="large" />
                    <Label htmlFor="large" className="font-normal cursor-pointer">51+ people</Label>
                  </div>
                </RadioGroup>
              </div>

              <Button 
                type="submit" 
                className="w-full" 
                disabled={loading || !formData.useCase || !formData.workNeed || !formData.industry || !formData.teamSize}
              >
                {loading ? "Saving..." : "Get Started"}
              </Button>
            </CardContent>
          </Card>
        </form>
      </div>
    </div>
  );
}