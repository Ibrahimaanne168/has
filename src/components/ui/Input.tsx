import React from "react";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, leftIcon, rightIcon, className = "", id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-[13px] font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
            {label}
            {props.required && <span className="text-[#c2410c] ml-1" aria-hidden="true">*</span>}
          </label>
        )}
        <div className="relative">
          {leftIcon && (
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#5a6a80] dark:text-[#687585]">
              {leftIcon}
            </div>
          )}
          <input
            id={inputId}
            ref={ref}
            className={`block w-full min-h-[48px] lg:min-h-[50px] rounded-[12px] border text-sm transition-colors py-3 ${
              leftIcon ? "pl-10" : "pl-4"
            } ${rightIcon ? "pr-11" : "pr-4"} ${
              error
                ? "border-red-400 bg-red-50/40 text-red-900 placeholder-red-400 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-400/30 dark:border-rose-500 dark:bg-[#151D27] dark:text-rose-200 dark:placeholder-rose-400/50"
                : "border-[#e6ebf2] bg-[#eef2f7] text-[#0d1b2f] placeholder-[#5a6a80]/65 focus:bg-white focus:border-[#0e2643] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/35 dark:border-[#263241] dark:bg-[#151D27] dark:text-[#F5F7FA] dark:placeholder-[#687585] dark:focus:bg-[#1a2431] dark:focus:border-[#6093cb]"
            } disabled:opacity-60 disabled:cursor-not-allowed ${className}`}
            {...props}
          />
          {rightIcon && (
            <div className="absolute inset-y-0 right-0 pr-2 flex items-center text-[#5a6a80] dark:text-[#687585]">
              {rightIcon}
            </div>
          )}
        </div>
        {error && <p className="text-xs text-red-600 dark:text-rose-400 font-medium">{error}</p>}
        {!error && helperText && <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0]">{helperText}</p>}
      </div>
    );
  }
);

Input.displayName = "Input";
