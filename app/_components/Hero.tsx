import { LoginLink, RegisterLink } from "@kinde-oss/kinde-auth-nextjs";
import Image from "next/image";

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-violet-900/40 via-slate-950 to-slate-950"
        aria-hidden
      />
      <div className="relative mx-auto flex max-w-6xl flex-col items-center px-4 pb-24 pt-12 text-center lg:pt-20">
        <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/10 px-4 py-1.5 text-xs font-medium text-violet-200">
          Nouveau · Assistant IA sur le canvas
        </p>

        <h1 className="max-w-4xl text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
          Documents &{" "}
          <span className="bg-gradient-to-r from-sky-400 to-violet-400 bg-clip-text text-transparent">
            diagrammes
          </span>{" "}
          pour vos projets
        </h1>

        <p className="mt-6 max-w-2xl text-lg text-slate-300 sm:text-xl">
          {`Rédigez, dessinez sur Excalidraw et laissez l'IA enrichir vos schémas — au même endroit, pour votre équipe.`}
        </p>

        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <RegisterLink className="rounded-lg bg-white px-8 py-3.5 text-sm font-semibold text-slate-900 shadow transition hover:bg-slate-100">
            Commencer gratuitement
          </RegisterLink>
          <LoginLink
            postLoginRedirectURL="/dashboard"
            className="rounded-lg border border-white/25 px-8 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            J&apos;ai déjà un compte
          </LoginLink>
          <a
            href="#features"
            className="rounded-lg px-8 py-3.5 text-sm font-medium text-slate-400 transition hover:text-white"
          >
            Voir les fonctionnalités
          </a>
        </div>

        <div className="mt-16 w-full max-w-4xl overflow-hidden rounded-xl border border-white/10 bg-slate-900/80 shadow-2xl shadow-violet-950/50">
          <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3 text-left text-xs text-slate-500">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
            <span className="ml-2">workspace — roadmap Q4</span>
          </div>
          <Image
            src="/logo-1.png"
            alt="Aperçu de l'espace de travail document et canvas"
            width={800}
            height={400}
            className="h-auto w-full object-contain p-8 opacity-90"
            priority
          />
        </div>
      </div>
    </section>
  );
}

export default Hero;