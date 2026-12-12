import React from 'react';
import { Lock } from 'lucide-react';
import { Logo } from './Logo';
import { useFitMatch } from '../context/FitMatchContext';
import { isAuthorizedAdmin } from '../services/dataService';

export const Footer: React.FC = () => {
  const { setRoute, currentUser } = useFitMatch();
  const showAdmin = isAuthorizedAdmin(currentUser);

  const go = (r: Parameters<typeof setRoute>[0]) => {
    setRoute(r);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-[#E6DFD5] bg-[#F3EFEA] text-[#3A3733]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Logo onClick={() => go('landing')} />
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#6E6A63]">
              <strong>One Body. Every Brand. The Right Fit.</strong> Enter your measurements once
              to compare shirt sizes across 15 fashion brands cleanly and privately.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#D6CFC5] bg-white px-3 py-1 text-xs text-[#3A3733]">
              <Lock className="h-3.5 w-3.5 text-[#1C1B19]" />
              <span>Your measurements are never sold or used for ads.</span>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[#1C1B19]">
              Explore
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <button type="button" onClick={() => go('landing')} className="hover:text-[#1C1B19]">
                  Home
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('compare')} className="hover:text-[#1C1B19]">
                  Brand Charts
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('measurements')} className="hover:text-[#1C1B19]">
                  My Profile
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('extension')} className="hover:text-[#1C1B19]">
                  Browser Extension
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[#1C1B19]">
              Legal &amp; Tools
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <button type="button" onClick={() => go('privacy')} className="hover:text-[#1C1B19]">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('terms')} className="hover:text-[#1C1B19]">
                  Terms of Service
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('contact')} className="hover:text-[#1C1B19]">
                  Contact
                </button>
              </li>
              {showAdmin && (
                <li>
                  <button type="button" onClick={() => go('admin')} className="hover:text-[#1C1B19]">
                    Admin Console
                  </button>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[#E6DFD5] pt-6 text-xs text-[#6E6A63] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} FitMatch. Universal clothing size guidance.</p>
          <p>Source-backed brand size charts.</p>
        </div>
      </div>
    </footer>
  );
};
