"use client";

import { motion, useReducedMotion } from "motion/react";

/**
 * Slow, soft entrance: fade + small upward drift, 800ms ease-out (PRD §4).
 * With reduced motion it becomes a plain fade.
 */
export default function Reveal({
  children,
  delay = 0,
  className,
  as = "div",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "article" | "li" | "section";
}) {
  const reduce = useReducedMotion();
  const Tag = motion[as];
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y: reduce ? 0 : 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: reduce ? 0.3 : 0.8, ease: [0.22, 0.61, 0.36, 1], delay }}
    >
      {children}
    </Tag>
  );
}
