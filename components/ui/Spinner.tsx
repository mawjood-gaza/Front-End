import { LoaderIcon } from "@/components/icons/MawjoodIcons";

export type SpinnerSize = "sm" | "md" | "lg";

const SIZE_CLASSES: Record<SpinnerSize, string> = {
  sm: "size-4",
  md: "size-5",
  lg: "size-6",
};

export function Spinner({
  size = "md",
  className = "",
  label = "جارٍ التحميل",
}: {
  size?: SpinnerSize;
  className?: string;
  label?: string;
}) {
  return (
    <span
      role="status"
      aria-label={label}
      className={`inline-flex shrink-0 items-center justify-center ${SIZE_CLASSES[size]} ${className}`}
    >
      <LoaderIcon className="size-full animate-spin motion-reduce:animate-none" />
    </span>
  );
}
