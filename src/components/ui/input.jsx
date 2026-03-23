import React from "react";
import { cn } from "../../lib/utils";

export function Input({ className, ...props }) {
  return (
    <input
      className={cn(
        "h-10 w-full rounded-md border px-3 text-sm",
        className
      )}
      {...props}
    />
  );
}