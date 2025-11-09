import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FileText, TrendingUp, Building2, Code, DollarSign, Scale, Share2, CheckCircle2, Diamond, Quote } from "lucide-react";
import { NeoAiLogo } from "@/components/NeoAiLogo";
import { ParticleBackground } from "@/components/ParticleBackground";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState, useMemo, memo, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Carousel, CarouselContent, CarouselItem } from "@/components/ui/carousel";
import heroBackground from "@/assets/hero-background.jpg";

// Animated metric card
const MetricCard = memo(({ target, suffix = "", prefix = "", label }: { target: number; suffix?: string; prefix?: string; label: string }) => {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.1 }
    );

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => {
      if (ref.current) {
        observer.unobserve(ref.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isVisible) return;

    const duration = 2000;
    const steps = 60;
    const increment = target / steps;
    let currentStep = 0;

    const timer = setInterval(() => {
      currentStep++;
      if (currentStep <= steps) {
        setCount(Math.min(Math.round(increment * currentStep), target));
      } else {
        clearInterval(timer);
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [isVisible, target]);

  return (
    <div ref={ref} className="text-center p-8 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10">
      <div className="text-4xl lg:text-5xl font-serif font-bold mb-2 text-foreground">
        {prefix}{count}{suffix}
      </div>
      <div className="text-sm text-muted-foreground">{label}</div>
    </div>
  );
});

// Memoized capability card
const CapabilityCard = memo(({
  capability
}: {
  capability: any;
}) => <Card className="border-white/10 bg-white/5 hover:bg-white/10 transition-all backdrop-blur-md">
    <CardContent className="pt-8 pb-8">
      <div className="h-12 w-12 rounded-xl bg-white/10 backdrop-blur-sm flex items-center justify-center mb-6 border border-white/20">
        <capability.icon className="h-6 w-6 text-primary" />
      </div>
      <h3 className="text-xl font-semibold mb-3">{capability.title}</h3>
      <p className="text-sm text-muted-foreground leading-relaxed">
        {capability.description}
      </p>
    </CardContent>
  </Card>);

// Memoized use case card
const UseCaseCard = memo(({
  useCase
}: {
  useCase: any;
}) => <Card className="border-white/10 bg-white/5 backdrop-blur-md">
    <CardContent className="pt-8 pb-8">
      <Badge className="mb-6 bg-white/10 text-primary hover:bg-white/20 border-0 text-xs uppercase tracking-wider backdrop-blur-sm">
        {useCase.badge}
      </Badge>
      <h3 className="text-2xl font-medium mb-6 leading-relaxed">
        {useCase.title}
      </h3>
      <p className="text-base text-muted-foreground mb-8 leading-relaxed">
        {useCase.description}
      </p>
      <div className="space-y-3 pt-6 border-t border-white/10">
        {useCase.citations.map((citation: string, citIndex: number) => <p key={citIndex} className="text-xs text-muted-foreground/80">
            {citIndex + 1}. {citation}
          </p>)}
      </div>
    </CardContent>
  </Card>);
const Landing = () => {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const testimonials = useMemo(() => [
    {
      quote: "Sagent AI has transformed how we handle complex research queries. The accuracy and speed are unmatched.",
      author: "Dr. Sarah Chen",
      role: "Research Director, Tech Institute",
      rating: 5
    },
    {
      quote: "The ability to route to the best AI for each task has saved us countless hours. It's like having an expert team on demand.",
      author: "Michael Rodriguez",
      role: "CTO, Innovation Labs",
      rating: 5
    },
    {
      quote: "From code generation to financial analysis, Sagent consistently delivers high-quality results. A game-changer for our workflow.",
      author: "Emily Thompson",
      role: "VP of Engineering, DataCore",
      rating: 5
    }
  ], []);
  const aiAgents = useMemo(() => [{
    name: "ChatGPT",
    icon: CheckCircle2
  }, {
    name: "ScienceOS AI",
    icon: CheckCircle2
  }, {
    name: "Perplexity AI",
    icon: Diamond
  }, {
    name: "Scira AI",
    icon: CheckCircle2
  }, {
    name: "Claude",
    icon: CheckCircle2
  }, {
    name: "LinkUp AI",
    icon: CheckCircle2
  }, {
    name: "Exa AI",
    icon: CheckCircle2
  }], []);
  const capabilities = useMemo(() => [{
    title: "Ethical Analysis",
    description: "Deeply analyze ethical dilemmas with nuanced perspectives backed by philosophical frameworks and current research.",
    icon: FileText
  }, {
    title: "Economic Forecasting",
    description: "Model the long-term effect of disruptive technologies on global markets and future scenarios.",
    icon: TrendingUp
  }, {
    title: "Strategic Urban Planning",
    description: "Develop comprehensive frameworks for sustainable urban development tailored to specific cities and regions.",
    icon: Building2
  }, {
    title: "Code Generation",
    description: "Generate, debug, and optimize code in any modern language, testing strategy, and architectural patterns.",
    icon: Code
  }, {
    title: "Financial Analysis",
    description: "Analyze portfolio optimization, risk assessment, and data-driven financial reporting with accuracy.",
    icon: DollarSign
  }, {
    title: "Legal Summarization",
    description: "Condense lengthy legal documents into essential summaries, highlighting key clauses and obligations.",
    icon: Scale
  }], []);
  const useCases = useMemo(() => [{
    badge: "Ethical AI",
    title: "Analyze the ethical implications of using large language models in judicial decision-making, considering biases and accountability frameworks.",
    description: "The model evaluates potential concerns where LLMs can aid in judicial systems—analyzing case precedents, identifying complex ethical standards. The primary concern is the integration of bias and opacity into systems where due process requires transparency. From a utilitarian perspective, maximizing justice outcomes may appear beneficial, yet potential discriminatory effects necessitate Kantian ethical scrutiny...",
    citations: ["O'Neill, C., \"Weapons of Math Destruction\", Crown, 2016.", "Goodwin, S. & Freiman, J., \"European Union regulations on algorithmic decision-making and a 'right to explanation'\", AI Magazine, vol. 38, no. 3, 2017.", "Kusurić, A., et al., \"Machine-Bias Journalism\", 2019."]
  }, {
    badge: "Economics AI",
    title: "Evaluate the long-term economic impact of widespread quantum computing adoption on global financial markets and cybersecurity infrastructure.",
    description: "Widespread adoption of quantum computing is poised to be a paradigm-shifting event for the global economy. In financial markets, quantum algorithms could revolutionize high-frequency trading, portfolio optimization and complex derivative pricing. However, the macroeconomic risks concern cryptography. Nearly all secure digital transactions rely on crypto methods that quantum computers could break, causing vulnerabilities in electronic financial architectures, national security, and trust in digital systems...",
    citations: ["Chen, E. & B. Zhong, \"Quantum Computing in Finance\", 2018.", "Proia Quantum Computing Investment Analysis, \"The Economic Impact of Quantum Computing\", WSC2020."]
  }, {
    badge: "Urban Planning AI",
    title: "Develop a strategic framework for a sustainable urban development project in a rapidly growing megacity, integrating smart infrastructure and circular economy principles.",
    description: "A strategic framework for sustainable urban development in a rapidly growing megacity must be multi-layered approach: smart infrastructure enabling data-driven traffic optimization and resource allocation, circular economy that minimizes waste through material recycling networks, green infrastructure enabling carbon sequestration, and AI-based planning that reduces air pollution and provides climate-resilient zoning. The framework must also consider citizen engagement and accessibility...",
    citations: ["Ellen MacArthur Foundation, \"The Circular Economy in Cities\"", "Bibri, S.E., \"The New Sustainable Cities of the 21st Century: A Design and Development Perspective\", UNESCO, 2021.", "\"Urban Planning and Design for Sustainable Development\", UN-Habitat."]
  }], []);
  const handleJoinWaitlist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes("@")) {
      toast({
        title: "Invalid email",
        description: "Please enter a valid email address",
        variant: "destructive"
      });
      return;
    }
    setIsSubmitting(true);
    try {
      const {
        error
      } = await supabase.from("waitlist_emails").insert([{
        email: email.toLowerCase().trim()
      }]);
      if (error) {
        if (error.code === "23505") {
          toast({
            title: "Already registered",
            description: "This email is already on the waitlist!"
          });
        } else {
          throw error;
        }
      } else {
        toast({
          title: "Success!",
          description: "You've been added to the waitlist."
        });
        setEmail("");
        setIsDialogOpen(false);
      }
    } catch (error) {
      console.error("Error joining waitlist:", error);
      toast({
        title: "Error",
        description: "Failed to join waitlist. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  return <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="absolute top-0 left-0 right-0 z-50 bg-transparent">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <NeoAiLogo size="md" />
            <div className="flex items-center gap-6">
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-white/10 text-white hover:bg-white/20 rounded-full px-6 backdrop-blur-md border border-white/20">
                    Join Waitlist
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-background/80 backdrop-blur-xl border-white/20">
                  <DialogHeader>
                    <DialogTitle className="text-foreground">Join the Waitlist</DialogTitle>
                    <DialogDescription className="text-muted-foreground">
                      Enter your email to get early access to Sagent AI
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleJoinWaitlist} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input 
                        id="email" 
                        type="email" 
                        placeholder="you@example.com" 
                        value={email} 
                        onChange={e => setEmail(e.target.value)} 
                        required 
                        className="bg-background/50 backdrop-blur-sm border-white/20"
                      />
                    </div>
                    <Button type="submit" className="w-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20" disabled={isSubmitting}>
                      {isSubmitting ? "Joining..." : "Join Waitlist"}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section with Background */}
      <section className="relative min-h-[90vh] flex items-center justify-center px-4 sm:px-6 lg:px-8 overflow-hidden">
        {/* Background Image with Overlay */}
        <div className="absolute inset-0 z-0">
          <img src={heroBackground} alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/30 to-background"></div>
          <ParticleBackground />
        </div>
        
        {/* Hero Content */}
        <div className="relative z-10 max-w-5xl mx-auto text-center">
          {/* Badge */}
          
          
          <h1 className="text-5xl sm:text-6xl lg:text-7xl xl:text-8xl font-serif font-medium tracking-tight mb-8 leading-[1.1] text-white">
            Let the Right AI Handle<br />Your Task.
          </h1>
          <p className="text-xl sm:text-2xl text-white/80 mb-12 max-w-3xl mx-auto leading-relaxed">
            Sagent AI analyzes your request and connects you to the best-performing AI agent for any task, ensuring optimal speed and precision.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button size="lg" className="h-14 px-10 text-base bg-white/10 text-white hover:bg-white/20 rounded-full backdrop-blur-md border border-white/20">
                  Join Waitlist
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-background/80 backdrop-blur-xl border-white/20">
                <DialogHeader>
                  <DialogTitle className="text-foreground">Join the Waitlist</DialogTitle>
                  <DialogDescription className="text-muted-foreground">
                    Enter your email to get early access to Sagent AI
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleJoinWaitlist} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email-hero">Email</Label>
                    <Input 
                      id="email-hero" 
                      type="email" 
                      placeholder="you@example.com" 
                      value={email} 
                      onChange={e => setEmail(e.target.value)} 
                      required 
                      className="bg-background/50 backdrop-blur-sm border-white/20"
                    />
                  </div>
                  <Button type="submit" className="w-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20" disabled={isSubmitting}>
                    {isSubmitting ? "Joining..." : "Join Waitlist"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </section>

      {/* Trusted By Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-background border-t border-border/40">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-sm text-muted-foreground uppercase tracking-wider mb-8">
              Integrated with 30+ AI Agents
            </p>
          </div>
          
          <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-8 opacity-60">
            {aiAgents.map((agent, index) => <div key={index} className="flex items-center gap-3 grayscale hover:grayscale-0 transition-all">
                <agent.icon className="h-5 w-5 text-foreground" />
                <span className="text-base font-medium text-foreground">{agent.name}</span>
              </div>)}
          </div>
        </div>
      </section>

      {/* Metrics Section */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 bg-background">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            <MetricCard target={30} suffix="+" label="Context Handling" />
            <MetricCard target={60} prefix="↓ " suffix="%" label="TAT" />
            <MetricCard target={80} suffix="%" label="Increased Precision" />
            <MetricCard target={40} suffix="%" label="Platform Retention" />
          </div>
        </div>
      </section>
      <section className="py-24 px-4 sm:px-6 lg:px-8 bg-background">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-20">
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-serif font-medium mb-6 leading-tight">
              One Super Agent.<br />Infinite capabilities.
            </h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              Our diverse team consists of a growing network of specialized AI agents to deliver the perfect answer to your query.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {capabilities.map((capability, index) => <CapabilityCard key={index} capability={capability} />)}
          </div>
        </div>
      </section>

      {/* Use Cases Section */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 border-t border-border/40">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-20">
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-serif font-medium mb-4 leading-tight">
              Ask once. Get everything.
            </h2>
          </div>
          <div className="space-y-8">
            {useCases.map((useCase, index) => <UseCaseCard key={index} useCase={useCase} />)}
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 border-t border-border/40">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-serif font-medium mb-6 leading-tight">
              Trusted by Industry Leaders
            </h2>
            <p className="text-xl text-muted-foreground">
              See what our customers have to say
            </p>
          </div>
          
          <Carousel
            opts={{
              align: "start",
              loop: true,
            }}
            className="w-full"
          >
            <CarouselContent className="-ml-4">
              {testimonials.map((testimonial, index) => (
                <CarouselItem key={index} className="pl-4 md:basis-1/2 lg:basis-1/3">
                  <Card className="border-white/10 bg-white/5 backdrop-blur-md h-full">
                    <CardContent className="pt-8 pb-8 flex flex-col h-full">
                      <Quote className="h-8 w-8 text-primary/50 mb-4" />
                      <p className="text-base text-foreground/90 mb-6 flex-grow leading-relaxed">
                        "{testimonial.quote}"
                      </p>
                      <div className="flex items-center gap-1 mb-4">
                        {[...Array(testimonial.rating)].map((_, i) => (
                          <span key={i} className="text-primary text-lg">★</span>
                        ))}
                      </div>
                      <div>
                        <p className="font-semibold text-foreground">{testimonial.author}</p>
                        <p className="text-sm text-muted-foreground">{testimonial.role}</p>
                      </div>
                    </CardContent>
                  </Card>
                </CarouselItem>
              ))}
            </CarouselContent>
          </Carousel>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 border-t border-border/40">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl sm:text-5xl lg:text-6xl font-serif font-medium mb-6 leading-tight">
            Ready to experience<br />intelligent AI routing?
          </h2>
          <p className="text-xl text-muted-foreground mb-12 leading-relaxed">
            Join thousands of professionals using Sagent AI for smarter, faster answers
          </p>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button size="lg" className="h-14 px-10 text-base bg-white/10 text-white hover:bg-white/20 rounded-full backdrop-blur-md border border-white/20">
                Join Waitlist
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-background/80 backdrop-blur-xl border-white/20">
              <DialogHeader>
                <DialogTitle className="text-foreground">Join the Waitlist</DialogTitle>
                <DialogDescription className="text-muted-foreground">
                  Enter your email to get early access to Sagent AI
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleJoinWaitlist} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email-cta">Email</Label>
                  <Input 
                    id="email-cta" 
                    type="email" 
                    placeholder="you@example.com" 
                    value={email} 
                    onChange={e => setEmail(e.target.value)} 
                    required 
                    className="bg-background/50 backdrop-blur-sm border-white/20"
                  />
                </div>
                <Button type="submit" className="w-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20" disabled={isSubmitting}>
                  {isSubmitting ? "Joining..." : "Join Waitlist"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/40 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4 text-sm text-muted-foreground">
          <p>© 2025 Sagent AI, Inc.</p>
          <div className="flex items-center gap-6">
            <Link to="/auth" className="hover:text-foreground transition-colors">Contact</Link>
            <Link to="/auth" className="hover:text-foreground transition-colors">Privacy Policy</Link>
          </div>
        </div>
      </footer>
    </div>;
};
export default Landing;