import { Link, NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  DoorOpen,
  Users,
  ClipboardList,
  FileText,
  CreditCard,
  Building2,
  X,
  Box,
} from "lucide-react";

const navigation = [
  { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { name: "Rooms", path: "/rooms", icon: DoorOpen },
  { name: "Tenants", path: "/tenants", icon: Users },
  { name: "Allocations", path: "/allocations", icon: ClipboardList },
  { name: "Invoices", path: "/invoices", icon: FileText },
  { name: "Payments", path: "/payments", icon: CreditCard },
];

function Sidebar({ open, onClose }) {
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-gradient-to-b from-[#081736] via-[#0D234F] to-[#102B5C] text-white shadow-2xl transition-transform duration-300 lg:static lg:translate-x-0 lg:shadow-none ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5 sm:h-20 sm:px-6">
          <Link to="/dashboard" onClick={onClose} className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 shadow-lg shadow-blue-500/30">
              <Building2 size={21} />
            </div>

            <div>
              <span className="block text-lg font-extrabold tracking-tight">
                RentFlow
              </span>
              <span className="block text-[10px] font-medium uppercase tracking-wider text-sky-300/80">
                Smart Property
              </span>
            </div>
          </Link>

          <button
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-sky-200 hover:bg-white/10 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-6">
          <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-sky-300/75">
            Main Menu
          </p>

          <nav className="space-y-1.5">
            {navigation.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all ${
                      isActive
                        ? "bg-gradient-to-r from-blue-600 to-sky-500 text-white shadow-lg shadow-blue-600/30"
                        : "text-sky-100/80 hover:bg-white/10 hover:text-white"
                    }`
                  }
                >
                  <Icon size={19} />
                  {item.name}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-white/10 p-4">
          <Link
            to="/home"
            onClick={onClose}
            className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/10 p-3.5 transition hover:bg-white/15"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cyan-400/20 text-cyan-300">
              <Box size={18} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                3D Home Showcase
              </p>
              <p className="truncate text-[11px] text-sky-200/80">
                View public 3D tour
              </p>
            </div>
          </Link>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
