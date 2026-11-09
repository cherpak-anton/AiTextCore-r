import { TOOLS } from "@/tools";
import type { ToolMeta, ToolZone } from "@/tools/types";

// Состояние клиента для правил показа. Вычисляется на сервере (SiteFrame) и передаётся в окно.
export type ClientState = {
  signedIn: boolean;
  // Титульная страница: там гостю вход не показывается.
  isLanding: boolean;
  email: string | null;
  // Есть ли у клиента личный кабинет.
  hasCabinet: boolean;
  // Подключён ли собственный ИИ. Пока не хранится, поэтому всегда false.
  ownAiConnected: boolean;
};

// Постоянные инструменты окна, которые стоят в шапке.
const HEADER_ZONES: ToolZone[] = ["start", "end"];

// Переключатели панелей — структура окна, в шапке инструментов не участвуют.
const STRUCTURAL = new Set(["hide-left", "hide-right"]);

// Условия показа из реестра (поле visibleWhen). Условие, которого здесь нет, не выполнено:
// инструмент не показывается, пока его условие не описано.
const CONDITIONS: Record<string, (state: ClientState) => boolean> = {
  "guest-not-landing": (state) => !state.signedIn && !state.isLanding,
  "signed-in": (state) => state.signedIn,
  "signed-in-with-cabinet": (state) => state.signedIn && state.hasCabinet,
  "own-ai-connected": (state) => state.ownAiConnected,
};

export function conditionHolds(condition: string | undefined, state: ClientState): boolean {
  if (!condition) return true;
  return CONDITIONS[condition]?.(state) ?? false;
}

function onPage(tool: ToolMeta, pageKey: string): boolean {
  return tool.pages === "all" || tool.pages.includes(pageKey);
}

// Видно ли инструмент сейчас. Поведенческий — только по правилам, клиент его не скрывает.
// Остальные — по правилам и по выбору пользователя (overrides), а без выбора — по умолчанию из реестра.
export function toolShown(
  tool: ToolMeta,
  pageKey: string,
  overrides: Record<string, boolean>,
  state: ClientState,
): boolean {
  if (STRUCTURAL.has(tool.id)) return false;
  if (!onPage(tool, pageKey)) return false;
  if (!conditionHolds(tool.visibleWhen, state)) return false;
  if (tool.kind === "behavioral") return true;
  return overrides[tool.id] ?? tool.defaultVisible;
}

// Порядок у края: инструменты с краем "left" идут первыми, "right" — последними, остальные — между ними,
// внутри каждой группы — в порядке реестра (sort стабильный).
function edgeRank(tool: ToolMeta): number {
  if (tool.edge === "left") return 0;
  if (tool.edge === "right") return 2;
  return 1;
}

// Инструменты зоны шапки в порядке реестра, с учётом краёв.
export function headerTools(
  zone: ToolZone,
  pageKey: string,
  overrides: Record<string, boolean>,
  state: ClientState,
): ToolMeta[] {
  return TOOLS.filter((tool) => tool.zone === zone && toolShown(tool, pageKey, overrides, state)).sort(
    (a, b) => edgeRank(a) - edgeRank(b),
  );
}

// Инструменты шапки, которые пользователь может включить и выключить в настройках на этой странице.
// Поведенческие сюда не входят: их показывает система по правилам.
export function userToolCatalog(pageKey: string, state: ClientState) {
  return TOOLS.filter(
    (tool) =>
      HEADER_ZONES.includes(tool.zone) &&
      tool.kind !== "behavioral" &&
      !STRUCTURAL.has(tool.id) &&
      onPage(tool, pageKey) &&
      conditionHolds(tool.visibleWhen, state),
  ).map((tool) => ({ id: tool.id, textId: tool.textId, defaultVisible: tool.defaultVisible }));
}

// Вид правой панели показываем, если его инструмент виден на странице по правилам (гостю — не чат и не чтение).
// Виды без инструмента — всегда.
export function viewAllowed(view: string, pageKey: string, state: ClientState): boolean {
  const tools = TOOLS.filter((tool) => tool.action.type === "view" && tool.action.view === view);
  if (tools.length === 0) return true;
  return tools.some((tool) => onPage(tool, pageKey) && conditionHolds(tool.visibleWhen, state));
}
