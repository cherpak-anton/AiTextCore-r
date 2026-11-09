// Заполняет таблицы site_pages и site_objects из реестра инструментов (src/tools).
// Повторный запуск обновляет строки, дубликатов не создаёт.
// Списки объектов на страницах пустые: их задаёт владелец проекта.
import { db } from "../src/db";
import { sitePages, siteObjects } from "../src/db/schema";
import { TOOLS } from "../src/tools";
import type { ToolMeta } from "../src/tools/types";

// Список объектов страницы задаёт страница. Библиотека: шапка и меню, как на старом сайте.
// Требования каждого объекта — в его rules (login_required, guest_only, признаки состояния).
const PAGES = [
  { path: "/", name: "Титульная", objects: [] as string[] },
  {
    path: "/library",
    name: "Библиотека",
    objects: [
      "brand", "project", "search", "library", "menu", "discussion", "reader", "ai", "settings",
      "language", "notifications", "user", "help", "login",
    ],
  },
  { path: "/template/book", name: "Шаблон книги", objects: [] as string[] },
];

// Внутренние обязательные объекты (слой core). Предложено владельцу проекта, набор можно поменять здесь.
const CORE_IDS = new Set(["brand", "search", "library", "menu", "language", "login", "user", "help", "settings"]);

// Вид по REQUIREMENTS 5.10: поведенческие — система по правилам; постоянные — клиент включает сам;
// страничные, меню и окна — на странице по её списку.
function modeOf(tool: ToolMeta): string {
  if (tool.kind === "behavioral") return "behavioral";
  if (tool.kind === "permanent") return "user";
  return "template";
}

// Требования объекта (поле rules): признаки состояния сайта, которые должны выполняться до подгрузки.
// Вход — login_required / guest_only; признаки из реестра переводятся в признаки состояния.
function rulesOf(tool: ToolMeta): Record<string, boolean> {
  if (tool.id === "ai") return { login_required: true };
  switch (tool.visibleWhen) {
    case undefined:
      return {};
    case "guest-not-landing":
      return { guest_only: true, not_landing: true };
    case "signed-in":
      return { login_required: true };
    case "signed-in-with-cabinet":
      return { login_required: true, has_cabinet: true };
    default:
      return { [tool.visibleWhen.replace(/-/g, "_")]: true };
  }
}

// Настройки по умолчанию: видимость, зона, край, варианты, действие.
function defaultsOf(tool: ToolMeta) {
  return {
    defaultVisible: tool.defaultVisible,
    zone: tool.zone,
    edge: tool.edge ?? null,
    allowedEdges: tool.allowedEdges ?? [],
    displayAs: tool.displayAs ?? "icon",
    variant: tool.id === "project" ? "pill" : "icon",
    action: tool.action,
  };
}

async function main() {
  for (const page of PAGES) {
    await db
      .insert(sitePages)
      .values({ path: page.path, name: page.name, objects: page.objects })
      .onConflictDoUpdate({
        target: sitePages.path,
        set: { name: page.name, objects: page.objects, updatedAt: new Date() },
      });
  }

  for (const tool of TOOLS) {
    const row = {
      id: tool.id,
      mode: modeOf(tool),
      kind: tool.kind,
      source: "registry",
      layer: CORE_IDS.has(tool.id) ? "core" : "extension",
      textId: tool.textId,
      icon: tool.icon,
      defaults: defaultsOf(tool),
      rules: rulesOf(tool),
    };
    await db
      .insert(siteObjects)
      .values(row)
      .onConflictDoUpdate({
        target: siteObjects.id,
        set: {
          mode: row.mode,
          kind: row.kind,
          layer: row.layer,
          textId: row.textId,
          icon: row.icon,
          defaults: row.defaults,
          rules: row.rules,
          updatedAt: new Date(),
        },
      });
  }

  console.log(`страниц: ${PAGES.length}, объектов: ${TOOLS.length}`);
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
