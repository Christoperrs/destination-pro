import React from "react";

export const Section: React.FC<{
  children: React.ReactNode;
  className?: string;
  id?: string;
  bgColor?: string;
}> = ({ children, className = "", id, bgColor = "bg-white" }) => (
  <section id={id} className={`section ${bgColor} ${className}`}>
    <div className="container-custom">{children}</div>
  </section>
);

export const SectionTitle: React.FC<{
  title: string;
  subtitle?: string;
  center?: boolean;
  className?: string;
}> = ({ title, subtitle, center = true, className = "" }) => (
  <div className={`mb-10 ${center ? "text-center" : ""} ${className}`}>
    <h2 className="mb-3 text-gray-900">{title}</h2>
    {subtitle && (
      <p className={`text-gray-600 max-w-3xl ${center ? "mx-auto" : ""}`}>{subtitle}</p>
    )}
  </div>
);

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
}> = ({ children, className = "", hover = true }) => (
  <div className={`card ${hover ? "hover:shadow-lg" : ""} ${className}`}>{children}</div>
);

export const CardHeader: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = "",
}) => <div className={`p-5 pb-3 ${className}`}>{children}</div>;

export const CardBody: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = "",
}) => <div className={`p-5 pt-0 ${className}`}>{children}</div>;
