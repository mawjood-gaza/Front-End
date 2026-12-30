import type { ReactNode } from "react";
import {
  AlertIcon,
  CheckCircleIcon,
  CheckIcon,
  ClockSmallIcon,
  InfoIcon,
  XIcon,
} from "@/components/icons/MawjoodIcons";

export type StatusBadgeVariant =
  | "available"
  | "outdated"
  | "unconfirmed"
  | "unavailable"
  | "new"
  | "interested"
  | "pending"
  | "approved"
  | "rejected"
  | "hidden";

type VariantConfig = {
  label: string;
  classes: string;
  icon: ReactNode;
};

const STATUS_BADGE_MAP: Record<StatusBadgeVariant, VariantConfig> = {
  available: {
    label: "متوفر",
    classes: "bg-status-available-surface text-status-available",
    icon: <CheckCircleIcon />,
  },
  outdated: {
    label: "تأكيد قديم",
    classes: "bg-status-outdated-surface text-status-outdated",
    icon: <ClockSmallIcon />,
  },
  unconfirmed: {
    label: "غير مؤكد",
    classes: "bg-status-unconfirmed-surface text-status-unconfirmed",
    icon: <InfoIcon />,
  },
  unavailable: {
    label: "غير متوفر",
    classes: "bg-status-unavailable-surface text-status-unavailable",
    icon: <XIcon />,
  },
  new: {
    label: "جديدة",
    classes: "bg-status-info-surface text-status-info",
    icon: <InfoIcon />,
  },
  interested: {
    label: "أبديت اهتمامك",
    classes: "bg-status-unconfirmed-surface text-status-unconfirmed",
    icon: <CheckIcon />,
  },
  pending: {
    label: "بانتظار التحقق",
    classes: "bg-status-outdated-surface text-status-outdated",
    icon: <ClockSmallIcon />,
  },
  approved: {
    label: "تم اعتماد التوفر",
    classes: "bg-status-available-surface text-status-available",
    icon: <CheckCircleIcon />,
  },
  rejected: {
    label: "لم يُعتمد",
    classes: "bg-status-unavailable-surface text-status-unavailable",
    icon: <AlertIcon />,
  },
  hidden: {
    label: "مخفي",
    classes: "bg-status-unavailable-surface text-status-unavailable",
    icon: <InfoIcon />,
  },
};

export function StatusBadge({
  variant,
  label,
  className = "",
}: {
  variant: StatusBadgeVariant;
  label?: string;
  className?: string;
}) {
  const config = STATUS_BADGE_MAP[variant];

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-sm px-2 py-[3px] text-label-sm whitespace-nowrap ${config.classes} ${className}`}
    >
      <span className="inline-flex shrink-0">{config.icon}</span>
      <span>{label ?? config.label}</span>
    </span>
  );
}
