import { Brain, FileText, Pencil, Share2 } from "lucide-react";

const items = [
  {
    icon: FileText,
    title: "Document structuré",
    description:
      "Rédigez notes et specs avec un éditeur de blocs : titres, listes et checklists.",
  },
  {
    icon: Pencil,
    title: "Canvas illimité",
    description:
      "Whiteboard Excalidraw intégré pour schémas, wireframes et brainstorming.",
  },
  {
    icon: Brain,
    title: "IA sur le canvas",
    description:
      "Générez flowcharts, mind maps et analyses du schéma en quelques secondes.",
  },
  {
    icon: Share2,
    title: "Partage public",
    description:
      "Activez un lien lecture seule pour document et canvas sans compte invité.",
  },
];

export function Features() {
  return (
    <section
      id="features"
      className="border-t border-white/10 bg-slate-950 px-4 py-20"
    >
      <div className="mx-auto max-w-6xl">
        <h2 className="text-center text-2xl font-bold text-white sm:text-3xl">
          Tout pour documenter et visualiser
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-slate-400">
          Un workspace par fichier : basculez entre document et canvas, sauvegardez
          et collaborez au sein de votre équipe.
        </p>
        <ul className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {items.map(({ icon: Icon, title, description }) => (
            <li
              key={title}
              className="rounded-2xl border border-white/10 bg-slate-900/50 p-6"
            >
              <div className="mb-4 inline-flex rounded-lg bg-violet-500/15 p-2 text-violet-400">
                <Icon className="h-6 w-6" aria-hidden />
              </div>
              <h3 className="font-semibold text-white">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                {description}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}