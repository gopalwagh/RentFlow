import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  DoorOpen,
  Users,
  ClipboardList,
  FileText,
  CreditCard,
  Wallet,
  LogOut,
  Building2,
  X,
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
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-[#102B5C] text-white transition-transform duration-300 lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-20 items-center justify-between border-b border-white/10 px-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-500 p-2">
              <Building2 size={23} />
            </div>

            <span className="text-xl font-bold tracking-wide">
              RentFlow
            </span>
          </div>

          <button onClick={onClose} className="lg:hidden">
            <X size={22} />
          </button>
        </div>

        <div className="px-5 py-6">
          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-blue-300">
            Main Menu
          </p>

          <nav className="space-y-2">
            {navigation.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                      isActive
                        ? "bg-blue-600 text-white shadow-lg"
                        : "text-blue-100 hover:bg-white/10"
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

        <div className="mt-auto border-t border-white/10 p-5">
          <div className="rounded-xl bg-white/10 p-4">
            <p className="text-sm font-semibold">RentFlow</p>
            <p className="mt-1 text-xs text-blue-200">
              Property Management
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;