"use client";

import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";
import { cn, inputClass, inputErrorClass } from "@/lib/ui";

export function Field({
  label,
  htmlFor,
  required,
  error,
  hint,
  labelClassName,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  error?: string;
  hint?: string;
  labelClassName?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className} data-invalid={error ? "true" : undefined}>
      <label
        htmlFor={htmlFor}
        className={cn(
          "mb-1.5 block text-sm font-semibold text-slate-800",
          labelClassName,
        )}
      >
        {label}
        {required && (
          <span className="ml-0.5 text-rose-700" aria-hidden="true">
            *
          </span>
        )}
      </label>
      <div>
        {children}
        {error ? (
          <p
            id={`${htmlFor}-error`}
            role="alert"
            className="mt-1 text-sm text-rose-700"
          >
            {error}
          </p>
        ) : hint ? (
          <p id={`${htmlFor}-hint`} className="mt-1 text-sm text-slate-600">
            {hint}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export function TextInput({
  id,
  error,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { id: string; error?: string }) {
  return (
    <input
      id={id}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${id}-error` : undefined}
      className={cn(inputClass, Boolean(error) && inputErrorClass, className)}
      {...props}
    />
  );
}

export function SelectInput({
  id,
  error,
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { id: string; error?: string }) {
  return (
    <select
      id={id}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${id}-error` : undefined}
      className={cn(inputClass, Boolean(error) && inputErrorClass, "pr-8", className)}
      {...props}
    >
      {children}
    </select>
  );
}

export function RadioGroup<T extends string>({
  name,
  legend,
  value,
  options,
  onChange,
  error,
  required,
  hideLegend,
}: {
  name: string;
  legend: string;
  value: T | "";
  options: ReadonlyArray<{ value: T; label: string }>;
  onChange: (value: T) => void;
  error?: string;
  required?: boolean;
  hideLegend?: boolean;
}) {
  return (
    <fieldset data-invalid={error ? "true" : undefined}>
      <legend
        className={cn(
          hideLegend
            ? "sr-only"
            : "mb-2.5 text-base font-semibold leading-relaxed text-slate-900",
        )}
      >
        {legend}
        {required && (
          <span className="ml-0.5 text-rose-700" aria-hidden="true">
            *
          </span>
        )}
      </legend>
      <div className={cn("grid gap-2", hideLegend ? "grid-cols-2" : "sm:grid-cols-2")}>
        {options.map((option) => {
          const checked = value === option.value;
          return (
            <label
              key={option.value}
              className={cn(
                "flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm transition",
                checked
                  ? "border-brand-600 bg-brand-50 text-brand-900"
                  : "border-slate-400 bg-white text-slate-700 hover:border-slate-600",
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onChange(option.value)}
                className="h-4 w-4 shrink-0 accent-brand-600"
              />
              <span>{option.label}</span>
            </label>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="mt-1 text-sm text-rose-700">
          {error}
        </p>
      )}
    </fieldset>
  );
}

export function CheckboxGroup<T extends string>({
  name,
  legend,
  options,
  values,
  onToggle,
  error,
}: {
  name: string;
  legend: string;
  options: ReadonlyArray<{ value: T; label: string }>;
  values: readonly T[];
  onToggle: (value: T) => void;
  error?: string;
}) {
  return (
    <fieldset data-invalid={error ? "true" : undefined}>
      <legend className="mb-2 text-sm font-semibold text-slate-800">{legend}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((option) => {
          const checked = values.includes(option.value);
          return (
            <label
              key={option.value}
              className={cn(
                "flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm transition",
                checked
                  ? "border-brand-600 bg-brand-50 text-brand-900"
                  : "border-slate-400 bg-white text-slate-700 hover:border-slate-600",
              )}
            >
              <input
                type="checkbox"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onToggle(option.value)}
                className="h-4 w-4 shrink-0 accent-brand-600"
              />
              <span>{option.label}</span>
            </label>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="mt-1 text-sm text-rose-700">
          {error}
        </p>
      )}
    </fieldset>
  );
}
