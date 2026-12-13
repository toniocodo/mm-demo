import { LoaderCircle, type LucideProps } from "lucide-react";

export function Loader({ size = 20, className, ...props }: LucideProps) {
  // Glass triggers animate their SVGs on close. Rotate a separate element.
  return (
    <span className="flex w-fit shrink-0 motion-safe:animate-spin">
      <LoaderCircle
        role="status"
        aria-label="Loading"
        size={size}
        className={className}
        {...props}
      />
    </span>
  );
}
