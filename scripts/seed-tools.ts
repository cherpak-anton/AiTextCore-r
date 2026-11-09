// Загружает описания инструментов из src/tools/<id>/tool.json в таблицу site_objects.
// Каждый тул — внутренний обязательный плагин с JSON-описанием. Повторный запуск обновляет строки.
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { db } from "../src/db";
import { siteObjects } from "../src/db/schema";

type Manifest = {
  id: string;
  version: string;
  name: { textId: string };
  description: string;
  layer: "core" | "extension";
  kind: string;
  icon: string;
  requirements: Record<string, boolean | string | number>;
  conditions: string;
  placement: { zone: string; edge?: "left" | "right" | null; allowedEdges?: string[]; defaultVisible: boolean };
  action: { type: string; href?: string; side?: string; view?: string; items?: string[] };
  pages: "all" | string[];
};

const root = join(process.cwd(), "src", "tools");
const folders = readdirSync(root, { withFileTypes: true }).filter((entry) => entry.isDirectory());
let count = 0;

async function main() {
  for (const folder of folders) {
    const file = join(root, folder.name, "tool.json");
    if (!existsSync(file)) continue;
    const m = JSON.parse(readFileSync(file, "utf-8")) as Manifest;
    if (m.id !== folder.name) throw new Error(`${file}: id "${m.id}" не совпадает с папкой`);
    await db
      .insert(siteObjects)
      .values({
        id: m.id,
        mode: m.kind === "behavioral" ? "behavioral" : "user",
        kind: m.kind,
        layer: m.layer,
        source: "tool",
        textId: m.name.textId,
        icon: m.icon,
        defaults: { zone: m.placement.zone, edge: m.placement.edge ?? null, defaultVisible: m.placement.defaultVisible, allowedEdges: m.placement.allowedEdges ?? [], action: m.action },
        rules: m.requirements,
        manifest: m as unknown as Record<string, unknown>,
      })
      .onConflictDoUpdate({
        target: siteObjects.id,
        set: {
          mode: m.kind === "behavioral" ? "behavioral" : "user",
          kind: m.kind,
          layer: m.layer,
          textId: m.name.textId,
          icon: m.icon,
          defaults: { zone: m.placement.zone, edge: m.placement.edge ?? null, defaultVisible: m.placement.defaultVisible, allowedEdges: m.placement.allowedEdges ?? [], action: m.action },
          rules: m.requirements,
          manifest: m as unknown as Record<string, unknown>,
          updatedAt: new Date(),
        },
      });
    count += 1;
  }
  console.log(`инструментов загружено: ${count}`);
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
