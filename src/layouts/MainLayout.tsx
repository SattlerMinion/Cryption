import { useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Briefcase, User, Settings, LineChart, Menu, X } from 'lucide-react';
import { DivinumSidebar } from '../components/DivinumSidebar';

export function MainLayout() {
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const isActive = (path: string) => location.pathname === path;
  const linkClass = (path: string) =>
    `flex items-center gap-3 px-4 py-3 rounded-xl transition-colors border ${
      isActive(path)
        ? 'bg-[#f0b90b]/15 text-[#f0b90b] border-[#f0b90b]/30 font-semibold'
        : 'border-transparent text-[#848e9c] hover:bg-[#1e2329] hover:text-white'
    }`;

  return (
    <div className="flex flex-col h-screen bg-[#0b0e11] font-sans text-[#eaecef] overflow-hidden">
      
      {/* Cienki górny pasek z przyciskiem 3 kresek */}
      <header className="h-12 bg-[#0b0e11] border-b border-[#1e2329] px-4 flex items-center justify-between shrink-0 z-30">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsMenuOpen(true)}
            className="p-2 rounded-lg text-[#848e9c] hover:text-[#f0b90b] hover:bg-[#161a1e] transition-colors"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <Link to="/" className="flex items-center gap-2 group">
            <LineChart className="w-5 h-5 text-[#f0b90b]" />
            <span className="text-base font-bold tracking-tight text-white">
              Paper<span className="text-[#f0b90b]">Trade</span>
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-mono text-[#848e9c] pr-10">
          <span className="w-2 h-2 rounded-full bg-[#2ebd85] animate-pulse" />
          <span>BINANCE VISION</span>
        </div>
      </header>

      {/* Ciemne tło po otwarciu menu */}
      {isMenuOpen && (
        <div
          onClick={() => setIsMenuOpen(false)}
          className="fixed inset-0 bg-black/65 backdrop-blur-sm z-40 transition-opacity"
        />
      )}

      {/* Wysuwany lewy sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 w-64 bg-[#12151a] border-r border-[#1e2329] flex flex-col z-50 transform transition-transform duration-300 ease-out shadow-2xl ${
          isMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-12 px-4 flex items-center justify-between border-b border-[#1e2329]">
          <div className="flex items-center gap-2">
            <LineChart className="w-5 h-5 text-[#f0b90b]" />
            <span className="text-base font-bold tracking-tight text-white">
              Paper<span className="text-[#f0b90b]">Trade</span>
            </span>
          </div>
          <button
            onClick={() => setIsMenuOpen(false)}
            className="p-1.5 rounded-lg text-[#848e9c] hover:text-white hover:bg-[#1e2329] transition-colors"
            aria-label="Close navigation menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          <Link to="/" onClick={() => setIsMenuOpen(false)} className={linkClass('/')}>
            <LayoutDashboard className="w-5 h-5" />
            <span>Dashboard</span>
          </Link>
          <Link to="/portfolio" onClick={() => setIsMenuOpen(false)} className={linkClass('/portfolio')}>
            <Briefcase className="w-5 h-5" />
            <span>Portfolio</span>
          </Link>
          <Link to="/profile" onClick={() => setIsMenuOpen(false)} className={linkClass('/profile')}>
            <User className="w-5 h-5" />
            <span>Profile</span>
          </Link>
        </nav>

        <div className="p-4 border-t border-[#1e2329]">
          <Link to="/settings" onClick={() => setIsMenuOpen(false)} className={linkClass('/settings')}>
            <Settings className="w-5 h-5" />
            <span>Settings</span>
          </Link>
        </div>
      </aside>

      {/* Prawy wysuwany panel Divinum Officium */}
      <DivinumSidebar />

      {/* Główny widok */}
      <main className="flex-1 min-h-0 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}