import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { clientSettings, sitePages, siteObjects, toolTexts } from "@/db/schema";
import {
  type ClientState,
  type ObjectDefaults,
  type ObjectRules,
  type SavedSettings,
  type ShellObject,
  type ShellPage,
  flagsOf,
  requirementsMet,
} from "@/lib/shell-rules";

// Загрузка оболочки для страницы (REQUIREMENTS 5.21–5.22). Сервер подгружает только объекты страницы,
// чьи требования выполнены для клиента: объект, которому нельзя (например, вход не выполнен),
// не загружается вовсе. Вложенные объекты и пункты меню подгружаются от уже разрешённых.
export async function loadShell(
  path: string,
  userId: string | null,
  state: ClientState,
  locale: string,
): Promise<{ page: ShellPage | null; objects: ShellObject[]; saved: SavedSettings | null }> {
  const [pageRow] = await db.select().from(sitePages).where(eq(sitePages.path, path));
  const page: ShellPage | null = pageRow
    ? { path: pageRow.path, name: pageRow.name, objects: pageRow.objects, defaults: pageRow.defaults as Record<string, unknown> }
    : null;
  const flags = flagsOf(state, path);

  const objects: ShellObject[] = [];
  const loaded = new Set<string>();
  // Корневые объекты страницы: только те, чьи требования выполнены.
  let frontier: string[] = [];
  if (page && page.objects.length > 0) {
    const rows = await db.select().from(siteObjects).where(inArray(siteObjects.id, page.objects));
    for (const row of rows) {
      if (!requirementsMet(row.rules as ObjectRules, flags)) continue;
      frontier.push(row.id);
      objects.push(toShellObject(row));
      loaded.add(row.id);
    }
  }

  // От разрешённых объектов — вложенные и пункты меню.
  while (frontier.length > 0) {
    const current = frontier;
    frontier = [];
    const parents = objects.filter((object) => current.includes(object.id));
    const references = parents.flatMap((object) => [
      ...(object.defaults.children ?? []),
      ...(object.defaults.action?.items ?? []),
    ]);
    const missing = [...new Set(references)].filter((id) => !loaded.has(id));
    if (missing.length === 0) break;
    const rows = await db.select().from(siteObjects).where(inArray(siteObjects.id, missing));
    for (const row of rows) {
      loaded.add(row.id);
      objects.push(toShellObject(row));
      frontier.push(row.id);
    }
  }

  let saved: SavedSettings | null = null;
  if (userId) {
    const [row] = await db
      .select()
      .from(clientSettings)
      .where(and(eq(clientSettings.userId, userId), eq(clientSettings.path, path)));
    saved = (row?.settings as SavedSettings | undefined) ?? null;
  }

  // Тексты тулов для языка страницы: строка tool_texts на пару «тул + язык».
  for (const object of objects) {
    const toolId = object.manifest?.texts;
    if (typeof toolId !== "string") continue;
    const [row] = await db
      .select()
      .from(toolTexts)
      .where(and(eq(toolTexts.toolId, toolId), eq(toolTexts.locale, locale)));
    object.texts = Object.fromEntries((row?.items ?? []).map((item) => [item.id, item.text]));
  }

  return { page, objects, saved };
}

function toShellObject(row: typeof siteObjects.$inferSelect): ShellObject {
  return {
    id: row.id,
    mode: row.mode as ShellObject["mode"],
    layer: row.layer as ShellObject["layer"],
    kind: row.kind,
    textId: row.textId,
    icon: row.icon,
    defaults: row.defaults as ObjectDefaults,
    rules: row.rules as ObjectRules,
    manifest: row.manifest as Record<string, unknown>,
  };
}
