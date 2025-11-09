import { Link } from "react-router-dom";
import { Bot, Home, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="text-center max-w-md">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-xl bg-primary/10 backdrop-blur-xl border border-primary/20 mb-6 relative">
          <div className="absolute inset-0 bg-primary/20 rounded-xl blur-2xl animate-pulse" />
          <AlertCircle className="h-10 w-10 text-primary relative z-10" />
        </div>
        
        <h1 className="text-6xl font-bold mb-4 text-primary">404</h1>
        <h2 className="text-2xl font-semibold mb-2">Page Not Found</h2>
        <p className="text-muted-foreground mb-8">
          The page you're looking for doesn't exist or has been moved.
        </p>
        
        <div className="flex gap-4 justify-center">
          <Button asChild size="lg" className="gap-2">
            <Link to="/">
              <Home className="h-4 w-4" />
              Return Home
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="gap-2">
            <Link to="/marketplace">
              <Bot className="h-4 w-4" />
              Browse Marketplace
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
