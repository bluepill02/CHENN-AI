import { NavLink } from 'react-router-dom';
import { useLanguage } from '../services/LanguageService';
import { Home, Wrench, MessageCircle, User } from 'lucide-react';

export function StreetDock() {
  const { t } = useLanguage();

  const navItems = [
    { id: 'home', path: '/home', icon: Home, label: t('nav.home', 'Home') },
    { id: 'services', path: '/services', icon: Wrench, label: t('nav.services', 'Services') },
    { id: 'chat', path: '/chat', icon: MessageCircle, label: t('nav.chat', 'Chat') },
    { id: 'profile', path: '/profile', icon: User, label: t('nav.profile', 'Profile') },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-sm"
    >
      <div className="flex items-center justify-around bg-zinc-950/95 backdrop-blur-xl px-3 py-2 rounded-2xl border border-white/10 shadow-xl">
        {navItems.map((item) => (
          <NavLink
            key={item.id}
            to={item.path}
            aria-label={item.label}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 px-4 py-1.5 rounded-xl transition-all ${
                isActive
                  ? 'bg-orange-600 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-white'
              }`
            }
          >
            <item.icon className="w-5 h-5" />
            <span className="text-[11px] font-semibold leading-none">{item.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
