import React from "react";

const STYLES: Record<string, string> = {
  confirmed: "bg-primary-100 text-primary-800",
  approved: "bg-primary-100 text-primary-800",
  completed: "bg-emerald-100 text-emerald-800",
  paid: "bg-emerald-100 text-emerald-800",
  active: "bg-emerald-100 text-emerald-800",
  attended: "bg-teal-100 text-teal-800",
  replied: "bg-blue-100 text-blue-800",
  in_review: "bg-blue-100 text-blue-800",
  in_progress: "bg-indigo-100 text-indigo-800",
  submitted: "bg-amber-100 text-amber-800",
  pending: "bg-amber-100 text-amber-800",
  unpaid: "bg-orange-100 text-orange-800",
  new: "bg-sky-100 text-sky-800",
  urgent: "bg-red-100 text-red-800",
  high: "bg-orange-100 text-orange-800",
  cancelled: "bg-gray-200 text-gray-700",
  closed: "bg-gray-200 text-gray-700",
  rejected: "bg-red-100 text-red-800",
  refunded: "bg-purple-100 text-purple-800",
  failed: "bg-red-100 text-red-800",
  not_required: "bg-gray-100 text-gray-600",
  unsubscribed: "bg-gray-200 text-gray-600",
  emergency: "bg-red-100 text-red-800",
  announcement: "bg-blue-100 text-blue-800",
  update: "bg-amber-100 text-amber-800",
  general: "bg-gray-100 text-gray-800",
};

export const StatusBadge: React.FC<{ value: string; className?: string }> = ({
  value,
  className = "",
}) => {
  const key = value.toLowerCase();
  const style = STYLES[key] || "bg-gray-100 text-gray-700";
  const label = value.replace(/_/g, " ");
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize whitespace-nowrap ${style} ${className}`}
    >
      {label}
    </span>
  );
};
