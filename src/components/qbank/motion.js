import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP);

/**
 * Runs `animate` only for students who have not asked their device for less
 * motion. Elements are styled in their finished state, so skipping it is safe.
 */
export const withMotion = (animate) => {
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', animate);
};

export { gsap, useGSAP };
