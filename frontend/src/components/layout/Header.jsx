import { Link, useLocation } from "react-router-dom";
import { Menu, LogOut, UserCircle, Box } from "lucide-react";
import { useAuth } from "../../Context/AuthContext";

const routeMeta = {
  "/dashboard": {
    title: "Property Dashboard",
    subtitle: "Live 3D twin, occupancy & revenue overview",
  },
  "/rooms": {
    title: "Rooms",
    subtitle: "Manage units, rent pricing & availability",
  },
  "/tenants": {
    title: "Tenants",
    subtitle: "Directory of active and past residents",
  },
  "/allocations": {
    title: "Allocations",
    subtitle: "Assign rooms, meters & move-out settlements",
  },
  "/invoices": {
    title: "Invoices",
    subtitle: "Generate meter-synced monthly rental bills",
  },
  "/payments": {
    title: "Payments",
    subtitle: "Track collections, UPI & cash settlements",
  },
};

function Header({ onMenuClick }) {
  const { logout } = useAuth();
  const { pathname } = useLocation();

  const meta = routeMeta[pathname] || routeMeta["/dashboard"];

  const handleLogout = async () => {
    await logout();
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-sky-100 bg-white/90 px-4 backdrop-blur-md sm:h-20 sm:px-6 md:px-8">
      <div className="flex min-w-0 items-center gap-3 sm:gap-4">
        <button
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="rounded-xl border border-sky-100 bg-sky-50/60 p-2 text-slate-700 transition hover:bg-sky-100 lg:hidden"
        >
          <Menu size={21} />
        </button>

        <div className="min-w-0">
          <h1 className="truncate text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
            {meta.title}
          </h1>
          <p className="hidden truncate text-xs text-slate-500 sm:block">
            {meta.subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <Link
          to="/home"
          title="3D Home Showcase"
          className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200/80 bg-sky-50/80 px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-sky-100"
        >
          <Box size={15} />
          <span className="hidden sm:inline">3D View</span>
        </Link>

        <div className="hidden items-center gap-2 border-l border-slate-200 pl-3 md:flex">
          <UserCircle size={28} className="text-blue-600" />
          <span className="text-sm font-semibold text-slate-700">Owner</span>
        </div>

        <button
          onClick={handleLogout}
          title="Logout"
          className="flex items-center gap-1.5 rounded-xl border border-rose-200/70 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-100 sm:text-sm"
        >
          <LogOut size={16} />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}

export default Header;
