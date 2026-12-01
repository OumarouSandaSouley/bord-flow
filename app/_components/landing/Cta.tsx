import { LoginLink, RegisterLink } from "@kinde-oss/kinde-auth-nextjs";

export function Cta() {
  return (
    <section className="px-4 py-20">
      <div className="mx-auto max-w-3xl rounded-2xl border border-violet-500/30 bg-gradient-to-br from-violet-950/80 to-slate-900 px-6 py-12 text-center sm:px-12">
        <h2 className="text-2xl font-bold text-white sm:text-3xl">
          Passez de l&apos;idée au schéma en minutes
        </h2>
        <p className="mt-3 text-slate-300">
          Inscription gratuite — créez votre équipe et vos premiers fichiers dès
          aujourd&apos;hui.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <RegisterLink className="inline-block rounded-lg bg-violet-600 px-8 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-violet-500">
            Créer un compte
          </RegisterLink>
          <LoginLink
            postLoginRedirectURL="/dashboard"
            className="inline-block rounded-lg border border-white/20 bg-white/5 px-8 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            Se connecter
          </LoginLink>
        </div>
      </div>
    </section>
  );
}