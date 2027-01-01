import React, { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { ThemeToggle } from '@/context/ThemeContext';
import {
  LayoutDashboard,
  UndoDotIcon,
  Trophy,
  LogOut,
  Search,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  Workflow,
  BookOpen,
  Radio,
  ScrollText,
  Layers,
  Presentation,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { UserAvatar } from '@/components/UserAvatar';
import { useCurrentLiveExam } from '@/hooks/useCurrentLiveExam';
import { useAccess } from '@/hooks/useAccess';

const NAV = [
  { key: 'dashboard', to: '/dashboard', label: 'Dashboard', short: 'Home', icon: LayoutDashboard },
  { key: 'notes', to: '/notes', label: 'Notes', short: 'Notes', icon: NotebookPen },
  { key: 'guidelines', to: '/guideline-updates', label: 'Guideline Updates', short: 'Updates', icon: ScrollText },
  { key: 'qbank', to: '/qbank', label: 'QBank', short: 'QBank', icon: BookOpen },
  { key: 'recall', to: '/recall', label: 'Recall', short: 'Recall', icon: UndoDotIcon },
  {
    key: 'flashcards', to: '/flashcards', label: 'Flashcards', short: 'Cards', icon: Layers,
    badge: { text: 'New', className: 'bg-violet-100 text-violet-800 border-violet-300' },
  },
  { key: 'mock-exam', to: '/mock-exam', label: 'Mock Exams', short: 'Exams', icon: Trophy },
  {
    key: 'registration', to: '/pathway-guide', label: 'Pathway Guide', short: 'Guide', icon: Workflow,
    // Always listed in the desktop sidebar, so students see the route map
    // exists without opening the guide first. The mobile bar has no room for
    // them; those pages link to each other instead.
    children: [
      { key: 'registration', to: '/pathway-guide', label: 'Guide' },
      { key: 'route-map', to: '/pathway-guide/route-map', label: 'Route Map' },
    ],
  },
];

// Only while an admin has a live exam switched on; otherwise the item is not
// there at all. Its badge follows the exam through its day.
const LIVE_BADGE = {
  upcoming: { text: 'Soon', className: 'bg-amber-100 text-amber-900 border-amber-300' },
  open: { text: 'Live', className: 'bg-red-500 text-white border-red-500 animate-pulse' },
  results: { text: 'Results', className: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
};

// Only for plans with online classes. Desktop sidebar only: the phone bar is
// full, so phones reach it from the dashboard card instead.
const CLASS_PRESENTATIONS = {
  key: 'class-presentations', to: '/class-presentations', label: 'Class Presentations', short: 'Slides',
  icon: Presentation, desktopOnly: true,
};

const withClassPresentations = (items, isEnabled) => {
  if (!isEnabled) return items;
  const at = items.findIndex((n) => n.key === 'guidelines') + 1;
  return [...items.slice(0, at), CLASS_PRESENTATIONS, ...items.slice(at)];
};

const withLiveExam = (exam) => {
  if (!exam) return NAV;
  const item = {
    key: 'live-exam', to: '/live-exam', label: 'Live Exam', short: 'Live', icon: Radio,
    badge: LIVE_BADGE[exam.phase],
  };
  const at = NAV.findIndex((n) => n.key === 'mock-exam') + 1;
  return [...NAV.slice(0, at), item, ...NAV.slice(at)];
};

export const DashboardLayout = ({ children, active, collapseNav = false }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(collapseNav);
  const { exam: liveExam } = useCurrentLiveExam();
  const { sections } = useAccess();
  const navItems = withClassPresentations(withLiveExam(liveExam), Boolean(sections.online_classes));

  useEffect(() => setCollapsed(collapseNav), [collapseNav]);

  const isActive = (item) =>
    active === item.key || location.pathname === item.to || !!item.children?.some((child) => child.key === active);

  return (
    <div className="flex h-dvh bg-slate-50 font-poppins dark:bg-(--background)">
      {/* Sidebar */}
      <aside
        className={`hidden bg-white border-r border-slate-200 md:flex flex-col transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[4.5rem]' : 'w-64'
        }`}
      >
        <div
          className={`flex ${collapsed ? 'flex-col items-center gap-2 pt-3' : 'items-center justify-between pr-3'}`}
        >
          <Link to="/" className="flex items-center min-w-0">
            <img
              src="/images/logo.png"
              alt="AMC Catalyst Logo"
              className={`object-contain rounded-lg bg-white p-1 transition-all duration-200 ${
                collapsed ? 'w-11 h-11' : 'w-14 h-14'
              }`}
            />
            {!collapsed && (
              <span className="font-extrabold text-lg text-slate-900 tracking-tight ml-2">
                AMC Catalyst
              </span>
            )}
          </Link>

          <button
            onClick={() => setCollapsed((v) => !v)}
            title={collapsed ? 'Expand menu' : 'Collapse menu'}
            aria-label={collapsed ? 'Expand menu' : 'Collapse menu'}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-5 h-5" />
            ) : (
              <PanelLeftClose className="w-5 h-5" />
            )}
          </button>
        </div>

        <nav className={`flex-1 space-y-1.5 mt-4 ${collapsed ? 'px-2' : 'px-3'}`}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const current = isActive(item);
            const hasChildren = !collapsed && !!item.children;
            return (
              <React.Fragment key={item.key}>
                <Link
                  to={item.to}
                  title={collapsed ? `${item.label}${item.comingSoon ? ' (Coming Soon)' : ''}` : undefined}
                  aria-label={collapsed ? item.label : undefined}
                  className={`flex items-center justify-between py-2.5 rounded-xl group transition-all ${
                    collapsed ? 'justify-center px-0' : 'px-3.5'
                  } ${
                    current
                      // With sub-items showing, the highlight goes on the sub-item instead.
                      ? `text-brand-violet dark:text-violet-700 font-bold ${hasChildren ? '' : 'bg-brand-violet/10'}`
                      : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 font-medium'
                  }`}
                >
                  <div className="flex items-center min-w-0">
                    <Icon
                      className={`w-5 h-5 shrink-0 ${collapsed ? '' : 'mr-3'} ${
                        current ? 'text-brand-violet dark:text-violet-700' : 'text-slate-400 group-hover:text-slate-600'
                      }`}
                    />
                    {!collapsed && <span className="text-sm truncate">{item.label}</span>}
                  </div>

                  {!collapsed && item.comingSoon && (
                    <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 shrink-0">
                      Soon ⏳
                    </span>
                  )}
                  {!collapsed && item.badge && (
                    <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border shrink-0 ${item.badge.className}`}>
                      {item.badge.text}
                    </span>
                  )}
                </Link>
                {hasChildren && (
                  <div className="ml-[1.4rem] space-y-1 border-l border-slate-200 pl-3">
                    {item.children.map((child) => {
                      const isChildCurrent = active === child.key;
                      return (
                        <Link
                          key={child.key}
                          to={child.to}
                          aria-current={isChildCurrent ? 'page' : undefined}
                          className={`block rounded-lg px-3 py-2 text-sm transition-colors ${
                            isChildCurrent
                              ? 'bg-brand-violet/10 font-bold text-brand-violet dark:text-violet-700'
                              : 'font-medium text-slate-500 hover:bg-slate-100/80 hover:text-slate-900'
                          }`}
                        >
                          {child.label}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </nav>

        <div className={`py-4 border-t border-slate-200 space-y-2 ${collapsed ? 'px-2' : 'px-4'}`}>
          <button
            onClick={logout}
            title={collapsed ? 'Logout' : undefined}
            aria-label={collapsed ? 'Logout' : undefined}
            className={`w-full flex items-center py-3 text-slate-600 hover:bg-red-50 hover:text-red-600 rounded-xl group transition-colors ${
              collapsed ? 'justify-center px-0' : 'px-4'
            }`}
          >
            <LogOut className={`w-5 h-5 ${collapsed ? '' : 'mr-3'} text-slate-400 group-hover:text-red-500`} />
            {!collapsed && <span className="font-medium text-sm">Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-y-auto">
        {/* Header */}
        <header className="bg-white border-b border-slate-200 h-16 shrink-0 flex items-center justify-between px-4 sm:px-8">
          <div className="flex items-center flex-1">
            <div className="relative w-full max-w-md">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-slate-400" />
              </div>
              <input
                type="text"
                className="block w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl leading-5 bg-slate-50 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-brand-violet focus:border-brand-violet text-xs sm:text-sm transition"
                placeholder="Search topics, questions, or notes..."
              />
            </div>
          </div>
          <div className="flex items-center space-x-3 sm:space-x-4">
            <ThemeToggle className="ml-2" />
            <Link
              to="/profile"
              title="Edit profile"
              aria-label="Edit profile"
              className={`group flex items-center space-x-3 border-l border-slate-200 pl-3 sm:pl-4 rounded-lg py-1 pr-1 sm:pr-2 transition-colors hover:bg-slate-50 ${
                location.pathname === '/profile' ? 'text-brand-violet' : ''
              }`}
            >
              <UserAvatar className="w-8 h-8 rounded-full shadow-xs ring-2 ring-transparent group-hover:ring-brand-violet/20 transition shrink-0" />
              <span className="text-xs sm:text-sm font-bold text-slate-800 hidden sm:block">
                {user?.fullName ?? user?.name}
              </span>
            </Link>
          </div>
        </header>

        <div className="pb-20 md:pb-0">
          {children}
        </div>
      </main>

      {/* Mobile & Tablet Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-(--surface) backdrop-blur-md border-t border-slate-200/90 z-50 px-2 py-1 shadow-lg">
        <div className="flex items-center justify-around h-14 max-w-md mx-auto">
          {navItems.filter((item) => !item.desktopOnly).map((item) => {
            const Icon = item.icon;
            const current = isActive(item);
            return (
              <Link
                key={item.key}
                to={item.to}
                className={`relative flex flex-col items-center justify-center flex-1 min-w-0 py-1 px-1 rounded-xl transition-all ${
                  current ? 'text-brand-violet dark:text-violet-700 font-bold' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className={`w-5 h-5 ${current ? 'stroke-[2.5]' : 'stroke-2'}`} />
                <span className="max-w-full truncate text-[10px] tracking-tight mt-0.5">{item.short}</span>
                {item.comingSoon && (
                  <span className="absolute -top-1 right-1 text-[8px] font-black px-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                    Soon
                  </span>
                )}
                {item.badge && (
                  <span className={`absolute -top-1 right-1 text-[8px] font-black px-1 rounded-full border ${item.badge.className}`}>
                    {item.badge.text}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
