import { siteConfig } from "@/lib/site";

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-white/10 px-4 py-10 text-center text-sm text-slate-500">
      <p>
        © {year} {siteConfig.name}. Document · Canvas · IA.
      </p>
    </footer>
  );
}