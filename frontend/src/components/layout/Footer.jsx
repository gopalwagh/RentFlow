function Footer() {
  return (
    <footer className="hidden border-t border-sky-100 bg-white/80 px-6 py-4 text-center text-xs text-slate-500 lg:block">
      © {new Date().getFullYear()} RentFlow. Smart Rental Management.
    </footer>
  );
}

export default Footer;
