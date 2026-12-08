import Link from "next/link";

const Header = () => {
  return (
    <header className="sticky top-0 z-20 border-b border-[var(--line)] bg-[rgba(10,10,11,0.8)] backdrop-blur">
      <div className="mx-auto max-w-6xl px-6 py-4 flex items-center justify-between">
        <Link
          href="/"
          className="font-display font-semibold text-[26px] leading-none tracking-[-0.02em]"
        >
          Deep
        </Link>
        <Link href="#contacto" className="btn btn-primary">
          Contáctanos
        </Link>
      </div>
    </header>
  );
};

export default Header;
