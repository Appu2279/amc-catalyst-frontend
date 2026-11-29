import React from 'react';
import { NavLink } from 'react-router-dom';

const MODES = [
  { to: '/recall', label: 'By month' },
  { to: '/recall/subjects', label: 'By subject' },
];

export const RecallModeSwitch = () => (
  <div className="mt-4 inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
    {MODES.map((mode) => (
      <NavLink
        key={mode.to}
        to={mode.to}
        end
        className={({ isActive }) =>
          `rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors ${
            isActive ? 'bg-brand-violet text-white' : 'text-slate-600 hover:text-slate-900'
          }`
        }
      >
        {mode.label}
      </NavLink>
    ))}
  </div>
);
