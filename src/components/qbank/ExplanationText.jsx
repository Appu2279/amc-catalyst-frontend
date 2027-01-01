import React from 'react';

// Splits explanation text on bullet-like separators — same set Recall uses.
const BULLET_RE = /[•‣⁃·▪▫●○■□▸►∙≡☰☱☲]+/g;

export const ExplanationText = ({ text, className = '' }) => {
  const parts = text.split(BULLET_RE).map((s) => s.trim()).filter(Boolean);
  if (parts.length <= 1) return <p className={`leading-relaxed ${className}`}>{text.trim()}</p>;
  return (
    <ul className={`list-disc space-y-1 pl-5 leading-relaxed ${className}`}>
      {parts.map((part, i) => <li key={i}>{part}</li>)}
    </ul>
  );
};
