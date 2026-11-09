// Загружает инструменты из src/tools/<id>/ в базу:
//  - tool.json (описание без текста) -> site_objects (поле manifest и настройки);
//  - texts.<язык>.json (тексты по языкам: id и текст) -> tool_texts.
// Повторный запуск обновляет строки. Каждый тул — внутренний обязательный плагин с JSON-описанием.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { db } from "../src/db";
import { siteObjects, toolTexts } from "../src/db/schema";

type Manifest = {
  id: string;
  version: string;
  texts: string;
  label: string;
  layer: "core" | "extension";
  kind: string;
  icon: string;
  requirements: Record<string, boolean | string | number>;
  placement: { zone: string; edge?: "left" | "right" | null; allowedEdges?: string[]; defaultVisible: boolean };
  action: { type: string; href?: string; side?: string; view?: string; items?: string[] };
  pages: "all" | string[];
};

type LocaleFile = { tool: string; language: string; items: { id: string; text: string }[] };

const root = join(process.cwd(), "src", "tools");
let tools = 0;
let texts = 0;

async function main() {
  for (const folder of readdirSync(root, { withFileTypes: true }).filter((entry) => entry.isDirectory())) {
    const dir = join(root, folder.name);
    const file = join(dir, "tool.json");
    if (!existsSync(file)) continue;
    const m = JSON.parse(readFileSync(file, "utf-8")) as Manifest;
    if (m.id !== folder.name) throw new Error(`${file}: id "${m.id}" не совпадает с папкой`);

    const defaults = {
      zone: m.placement.zone,
      edge: m.placement.edge ?? null,
      defaultVisible: m.placement.defaultVisible,
      allowedEdges: m.placement.allowedEdges ?? [],
      action: m.action,
    };
    const row = {
      mode: m.kind === "behavioral" ? "behavioral" : "user",
      kind: m.kind,
      layer: m.layer,
      source: "tool",
      textId: m.label,
      icon: m.icon,
      defaults,
      rules: m.requirements,
      manifest: m as unknown as Record<string, unknown>,
    };
    await db
      .insert(siteObjects)
      .values({ id: m.id, ...row })
      .onConflictDoUpdate({ target: siteObjects.id, set: { ...row, updatedAt: new Date() } });
    tools += 1;

    // Тексты по языкам: каждый файл texts.<язык>.json — отдельная строка в tool_texts.
    for (const name of readdirSync(dir).filter((f) => /^texts\..+\.json$/.test(f))) {
      const data = JSON.parse(readFileSync(join(dir, name), "utf-8")) as LocaleFile;
      if (data.tool !== m.texts) throw new Error(`${name}: tool "${data.tool}" не совпадает с "${m.texts}"`);
      await db
        .insert(toolTexts)
        .values({ toolId: m.texts, locale: data.language, items: data.items })
        .onConflictDoUpdate({
          target: [toolTexts.toolId, toolTexts.locale],
          set: { items: data.items, updatedAt: new Date() },
        });
      texts += 1;
    }
  }
  console.log(`инструментов: ${tools}, текстовых наборов: ${texts}`);
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
