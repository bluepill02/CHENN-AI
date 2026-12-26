import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { StreetDock } from './StreetDock';
import { ExternalDataProvider } from '../services/ExternalDataService';
import { RealTimeDataProvider } from '../services/RealTimeDataService';
import { LocationModal } from './LocationModal';
import { AiAssistant } from './AiAssistant';
import { useLocation as useLocationService } from '../services/LocationService';
import { Home, Wrench, MessageCircle, Radio, Sparkles, User, MapPin } from 'lucide-react';

function DesktopSidebar() {
  const { currentLocation, setLocationModalOpen } = useLocationService();

  const links = [
    { to: '/home', label: 'Community Feed', icon: Home },
    { to: '/services', label: 'Local Services', icon: Wrench },
    { to: '/chat', label: 'Chat', icon: MessageCircle },
    { to: '/live', label: 'City Pulse', icon: Radio },
    { to: '/chennai-gethu', label: 'Chennai Gethu', icon: Sparkles },
    { to: '/profile', label: 'Profile', icon: User },
  ];

  return (
    <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-white border-r border-stone-200/80 z-30">
      <div className="p-6 flex items-center gap-3 border-b border-stone-100">
        <img
          src="/assets/app_logo.png"
          alt="Chenn-AI"
          className="w-10 h-10 rounded-xl object-cover shadow-sm"
        />
        <div>
          <span className="font-extrabold text-lg tracking-tight text-zinc-900 block leading-none">
            CHENN-AI
          </span>
          <span className="text-[11px] font-medium text-orange-600 tracking-wide">
            Namma Chennai
          </span>
        </div>
      </div>

      <div className="px-4 pt-4">
        <button
          type="button"
          onClick={() => setLocationModalOpen(true)}
          className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200/70 text-left transition-colors"
        >
          <MapPin className="w-4 h-4 text-orange-600 shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
              Neighborhood
            </div>
            <div className="text-sm font-semibold text-zinc-900 truncate">
              {currentLocation?.area || 'Chennai'}
            </div>
          </div>
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Main navigation">
        {links.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                isActive
                  ? 'bg-orange-600 text-white shadow-sm shadow-orange-600/20'
                  : 'text-zinc-600 hover:bg-stone-100 hover:text-zinc-900'
              }`
            }
          >
            <item.icon className="w-4 h-4 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-stone-100 text-xs text-zinc-500">
        Made for Namma Chennai
      </div>
    </aside>
  );
}

export function MainApp() {
  const location = useLocation();
  const isLiveUpdatesScreen = location.pathname === '/live';

  return (
    <RealTimeDataProvider>
      <ExternalDataProvider>
        <div className="min-h-screen bg-[#FAF7F2] text-zinc-900 flex flex-col">
          <DesktopSidebar />

          <div className="flex-1 md:pl-64 flex flex-col min-h-screen">
            <main className="flex-1 w-full max-w-5xl mx-auto px-0 md:px-6 lg:px-8 pb-28 md:pb-12">
              <Outlet />
            </main>
          </div>

          {!isLiveUpdatesScreen && <AiAssistant />}
          {!isLiveUpdatesScreen && <StreetDock />}
          <LocationModal />
        </div>
      </ExternalDataProvider>
    </RealTimeDataProvider>
  );
}
