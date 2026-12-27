import React from "react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "accent" | "outline" | "danger";
  size?: "sm" | "md" | "lg";
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  ...rest
}) => {
  const sizes = {
    sm: "px-3.5 py-2 text-sm min-h-[38px]",
    md: "px-5 py-2.5 text-sm sm:text-base min-h-[44px]",
    lg: "px-7 py-3.5 text-base sm:text-lg min-h-[50px]",
  };
  return (
    <button type={type} className={`btn btn-${variant} ${sizes[size]} ${className}`} {...rest}>
      {children}
    </button>
  );
};
