export const siteConfig = {
  name: "Boardflow",
  tagline: "Document et whiteboard pour équipes",
  description:
    "Créez des documents, dessinez sur un canvas Excalidraw et générez des diagrammes avec l'IA. Partage en lecture seule, équipes et fichiers en un seul espace.",
  url:
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    "http://localhost:3000",
  locale: "fr_FR",
  keywords: [
    "whiteboard",
    "diagramme",
    "canvas collaboratif",
    "Excalidraw",
    "documentation technique",
    "mind map",
    "IA diagramme",
  ],
};