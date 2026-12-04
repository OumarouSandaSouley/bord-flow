import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { editorjsToPlainText, truncateText } from "@/lib/ai/editorjsToPlainText";
import { normalizeAiShapes } from "@/lib/ai/normalizeAiShapes";
import { summarizeSceneElements } from "@/lib/ai/sceneSummary";
import { parseWhiteboard } from "@/app/(routes)/workspace/_components/canvasScene";
import { applyCanvasEdit, type CanvasEdit } from "./canvasElements";
import { applyDocumentEdit, type McpDocBlock } from "./editorjs";
import { siteUrl } from "./oauth";
import {
  createFile,
  createTeam,
  getFile,
  listFiles,
  listTeams,
  mcpErrorMessage,
  setDocument,
  setWhiteboard,
  updateFile,
} from "./store";

const blockSchema = z.object({
  type: z.enum(["header", "paragraph", "list", "checklist", "warning"]),
  text: z.string().optional(),
  level: z.number().optional(),
  items: z.array(z.string()).optional(),
  style: z.enum(["ordered", "unordered"]).optional(),
  title: z.string().optional(),
});

const shapeSchema = z.object({
  type: z.string(),
  id: z.string().optional(),
  x: z.number().optional(),
  y: z.number().optional(),
  width: z.number().optional(),
  height: z.number().optional(),
  label: z.string().optional(),
  text: z.string().optional(),
  fromId: z.string().optional(),
  toId: z.string().optional(),
});

const patchSchema = z.object({
  id: z.string(),
  label: z.string().optional(),
  text: z.string().optional(),
  x: z.number().optional(),
  y: z.number().optional(),
});

function ok(value: unknown) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }],
  };
}

function fail(error: unknown) {
  return {
    isError: true as const,
    content: [{ type: "text" as const, text: mcpErrorMessage(error) }],
  };
}

function shapesFromInput(raw: z.infer<typeof shapeSchema>[]) {
  if (raw.length > 80) throw new Error("80 formes maximum");
  const prepared = raw.map((shape, index) => ({
    ...shape,
    id: shape.id?.trim() || `shape-${index + 1}`,
    x: shape.x ?? 0,
    y: shape.y ?? 0,
  }));
  const shapes = normalizeAiShapes(prepared);
  if (shapes.length !== prepared.length) {
    throw new Error(
      "Forme invalide. Types acceptés : rectangle, ellipse, diamond, arrow, text"
    );
  }
  return shapes;
}

export function registerBoardflowTools(server: McpServer, email: string) {
  server.registerTool(
    "list_teams",
    {
      description:
        "Liste les équipes créées par l'utilisateur connecté. À appeler avant de créer un fichier.",
    },
    async () => {
      try {
        return ok({ teams: await listTeams(email) });
      } catch (error) {
        return fail(error);
      }
    }
  );

  server.registerTool(
    "list_files",
    {
      description:
        "Liste les fichiers d'une équipe (id, nom, archive, public), sans leur contenu.",
      inputSchema: z.object({ teamId: z.string() }),
    },
    async ({ teamId }) => {
      try {
        return ok({ files: await listFiles(email, teamId) });
      } catch (error) {
        return fail(error);
      }
    }
  );

  server.registerTool(
    "get_file",
    {
      description:
        "Lit un fichier : texte du document et résumé du canvas (sans images). Les ids du résumé servent à patch ou delete.",
      inputSchema: z.object({ fileId: z.string() }),
    },
    async ({ fileId }) => {
      try {
        const file = await getFile(email, fileId);
        const scene = parseWhiteboard(file.whiteboard);
        return ok({
          id: file.id,
          fileName: file.fileName,
          teamId: file.teamId,
          archive: file.archive,
          isPublic: file.isPublic,
          documentText: truncateText(editorjsToPlainText(file.document)),
          canvasSummary: summarizeSceneElements(scene?.elements ?? []),
        });
      } catch (error) {
        return fail(error);
      }
    }
  );

  server.registerTool(
    "create_team",
    {
      description: "Crée une équipe appartenant à l'utilisateur connecté.",
      inputSchema: z.object({ teamName: z.string() }),
    },
    async ({ teamName }) => {
      try {
        return ok(await createTeam(email, teamName));
      } catch (error) {
        return fail(error);
      }
    }
  );

  server.registerTool(
    "create_file",
    {
      description:
        "Crée un fichier vide (document et canvas) dans une équipe possédée par l'utilisateur.",
      inputSchema: z.object({
        teamId: z.string(),
        fileName: z.string(),
      }),
    },
    async ({ teamId, fileName }) => {
      try {
        const created = await createFile(email, teamId, fileName);
        return ok({
          ...created,
          workspaceUrl: `${siteUrl()}/workspace/${created.id}`,
        });
      } catch (error) {
        return fail(error);
      }
    }
  );

  server.registerTool(
    "update_file",
    {
      description:
        "Renomme un fichier, l'archive ou le désarchive, ou change son partage public.",
      inputSchema: z.object({
        fileId: z.string(),
        fileName: z.string().optional(),
        archive: z.boolean().optional(),
        isPublic: z.boolean().optional(),
      }),
    },
    async ({ fileId, fileName, archive, isPublic }) => {
      try {
        if (fileName === undefined && archive === undefined && isPublic === undefined) {
          throw new Error("Indique fileName, archive ou isPublic");
        }
        return ok(await updateFile(email, { fileId, fileName, archive, isPublic }));
      } catch (error) {
        return fail(error);
      }
    }
  );

  server.registerTool(
    "write_document",
    {
      description:
        "Remplace ou ajoute des blocs Editor.js : header (level 1-6), paragraph, list (style ordered ou unordered, items), checklist (items), warning (title, text).",
      inputSchema: z.object({
        fileId: z.string(),
        mode: z.enum(["replace", "append"]),
        blocks: z.array(blockSchema),
      }),
    },
    async ({ fileId, mode, blocks }) => {
      try {
        if (blocks.length > 100) throw new Error("100 blocs maximum");
        const current = await getFile(email, fileId);
        const document = applyDocumentEdit(
          current.document,
          mode,
          blocks as McpDocBlock[]
        );
        await setDocument(email, fileId, document);
        return ok({
          id: fileId,
          mode,
          documentText: truncateText(editorjsToPlainText(document)),
        });
      } catch (error) {
        return fail(error);
      }
    }
  );

  server.registerTool(
    "edit_canvas",
    {
      description:
        "Modifie le whiteboard. replace ou append : formes rectangle, ellipse, diamond, arrow, text (x, y, width, height, label ou text). Une flèche a fromId et toId, ou aucun des deux. patch : label, text, x, y par id. delete : deleteIds. Les images collées sont conservées. Déplacer une forme ne déplace pas ses flèches.",
      inputSchema: z.object({
        fileId: z.string(),
        mode: z.enum(["replace", "append", "patch", "delete"]),
        shapes: z.array(shapeSchema).optional(),
        updates: z.array(patchSchema).optional(),
        deleteIds: z.array(z.string()).optional(),
      }),
    },
    async ({ fileId, mode, shapes, updates, deleteIds }) => {
      try {
        const current = await getFile(email, fileId);
        let edit: CanvasEdit;
        if (mode === "replace" || mode === "append") {
          edit = { mode, shapes: shapesFromInput(shapes ?? []) };
        } else if (mode === "patch") {
          edit = { mode, updates: updates ?? [] };
        } else {
          edit = { mode, deleteIds: deleteIds ?? [] };
        }
        const result = applyCanvasEdit(current.whiteboard, edit);
        await setWhiteboard(email, fileId, result.whiteboard);
        return ok({ id: fileId, mode, canvasSummary: result.summary });
      } catch (error) {
        return fail(error);
      }
    }
  );
}
