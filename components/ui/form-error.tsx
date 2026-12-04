"use client";

import React from "react";
import { AlertCircle } from "lucide-react";

interface FormFieldErrorProps {
  error?: string | null;
  id?: string;
  className?: string;
}

export function FormFieldError({ error, id, className = "" }: FormFieldErrorProps) {
  if (!error) return null;

  return (
    <p
      id={id}
      role="alert"
      className={`flex items-center gap-1.5 mt-1 text-xs font-medium text-rose-500 dark:text-rose-400 animate-in fade-in duration-150 ${className}`}
    >
      <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{error}</span>
    </p>
  );
}

/**
 * Returns conditional Tailwind classes for inputs with validation error states
 */
export function getFieldStatusClass(hasError?: boolean): string {
  if (hasError) {
    return "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20 text-rose-900 dark:text-rose-100 placeholder-rose-300 dark:placeholder-rose-700/60";
  }
  return "";
}
