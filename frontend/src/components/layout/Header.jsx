import { Menu, Bell, LogOut, UserCircle } from "lucide-react";
import { useAuth } from "../../Context/AuthContext";

function Header({ onMenuClick }) {
  const { logout } = useAuth();
  const handleLogout = async () => {
    await logout();
  };

  return (
    <header className="flex h-20 items-center justify-between border-b border-slate-200 bg-white px-5 md:px-8">
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        >
          <Menu size={23} />
        </button>

        <div>
          <h1 className="text-lg font-bold text-slate-800">
            Property Dashboard
          </h1>
          <p className="hidden text-xs text-slate-500 sm:block">
            Manage your property efficiently
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button className="relative rounded-full p-2 text-slate-600 hover:bg-slate-100">
          <Bell size={21} />
        </button>

        <div className="hidden items-center gap-2 border-l border-slate-200 pl-4 sm:flex">
          <UserCircle size={30} className="text-blue-600" />
          <span className="text-sm font-medium text-slate-700">
            Property Owner
          </span>
        </div>

        <button
          onClick={handleLogout}
          title="Logout"
          className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-100"
        >
          <LogOut size={17} />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}

export default Header;
