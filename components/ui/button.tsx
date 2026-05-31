import { forwardRef } from "react";

type Variant = "primary" | "secondary" | "tertiary" | "danger";

const base =
  "inline-flex items-center justify-center font-semibold text-sm rounded-md px-6 h-10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed";

const variants: Record<Variant, string> = {
  primary: "bg-primary text-on-primary hover:bg-primary-active",
  secondary: "bg-surface-card-dark text-on-dark hover:bg-surface-elevated-dark",
  tertiary: "bg-transparent text-body hover:text-on-dark px-2",
  danger: "bg-trading-down text-on-dark hover:opacity-90",
};

export const Button = forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }
>(function Button({ variant = "primary", className = "", ...props }, ref) {
  return <button ref={ref} className={`${base} ${variants[variant]} ${className}`} {...props} />;
});
