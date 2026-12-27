import React from 'react';
import {
  Bell,
  BookOpen,
  CalendarDays,
  HelpCircle,
  Home,
  Shield,
  Sparkles,
  Timer,
  TrendingUp,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { Avatar, BrandLogo } from './ui';
import type { NavTab } from '../shared/types';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'learn', label: 'Learn', icon: BookOpen },
  { id: 'help', label: 'Get Help', icon: HelpCircle },
  { id: 'community', label: 'Community', icon: Users },
  { id: 'progress', label: 'Progress', icon: TrendingUp },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    activeTab,
    subView,
    navigate,
    userDoc,
    firebaseUser,
    isAdmin,
    unreadNotificationsCount,
    isOnline,
    toast,
    dismissToast,
  } = useStudy();

  const displayName = userDoc?.displayName || firebaseUser?.displayName || 'Student';
  const showMainHeader = subView === 'main';

  return (
    <div className="min-h-screen bg-[#FFFDFC] text-[#242126] flex">
      {/* Desktop Sidebar (lg+) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-[#E8E5EA] bg-white px-4 py-5 z-30">
        <button
          type="button"
          onClick={() => navigate('home', 'main')}
          className="flex items-center gap-2.5 px-2 mb-7 text-left"
        >
          <BrandLogo className="h-10 w-auto" />
        </button>

        <nav className="space-y-1 flex-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id && subView === 'main';
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigate(id, 'main')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#F1EAF6] text-[#4B0B78]'
                    : 'text-[#77717D] hover:bg-[#F5F4F6] hover:text-[#242126]'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                {label}
              </button>
            );
          })}

          <div className="pt-4 mt-4 border-t border-[#E8E5EA] space-y-1">
            <p className="px-3.5 pb-1 text-[11px] font-semibold text-[#77717D]">Study Tools</p>
            <button
              type="button"
              onClick={() => navigate('home', 'assistant')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                subView === 'assistant' ? 'bg-[#F1EAF6] text-[#4B0B78] font-semibold' : 'text-[#242126] hover:bg-[#F5F4F6]'
              }`}
            >
              <Sparkles className="w-4 h-4 text-[#4B0B78] shrink-0" />
              Study Assistant
            </button>
            <button
              type="button"
              onClick={() => navigate('learn', 'calendar')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                subView === 'calendar' ? 'bg-[#F1EAF6] text-[#4B0B78] font-semibold' : 'text-[#242126] hover:bg-[#F5F4F6]'
              }`}
            >
              <CalendarDays className="w-4 h-4 text-[#4B0B78] shrink-0" />
              Academic Calendar
            </button>
            <button
              type="button"
              onClick={() => navigate('learn', 'focus')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                subView === 'focus' ? 'bg-[#F1EAF6] text-[#4B0B78] font-semibold' : 'text-[#242126] hover:bg-[#F5F4F6]'
              }`}
            >
              <Timer className="w-4 h-4 text-[#4B0B78] shrink-0" />
              Focus Mode
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => navigate('home', 'admin')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  subView === 'admin' ? 'bg-[#F1EAF6] text-[#4B0B78] font-semibold' : 'text-[#242126] hover:bg-[#F5F4F6]'
                }`}
              >
                <Shield className="w-4 h-4 text-[#4B0B78] shrink-0" />
                Administration
              </button>
            )}
          </div>
        </nav>

        <button
          type="button"
          onClick={() => navigate('home', 'profile')}
          className="mt-4 pt-4 border-t border-[#E8E5EA] flex items-center gap-3 px-2 text-left hover:opacity-90"
        >
          <Avatar name={displayName} src={userDoc?.photoURL || firebaseUser?.photoURL || undefined} size="sm" />
          <div className="min-w-0">
            <div className="text-sm font-bold text-[#242126] truncate">{displayName}</div>
            <div className="text-xs text-[#77717D] truncate">Profile & Settings</div>
          </div>
        </button>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {!isOnline && (
          <div className="bg-[#2D0648] text-white text-xs px-4 py-2 flex items-center justify-center gap-2">
            <WifiOff className="w-3.5 h-3.5" />
            <span>You are offline. Saved study notes remain readable in your Learning Path.</span>
          </div>
        )}

        {showMainHeader && (
          <header className="sticky top-0 z-20 bg-[#FFFDFC]/95 backdrop-blur-md border-b border-[#E8E5EA] h-14 px-4 lg:px-8 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => navigate('home', 'main')}
              className="flex items-center gap-2.5 lg:hidden shrink-0"
            >
              <BrandLogo className="h-8 w-auto" />
            </button>
            <div className="hidden lg:block text-sm font-semibold text-[#77717D]">
              Africa/Lagos · {userDoc?.lowDataMode ? 'Low-data mode on' : 'Standard mode'}
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                aria-label="Notifications"
                onClick={() => navigate('home', 'notifications')}
                className="relative w-10 h-10 rounded-full bg-[#F5F4F6] hover:bg-[#F1EAF6] flex items-center justify-center text-[#242126] transition-colors"
              >
                <Bell className="w-5 h-5" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#4B0B78] text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadNotificationsCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                aria-label="Profile and settings"
                onClick={() => navigate('home', 'profile')}
                className="rounded-full focus-visible:ring-2 ring-[#4B0B78]"
              >
                <Avatar name={displayName} src={userDoc?.photoURL || firebaseUser?.photoURL || undefined} size="sm" />
              </button>
            </div>
          </header>
        )}

        <main className="flex-1 pb-24 lg:pb-10 w-full">{children}</main>
      </div>

      {/* Fixed Bottom Navigation on Mobile/Tablet */}
      <nav
        aria-label="Primary navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E8E5EA] grid grid-cols-5 safe-bottom"
      >
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => navigate(id, 'main')}
              className={`min-h-[58px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active ? 'text-[#4B0B78]' : 'text-[#77717D]'
              }`}
            >
              <span
                className={`px-3 py-1 rounded-full transition-colors ${
                  active ? 'bg-[#F1EAF6]' : 'bg-transparent'
                }`}
              >
                <Icon className="w-5 h-5" />
              </span>
              <span className={`text-[10px] leading-tight whitespace-nowrap ${active ? 'font-bold' : 'font-medium'}`}>
                {label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className={`fixed top-16 right-4 z-50 max-w-sm rounded-xl border px-4 py-3 text-sm font-medium flex items-center gap-3 shadow-sm ${
            toast.tone === 'success'
              ? 'bg-[#EAF6EF] border-[#31966A]/30 text-[#242126]'
              : toast.tone === 'error'
                ? 'bg-[#FDF2F2] border-[#DC2626]/30 text-[#7F1D1D]'
                : 'bg-[#F1EAF6] border-[#4B0B78]/20 text-[#2D0648]'
          }`}
        >
          <span className="flex-1">{toast.text}</span>
          <button type="button" onClick={dismissToast} aria-label="Dismiss message" className="text-[#77717D] hover:text-[#242126]">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
