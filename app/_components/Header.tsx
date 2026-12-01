import { LoginLink, RegisterLink } from "@kinde-oss/kinde-auth-nextjs";
import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/lib/site";

function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-slate-950/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <Image
            src="/logo-1.png"
            alt={`${siteConfig.name} — accueil`}
            width={36}
            height={36}
          />
          <span className="font-semibold text-white">{siteConfig.name}</span>
        </Link>

        <nav aria-label="Navigation principale" className="hidden items-center gap-8 md:flex">
          <a
            href="#features"
            className="text-sm text-slate-300 transition hover:text-white"
          >
            Fonctionnalités
          </a>
          <a
            href="#features"
            className="text-sm text-slate-300 transition hover:text-white"
          >
            IA Canvas
          </a>
        </nav>

        <div className="flex items-center gap-3">
          <LoginLink
            postLoginRedirectURL="/dashboard"
            className="text-sm font-medium text-slate-200 transition hover:text-white"
          >
            Connexion
          </LoginLink>
          <RegisterLink className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-500">
            Inscription
          </RegisterLink>
        </div>
      </div>
    </header>
  );
}

export default Header;