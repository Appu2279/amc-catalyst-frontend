import React from 'react';
import { ScoreBar, ScoreLegend } from './Score';

/** Title of a picker page beside the student's overall progress. */
export const PracticeHero = ({ title, intro, overall, children }) => (
  <section className="grid gap-8 rounded-3xl border border-slate-200 bg-white bg-[radial-gradient(40rem_24rem_at_85%_0%,color-mix(in_oklab,var(--color-brand-violet)_22%,transparent),transparent)] p-5 md:p-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
    <div className="self-center">
      <h1 className="text-3xl font-semibold text-slate-900 md:text-5xl">{title}</h1>
      <p className="mt-3 max-w-md text-slate-500">{intro}</p>
      {children}
    </div>
    {overall?.available_count > 0 && (
      <div className="self-center">
        <p className="mb-3 font-medium text-slate-900">
          {overall.answered_count} of {overall.available_count} answered, {overall.correct_count} correct
        </p>
        <ScoreBar correct={overall.correct_count} incorrect={overall.answered_count - overall.correct_count} total={overall.available_count} />
        <ScoreLegend />
      </div>
    )}
  </section>
);
