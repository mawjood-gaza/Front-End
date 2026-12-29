import type { HTMLAttributes } from "react";

export type SkeletonProps = HTMLAttributes<HTMLDivElement> & {
  variant?: "rect" | "text" | "circle";
};

export function Skeleton({
  variant = "rect",
  className = "",
  ...rest
}: SkeletonProps) {
  const variantClasses =
    variant === "circle"
      ? "rounded-full"
      : variant === "text"
        ? "h-4 rounded-sm"
        : "rounded-md";

  return (
    <div
      aria-hidden="true"
      className={`animate-pulse bg-surface-skeleton motion-reduce:animate-none ${variantClasses} ${className}`}
      {...rest}
    />
  );
}
