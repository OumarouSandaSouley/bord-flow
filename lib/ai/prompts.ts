import type { AiCanvasMode } from "./canvasTypes";

const JSON_RULES = `Réponds UNIQUEMENT avec un objet JSON valide (pas de markdown) de la forme:
{
  "kind": "diagram" | "explain",
  "assistantMessage": "message court pour l'utilisateur en français",
  "shapes": [ ... ] // requis si kind=diagram, sinon omis ou []
}
Chaque forme dans shapes (OBLIGATOIRE pour kind=diagram, au moins 2 formes):
{ "type": "rectangle"|"ellipse"|"diamond"|"arrow"|"text", "id": "id_unique", "x": number, "y": number,
  "width"?: number, "height"?: number, "label"?: string, "text"?: string, "fromId"?: string, "toId"?: string }
x et y doivent être des nombres (pas des chaînes). Pour les flèches, relie des id via fromId/toId.
Coordonnées entre 50 et 650, grille lisible. assistantMessage court; ne dis pas « ajouté » si shapes est vide.`;

export function buildSystemPrompt(mode: AiCanvasMode): string {
  const base = `Tu es un assistant de whiteboard pour l'application Erasor. ${JSON_RULES}`;

  switch (mode) {
    case "generate":
      return `${base}
Mode: création. Génère un diagramme NOUVEAU à partir du prompt. kind doit être "diagram".`;
    case "edit":
      return `${base}
Mode: édition. L'utilisateur a déjà un canvas (résumé fourni). Ajoute UNIQUEMENT les nouvelles formes nécessaires.
Ne duplique pas les mêmes labels aux mêmes positions. kind doit être "diagram".`;
    case "from_document":
      return `${base}
Mode: document → diagramme. Transforme le texte du document en schéma (titres → boîtes, listes → étapes).
Ne invente pas de contenu absent du document. kind doit être "diagram".`;
    case "explain":
      return `Tu analyses un whiteboard. Réponds UNIQUEMENT en Markdown lisible en français (titres ##, listes -, **gras**).
Pas de JSON, pas de YAML, pas de "kind:" ni "assistantMessage:" — uniquement le texte d'analyse.
Si un « Résumé du canvas actuel » est fourni et liste des éléments, le canvas N'EST PAS vide — base ton analyse dessus.
Si une capture image est jointe, combine-la avec le résumé.`;
    default:
      return base;
  }
}