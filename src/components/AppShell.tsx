import { useState, type ReactNode } from 'react';
import {
  ChevronDown,
  FileCheck2,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  PenSquare,
  UserCircle2,
  X,
} from 'lucide-react';
import { BrandMark } from './BrandMark.tsx';
import type { PublicUser } from '../types.ts';

export type WorkspaceView =
  | 'dashboard'
  | 'checker'
  | 'results'
  | 'history'
  | 'profile';

interface AppShellProps {
  user: PublicUser;
  activeView: WorkspaceView;
  onNavigate: (view: WorkspaceView) => void;
  onLogout: () => void;
  onGoHome: () => void;
  children: ReactNode;
}

const VIEW_LABELS: Record<WorkspaceView, string> = {
  dashboard: 'Dashboard',
  checker: 'Grammar Checker',
  results: 'Correction Results',
  history: 'History',
  profile: 'Profile',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AppShell({
  user,
  activeView,
  onNavigate,
  onLogout,
  onGoHome,
  children,
}: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems: Array<{
    id: WorkspaceView;
    label: string;
    icon: typeof LayoutDashboard;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'checker', label: 'Grammar Checker', icon: PenSquare },
    { id: 'history', label: 'History', icon: History },
    { id: 'profile', label: 'Profile', icon: UserCircle2 },
  ];

  function handleSelect(view: WorkspaceView) {
    setDrawerOpen(false);
    setMenuOpen(false);
    onNavigate(view);
  }

  return (
    <div className="min-h-screen bg-[#F8FBFF] text-[#0F223A] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-[252px] shrink-0 flex-col border-r border-[#DCE7F3] bg-white">
        <div className="flex h-16 items-center px-5 border-b border-[#EBF2FA]">
          <button
            type="button"
            onClick={onGoHome}
            className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D63DC] rounded-md"
          >
            <BrandMark compact />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Workspace navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeView === item.id ||
              (activeView === 'results' && item.id === 'checker');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#E8F1FD] text-[#1D63DC]'
                    : 'text-[#475D78] hover:bg-[#F4F8FD] hover:text-[#0F223A]'
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

          {activeView === 'results' && (
            <button
              type="button"
              onClick={() => handleSelect('results')}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium bg-[#F0F6FC] text-[#0F223A]"
            >
              <FileCheck2 className="h-[18px] w-[18px] shrink-0 text-[#1D63DC]" />
              <span className="truncate">Latest Results</span>
            </button>
          )}
        </nav>

        <div className="border-t border-[#EBF2FA] p-3">
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[#475D78] transition-colors hover:bg-red-50 hover:text-red-700"
          >
            <LogOut className="h-[18px] w-[18px] shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-[#0F223A]/35 backdrop-blur-[1px]"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex w-[264px] max-w-[82vw] flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-[#EBF2FA] px-5">
              <BrandMark compact />
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-[#475D78] hover:bg-[#F0F6FC]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  activeView === item.id ||
                  (activeView === 'results' && item.id === 'checker');
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#E8F1FD] text-[#1D63DC]'
                        : 'text-[#475D78] hover:bg-[#F4F8FD] hover:text-[#0F223A]'
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-[#EBF2FA] p-3">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onLogout();
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[#475D78] hover:bg-red-50 hover:text-red-700"
              >
                <LogOut className="h-[18px] w-[18px] shrink-0" />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#DCE7F3] bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#DCE7F3] text-[#0F223A] lg:hidden shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-[#647C99] whitespace-nowrap">
                Workspace
              </span>
              <span className="hidden sm:inline text-[#C4D7EC]" aria-hidden="true">
                /
              </span>
              <span className="font-display font-semibold text-[#0F223A] truncate">
                {VIEW_LABELS[activeView]}
              </span>
            </div>
          </div>

          <div className="relative flex items-center gap-3 shrink-0">
            {activeView !== 'checker' && (
              <button
                type="button"
                onClick={() => handleSelect('checker')}
                className="hidden sm:inline-flex items-center rounded-lg bg-[#1D63DC] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#154FB5] whitespace-nowrap shrink-0"
              >
                New Check
              </button>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              className="flex items-center gap-2.5 rounded-lg border border-[#DCE7F3] bg-white px-2.5 py-1.5 text-sm transition-colors hover:bg-[#F4F8FD]"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#E8F1FD] font-display text-xs font-semibold text-[#1D63DC] shrink-0">
                {getInitials(user.name)}
              </span>
              <span className="hidden sm:inline max-w-[140px] truncate font-medium text-[#0F223A]">
                {user.name}
              </span>
              <ChevronDown className="h-4 w-4 text-[#647C99] shrink-0" />
            </button>

            {menuOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setMenuOpen(false)}
                />
                <div className="absolute right-0 top-12 z-20 w-56 rounded-xl border border-[#DCE7F3] bg-white p-1.5 shadow-lg">
                  <div className="border-b border-[#EBF2FA] px-3 py-2">
                    <p className="truncate text-sm font-medium text-[#0F223A]">
                      {user.name}
                    </p>
                    <p className="truncate text-xs text-[#647C99]">{user.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelect('profile')}
                    className="mt-1 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-[#475D78] hover:bg-[#F4F8FD] hover:text-[#0F223A]"
                  >
                    <UserCircle2 className="h-4 w-4" />
                    Profile &amp; Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onLogout();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-[#475D78] hover:bg-red-50 hover:text-red-700"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              </>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
