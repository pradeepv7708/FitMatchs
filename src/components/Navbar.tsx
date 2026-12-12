import React, { useState } from 'react';
import { Menu, X, LogOut, User, Ruler, Table2, Sparkles, ShieldCheck } from 'lucide-react';
import { Logo } from './Logo';
import { useFitMatch } from '../context/FitMatchContext';
import { PageRoute } from '../types/fitmatch';
import { isAuthorizedAdmin } from '../services/dataService';

export const Navbar: React.FC = () => {
  const { route, setRoute, currentUser, logout, activeProfile } = useFitMatch();
  const [mobileOpen, setMobileOpen] = useState(false);

  const showAdmin = isAuthorizedAdmin(currentUser);

  const navItems: Array<{ route: PageRoute; label: string; icon: React.ReactNode }> = [
    { route: 'landing', label: 'Home', icon: <Sparkles className="h-4 w-4" /> },
    { route: 'compare', label: 'Brand Charts', icon: <Table2 className="h-4 w-4" /> },
    { route: 'measurements', label: 'My Profile', icon: <Ruler className="h-4 w-4" /> },
    ...(showAdmin
      ? [{ route: 'admin' as PageRoute, label: 'Admin', icon: <ShieldCheck className="h-4 w-4" /> }]
      : []),
  ];

  const navigate = (target: PageRoute) => {
    setRoute(target);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E6DFD5]/80 bg-[#FAF8F5]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Logo onClick={() => navigate('landing')} />

        {/* Clean 4-item Desktop Nav: Home, Brand Charts, My Profile, Admin */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary Navigation">
          {navItems.map((item) => {
            const active = route === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => navigate(item.route)}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-all ${
                  active
                    ? 'bg-[#1C1B19] text-[#FAF8F5] shadow-xs'
                    : 'text-[#4A4640] hover:bg-[#EFEAE2] hover:text-[#1C1B19]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Auth Actions */}
        <div className="hidden items-center gap-2.5 md:flex">
          {currentUser ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('dashboard')}
                className="flex items-center gap-2 rounded-full border border-[#D6CFC5] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1C1B19] transition hover:border-[#1C1B19]"
              >
                <User className="h-3.5 w-3.5 text-[#9A6B42]" />
                <span>{currentUser.name.split(' ')[0]}</span>
                {activeProfile && (
                  <span className="rounded-full bg-[#F3EFEA] px-2 py-0.5 text-[10px] uppercase tracking-wider text-[#6E6A63]">
                    {activeProfile.genderCategory}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => logout()}
                title="Sign out"
                className="rounded-full border border-[#E6DFD5] bg-white p-2 text-[#6E6A63] transition hover:bg-[#EFEAE2] hover:text-[#1C1B19]"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => navigate('auth')}
              className="rounded-full border border-[#D6CFC5] bg-white px-5 py-2 text-xs font-semibold text-[#1C1B19] transition hover:border-[#1C1B19]"
            >
              Sign In
            </button>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-xl border border-[#E6DFD5] bg-white p-2 text-[#1C1B19] md:hidden"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#E6DFD5] bg-[#FAF8F5] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1.5">
            {navItems.map((item) => {
              const active = route === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => navigate(item.route)}
                  className={`flex items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-medium transition ${
                    active ? 'bg-[#1C1B19] text-[#FAF8F5]' : 'text-[#3A3733] hover:bg-[#EFEAE2]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
            <div className="mt-3 border-t border-[#E6DFD5] pt-3">
              {currentUser ? (
                <div className="flex items-center justify-between px-2">
                  <button
                    type="button"
                    onClick={() => navigate('dashboard')}
                    className="text-sm font-semibold text-[#1C1B19]"
                  >
                    {currentUser.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => logout()}
                    className="rounded-full border border-[#D6CFC5] bg-white px-3.5 py-1.5 text-xs font-medium text-[#1C1B19]"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('auth')}
                  className="w-full rounded-full bg-[#1C1B19] py-2.5 text-sm font-semibold text-[#FAF8F5]"
                >
                  Sign In
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
