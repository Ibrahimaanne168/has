import React from "react";
import { Loader2 } from "lucide-react";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "accent" | "outline" | "outline-dark" | "ghost" | "danger" | "secondary";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      className = "",
      variant = "primary",
      size = "md",
      isLoading = false,
      leftIcon,
      rightIcon,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      "inline-flex items-center justify-center font-semibold transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0B0F14] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 select-none rounded-[12px] cursor-pointer";

    const variantStyles = {
      primary:
        "bg-[#0e2643] hover:bg-[#16355c] text-white shadow-xs focus-visible:ring-[#6093cb] active:bg-[#09192e] dark:bg-[#16355c] dark:hover:bg-[#1e4678] dark:text-[#F5F7FA] dark:border dark:border-[#2b4c73]",
      accent:
        "bg-[#d84a14] hover:bg-[#e0511b] text-white shadow-xs focus-visible:ring-[#6093cb] active:bg-[#c2410c] dark:bg-[#d84a14] dark:hover:bg-[#e0511b]",
      secondary:
        "bg-[#eef2f7] hover:bg-[#e6ebf2] text-[#0d1b2f] border border-[#e6ebf2] dark:bg-[#151D27] dark:hover:bg-[#1C2633] dark:text-[#F5F7FA] dark:border-[#263241]",
      outline:
        "border border-[#e6ebf2] text-[#0d1b2f] bg-white hover:bg-[#f5f7fa] dark:border-[#263241] dark:text-[#F5F7FA] dark:bg-[#111821] dark:hover:bg-[#151D27] dark:hover:border-[#38495d]",
      "outline-dark":
        "border border-white/30 bg-transparent text-white hover:bg-white/10 active:bg-white/15 focus-visible:ring-[#8fc2ff]",
      ghost:
        "text-[#5a6a80] hover:bg-[#eef2f7] hover:text-[#0d1b2f] dark:text-[#AAB4C0] dark:hover:bg-[#151D27] dark:hover:text-[#F5F7FA]",
      danger:
        "bg-red-600 hover:bg-red-700 text-white shadow-xs focus-visible:ring-red-400 dark:bg-rose-600/90 dark:hover:bg-rose-600",
    };

    const sizeStyles = {
      sm: "text-xs px-3.5 py-2 gap-1.5 min-h-[40px]",
      md: "text-sm px-4 py-2.5 gap-2 min-h-[44px]",
      lg: "text-sm sm:text-base px-6 py-3 gap-2.5 min-h-[48px]",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          leftIcon && <span className="shrink-0">{leftIcon}</span>
        )}
        <span>{children}</span>
        {!isLoading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </button>
    );
  }
);

Button.displayName = "Button";
