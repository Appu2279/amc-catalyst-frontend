import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/_DashboardLayout';
import { LockedSection } from '@/components/LockedSection';
import { useAccess } from '@/hooks/useAccess';
import { getSimulatorPage, simulatorApiBase } from '@/api/simulatorService';
// Midnight Pro skin, layered over the simulator's own styles (see the file).
import simulatorTheme from './clinicalSimulator.theme.css?raw';

/**
 * The AMC Clinical Simulator as its own full-screen space: no navbar or
 * dashboard nav, just a slim bar back to AMC Catalyst.
 *
 * The simulator is a self-contained page built outside this app (website
 * mode of the simulator's assemble.py). It calls relative api/config,
 * api/turn, api/feedback and api/review/:id; the bridge below sends those to
 * /api/simulator/* with the student's sign-in. A srcdoc iframe shares this
 * origin, so it can read the token and its CSS cannot leak into the app.
 */
const withApiBridge = (html, apiBase) => {
  const bridge = `<script>(function(){var base=${JSON.stringify(apiBase)};var f=window.fetch.bind(window);
window.fetch=function(u,o){if(typeof u!=="string"||u.indexOf("api/")!==0)return f(u,o);o=Object.assign({},o);var h=Object.assign({},o.headers);
delete h["x-access-code"];try{var t=JSON.parse(localStorage.getItem("amc_catalyst_token"));if(t)h.Authorization="Bearer "+t;}catch(e){}
o.headers=h;return f(base+"/simulator/"+u.slice(4),o);};})();<\/script>`;
  // The skin goes last in <head> so it overrides the page's own stylesheet.
  return html.replace('<head>', `<head>${bridge}`).replace('</head>', `<style>${simulatorTheme}</style></head>`);
};

const Bar = () => (
  <div
    className="flex h-11 shrink-0 items-center justify-between gap-3 border-b border-white/[0.06] bg-[#0a0d14] px-3 text-sm text-slate-300 sm:px-5"
    style={{ fontFamily: "'Poppins', system-ui, sans-serif" }}
  >
    <Link to="/dashboard" className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-medium transition hover:bg-white/[0.06] hover:text-white">
      <ArrowLeft className="h-4 w-4" /> Back to AMC Catalyst
    </Link>
    <span className="truncate bg-gradient-to-r from-violet-400 to-cyan-300 bg-clip-text text-xs font-semibold uppercase tracking-[0.18em] text-transparent">
      Clinical Simulator
    </span>
  </div>
);

export const ClinicalSimulator = () => {
  const { sections, loading: accessLoading } = useAccess();
  const isEnabled = Boolean(sections.clinical_simulator);
  const [html, setHtml] = useState(null);
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    if (!isEnabled) return undefined;
    let live = true;
    getSimulatorPage()
      .then((res) => live && setHtml(withApiBridge(res.data, simulatorApiBase())))
      .catch(() => live && setErrored(true));
    return () => { live = false; };
  }, [isEnabled]);

  if (!accessLoading && !isEnabled) {
    return (
      <DashboardLayout>
        <LockedSection
          section="clinical_simulator"
          title="AMC Clinical Simulator"
          body="Practise AMC clinical stations out loud with a simulated patient and examiner, then get an examiner report."
          highlights={['130+ original practice stations', 'Speak or type, hands-free voice', 'Timed reading and room', 'Model consultation for every station']}
        />
      </DashboardLayout>
    );
  }

  return (
    <div className="theme-fixed fixed inset-0 z-50 flex flex-col bg-[#0a0d14]">
      <Bar />
      {html ? (
        <iframe
          title="AMC Clinical Simulator"
          srcDoc={html}
          // Hands-free voice: the browser's speech recognition needs the microphone.
          allow="microphone; autoplay"
          className="w-full flex-1 border-0"
        />
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center text-white/80">
          {errored ? (
            <>
              <AlertCircle className="h-8 w-8 text-white/50" />
              <p className="text-sm">The simulator could not be loaded right now. Check your connection and try again.</p>
              <button type="button" onClick={() => window.location.reload()} className="rounded-lg bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/20">
                Try again
              </button>
            </>
          ) : (
            <>
              <Loader2 className="h-7 w-7 animate-spin" />
              <p className="text-sm">Opening the simulator…</p>
            </>
          )}
        </div>
      )}
    </div>
  );
};
