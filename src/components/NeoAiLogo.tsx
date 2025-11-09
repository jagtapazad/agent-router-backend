import { cn } from "@/lib/utils";
import spiralLogo from "@/assets/spiral-logo.png";

interface NeoAiLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
}

export const NeoAiLogo = ({
  className,
  size = "md"
}: NeoAiLogoProps) => {
  const sizeClasses = {
    sm: "h-8",
    md: "h-12",
    lg: "h-16"
  };

  const textSizeClasses = {
    sm: "text-lg",
    md: "text-2xl",
    lg: "text-3xl"
  };

  return <div className={cn("flex items-center gap-3", className)}>
      <img 
        src={spiralLogo} 
        alt="Sagent AI Logo" 
        className={cn(sizeClasses[size], "w-auto object-contain bg-transparent")}
      />
      <span className={cn(textSizeClasses[size], "font-serif font-medium text-white")}>agent AI</span>
    </div>;
};