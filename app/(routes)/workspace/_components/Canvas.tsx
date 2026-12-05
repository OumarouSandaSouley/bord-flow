"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import {
  Excalidraw,
  MainMenu,
  WelcomeScreen,
  exportToBlob,
  MIME_TYPES,
} from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types/types";
import { FILE } from "../../dashboard/_components/FileList";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import {
  parseWhiteboard,
  sceneFromExcalidrawApi,
  serializeWhiteboardScene,
  type WhiteboardScene,
} from "./canvasScene";
import { Id } from "@/convex/_generated/dataModel";
import { aiShapesToExcalidrawElements } from "@/lib/ai/excalidrawFromAi";
import type { AiShape } from "@/lib/ai/canvasTypes";
import { getNonDeletedElements } from "@/lib/ai/sceneSummary";
import AiCanvasPanel from "./AiCanvasPanel";

export type CanvasHandle = {
  getApi: () => ExcalidrawImperativeAPI | null;
  getSceneElementsForAi: () => unknown[];
  exportPngBase64: () => Promise<string | null>;
  appendAiShapes: (shapes: AiShape[]) => number;
};

type CanvasProps = {
  onSaveTrigger: unknown;
  fileId: string;
  fileData: FILE;
  readOnly?: boolean;
};

function Canvas({
  onSaveTrigger,
  fileId,
  fileData,
  readOnly = false,
}: CanvasProps) {
  const [aiOpen, setAiOpen] = useState(false);
  const { resolvedTheme } = useTheme();
  const [themeReady, setThemeReady] = useState(false);
  useEffect(() => {
    setThemeReady(true);
  }, []);
  const updateWhiteboard = useMutation(api.files.updateWhiteboard);
  const excalidrawApiRef = useRef<ExcalidrawImperativeAPI | null>(null);
  const sceneRef = useRef<WhiteboardScene | null>(null);

  const initialScene = parseWhiteboard(fileData?.whiteboard);

  useEffect(() => {
    sceneRef.current = initialScene;
  }, [fileData?.whiteboard]);

  useEffect(() => {
    if (readOnly) return;
    onSaveTrigger && saveWhiteboard();
  }, [onSaveTrigger]);

  const saveWhiteboard = () => {
    const fromApi = sceneFromExcalidrawApi(excalidrawApiRef.current);
    const scene = fromApi ?? sceneRef.current;
    if (!scene) return;

    updateWhiteboard({
      _id: fileId as Id<"files">,
      whiteboard: serializeWhiteboardScene(scene),
    }).then(() => {
      sceneRef.current = scene;
    });
  };

  const getSceneElementsForAi = (): unknown[] => {
    const api = excalidrawApiRef.current;
    if (api) {
      const live = api.getSceneElements();
      if (live.length > 0) {
        return [...live] as unknown[];
      }
    }
    const stored = sceneRef.current?.elements;
    if (Array.isArray(stored)) {
      return getNonDeletedElements(stored);
    }
    return [];
  };

  const canvasHandle = useMemo<CanvasHandle>(
    () => ({
      getApi: () => excalidrawApiRef.current,
      getSceneElementsForAi,
      exportPngBase64: async () => {
        const api = excalidrawApiRef.current;
        if (!api) return null;
        const elements = api.getSceneElements();
        if (!elements.length) return null;
        const appState = {
          ...api.getAppState(),
          exportBackground: true,
          exportWithDarkMode: false,
        };
        const files = api.getFiles();
        try {
          const blob = await exportToBlob({
            elements,
            appState,
            files,
            mimeType: MIME_TYPES.png,
          });
          const buffer = await blob.arrayBuffer();
          const bytes = new Uint8Array(buffer);
          let binary = "";
          for (let i = 0; i < bytes.length; i++) {
            binary += String.fromCharCode(bytes[i]);
          }
          return `data:image/png;base64,${btoa(binary)}`;
        } catch {
          return null;
        }
      },
      appendAiShapes: (shapes: AiShape[]) => {
        const api = excalidrawApiRef.current;
        if (!api || !shapes.length) return 0;
        const existing = api.getSceneElements();
        const before = existing.length;
        try {
          const newElements = aiShapesToExcalidrawElements(shapes, existing);
          if (!newElements.length) return 0;
          const merged = [...existing, ...newElements];
          api.updateScene({ elements: merged });
          api.scrollToContent(newElements, { fitToContent: true });
          sceneRef.current = sceneFromExcalidrawApi(api);
          return newElements.length;
        } catch (err) {
          console.error("appendAiShapes failed", err);
          return api.getSceneElements().length - before;
        }
      },
    }),
    []
  );

  const handleRef = useRef(canvasHandle);
  handleRef.current = canvasHandle;

  const panelCanvasRef = useRef<CanvasHandle | null>(null);
  panelCanvasRef.current = handleRef.current;

  return (
    <div className="relative h-[calc(100vh-57px)]">
      {fileData && (
        <Excalidraw
          theme={themeReady && resolvedTheme === "dark" ? "dark" : "light"}
          viewModeEnabled={readOnly}
          excalidrawAPI={(api) => {
            excalidrawApiRef.current = api;
          }}
          initialData={
            initialScene
              ? {
                  elements: initialScene.elements as never[],
                  files: initialScene.files as never,
                }
              : undefined
          }
          onChange={
            readOnly
              ? undefined
              : (elements, _appState, files) => {
                  sceneRef.current = {
                    elements: [...elements],
                    files:
                      files && typeof files === "object"
                        ? files instanceof Map
                          ? Object.fromEntries(files.entries())
                          : { ...files }
                        : {},
                  };
                }
          }
          UIOptions={{
            canvasActions: {
              saveToActiveFile: false,
              loadScene: false,
              export: false,
              toggleTheme: false,
            },
          }}
        >
          {!readOnly && (
            <>
              <MainMenu>
                <MainMenu.DefaultItems.ClearCanvas />
                <MainMenu.DefaultItems.SaveAsImage />
                <MainMenu.DefaultItems.ChangeCanvasBackground />
              </MainMenu>
              <WelcomeScreen>
                <WelcomeScreen.Hints.MenuHint />
                <WelcomeScreen.Hints.MenuHint />
                <WelcomeScreen.Hints.ToolbarHint />
                <WelcomeScreen.Center>
                  <WelcomeScreen.Center.MenuItemHelp />
                </WelcomeScreen.Center>
              </WelcomeScreen>
            </>
          )}
        </Excalidraw>
      )}

      {!readOnly && !aiOpen && (
        <Button
          type="button"
          onClick={() => setAiOpen(true)}
          className="absolute right-4 bottom-6 z-[55] h-12 w-12 rounded-full bg-violet-600 p-0 shadow-lg hover:bg-violet-700"
          aria-label="Ouvrir l'assistant IA"
        >
          <Sparkles className="h-5 w-5 text-white mx-auto" />
        </Button>
      )}

      {!readOnly && aiOpen && (
        <AiCanvasPanel
          open={aiOpen}
          onClose={() => setAiOpen(false)}
          canvasRef={panelCanvasRef}
          documentRaw={fileData?.document}
        />
      )}
    </div>
  );
}

export default Canvas;