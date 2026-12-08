function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white px-6 py-4 text-center text-xs text-slate-500">
      © {new Date().getFullYear()} RentFlow. All rights reserved.
    </footer>
  );
}

export default Footer;