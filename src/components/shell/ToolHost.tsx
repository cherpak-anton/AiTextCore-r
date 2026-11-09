"use client";

import type { ReactNode } from "react";
import Button from "@mui/material/Button";
import { useVar } from "@/components/shell/WindowStore";
import { UserMenu } from "@/components/shell/UserMenu";
import { LanguageSwitcher } from "@/components/site/LanguageSwitcher";
import { ViewButton } from "@/components/site/PanelState";
import { SearchField } from "@/components/site/SearchField";
import { ToolButton } from "@/components/site/Tool";
import { PILL } from "@/components/site/toolStyles";
import type { Locale } from "@/lib/locale";
import type { ToolMeta, ToolZone } from "@/tools/types";
import { type ClientState, headerTools } from "@/tools/visibility";
import { TOOLS_BY_ID } from "@/tools";
import { ToolMenu } from "@/components/shell/ToolMenu";

// Инструменты, у которых подпись берётся из базы по textId, а не из значка в реестре (вход).
const LABELLED = new Set(["login"]);

// Как инструмент выглядит. Особые инструменты — свой компонент, остальные — по метаданным реестра.
function renderTool(tool: ToolMeta, locale: Locale, readyLocales: string[], state: ClientState): ReactNode {
  switch (tool.id) {
    case "brand":
      return <ToolButton key={tool.id} tool={{ id: tool.id, textId: tool.textId, icon: tool.icon, href: "/", variant: "brand" }} />;
    case "search":
      return <SearchField key={tool.id} />;
    case "language":
      return <LanguageSwitcher key={tool.id} current={locale} ready={readyLocales} />;
    case "user":
      return <UserMenu key={tool.id} email={state.email} />;
  }

  if (tool.action.type === "menu") {
    const items = tool.action.items.map((id) => TOOLS_BY_ID[id]).filter((item): item is ToolMeta => Boolean(item));
    return <ToolMenu key={tool.id} tool={tool} items={items} />;
  }

  if (LABELLED.has(tool.id) && tool.action.type === "link") {
    return (
      <Button key={tool.id} component="a" href={tool.action.href} color="inherit" sx={PILL}>
        <span data-text={tool.textId} />
      </Button>
    );
  }

  if (tool.action.type === "view") {
    return <ViewButton key={tool.id} side={tool.action.side} view={tool.action.view} icon={tool.icon} textId={tool.textId} />;
  }

  const href = tool.action.type === "link" ? tool.action.href : undefined;
  const variant = tool.id === "project" ? "pill" : "icon";
  return <ToolButton key={tool.id} tool={{ id: tool.id, textId: tool.textId, icon: tool.icon, href, variant }} />;
}

// Часть зоны: обычные инструменты (прокручиваются), закреплённые у левого края и закреплённые у правого края.
export type ToolSlot = "free" | "edge-left" | "edge-right";

function inSlot(tool: ToolMeta, slot: ToolSlot): boolean {
  if (slot === "free") return tool.edge === undefined;
  return tool.edge === (slot === "edge-left" ? "left" : "right");
}

// Инструменты одной зоны шапки и одной её части. Что видно и в каком порядке — решают реестр и правила (tools/visibility.ts);
// пользователь скрывает то, что помечено как пользовательское, через настройки (⚙), они хранятся по адресу страницы.
export function ToolHost({
  zone,
  slot,
  pageKey,
  locale,
  readyLocales,
  state,
}: {
  zone: ToolZone;
  slot: ToolSlot;
  pageKey: string;
  locale: Locale;
  readyLocales: string[];
  state: ClientState;
}) {
  const [overrides] = useVar<Record<string, boolean>>(`tools.${pageKey}`, {});
  const tools = headerTools(zone, pageKey, overrides, state).filter((tool) => inSlot(tool, slot));
  return <>{tools.map((tool) => renderTool(tool, locale, readyLocales, state))}</>;
}
