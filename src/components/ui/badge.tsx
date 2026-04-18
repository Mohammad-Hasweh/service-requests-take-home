
import { cn } from "~/lib/utils";

// Define the available color variants for the badge
type Variant =
  | "gray"    // Default / neutral (e.g., "submitted", "low", "other")
  | "blue"    // Active / in-progress state
  | "green"   // Success / resolved state
  | "red"     // Danger / rejected state or high priority
  | "yellow"  // Warning / medium priority
  | "purple"; // Special / internal visibility

const variantStyles: Record<Variant, string> = {
  gray: "bg-neutral-100 text-neutral-700",
  blue: "bg-blue-100 text-blue-700",
  green: "bg-green-100 text-green-700",
  red: "bg-red-100 text-red-700",
  yellow: "bg-yellow-100 text-yellow-800",
  purple: "bg-purple-100 text-purple-700",
};

interface BadgeProps {
  children: React.ReactNode;
  variant?: Variant;
  className?: string;
}


export function Badge({
  children,
  variant = "gray",
  className,
}: BadgeProps): React.ReactElement {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
        variantStyles[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}



export function statusVariant(status: string): Variant {
  const map: Record<string, Variant> = {
    submitted: "gray",
    in_progress: "blue",
    resolved: "green",
    rejected: "red",
    closed: "gray",
  };
  return map[status] ?? "gray";
}


export function priorityVariant(priority: string): Variant {
  const map: Record<string, Variant> = {
    low: "gray",
    medium: "yellow",
    high: "red",
  };
  return map[priority] ?? "gray";
}


export function visibilityVariant(visibility: string): Variant {
  const map: Record<string, Variant> = {
    public: "blue",
    internal: "purple",
  };
  return map[visibility] ?? "gray";
}
