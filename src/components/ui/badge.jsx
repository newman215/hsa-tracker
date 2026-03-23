import React from "react";
import { cn } from "../../lib/utils";

export function Badge({ className, ...props }) {
  return (
    <span className={cn("px-2 py-1 text-xs rounded-full", className)} {...props} />
  );
}