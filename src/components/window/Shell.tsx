"use client";

import { Fragment, useEffect, useRef, type ReactNode } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { MenuEntry, ToolMenu } from "@/components/shell/ToolMenu";
import { UserMenu } from "@/components/shell/UserMenu";
import { WindowStoreProvider, useWindowStore } from "@/components/window/WindowStore";
import { LanguageSwitcher } from "@/components/site/LanguageSwitcher";
import { PanelSlot, ViewButton } from "@/components/window/PanelState";
import { SearchField } from "@/components/site/SearchField";
import { SiteHeader } from "@/components/window/WindowHeader";
import { TextBinder } from "@/components/site/TextBinder";
import { ToolButton } from "@/components/site/Tool";
import { LoginTool, type LoginVariant } from "@/tools/login/LoginTool";
import {
  type ClientState,
  type SavedSettings,
  type ShellObject,
  type ShellPage,
  objectAllowed,
  objectVisible,
  visibleKey,
} from "@/lib/shell-rules";

// Оболочка окна (REQUIREMENTS 5.21). Всегда загружена; страница отдаёт только своё содержимое (children),
// а объекты приходят сюда из базы. Порядок состояния: браузер → сохранённое клиентом в базе → значения по умолчанию.

const NARROW = 1088;

type ShellProps = {
  path: string;
  locale: string;
  readyLocales: string[];
  page: ShellPage | null;
  objects: ShellObject[];
  saved: SavedSettings | null;
  state: ClientState;
  // Есть ли боковые панели. Оболочка книги — да; титульная — нет (она самодостаточна).
  withPanels?: boolean;
  // Элементы, которые задаёт сама страница (например, лендинг): выводятся как есть.
  headerStart?: ReactNode;
  headerStartPinned?: ReactNode;
  headerCenter?: ReactNode;
  headerEnd?: ReactNode;
  headerEndPinned?: ReactNode;
  children?: ReactNode;
};

type Ctx = {
  path: string;
  locale: string;
  readyLocales: string[];
  state: ClientState;
  vars: Record<string, unknown>;
  byId: Map<string, ShellObject>;
};

// Сохранённое в базе переводим в переменные окна: тогда браузер может их перекрыть.
function savedToVars(path: string, saved: SavedSettings | null): Record<string, unknown> | undefined {
  const entries = Object.entries(saved?.objects ?? {}).filter(([, value]) => typeof value?.visible === "boolean");
  if (entries.length === 0) return undefined;
  return Object.fromEntries(entries.map(([id, value]) => [visibleKey(path, id), value.visible]));
}

export function Shell(props: ShellProps) {
  return (
    <WindowStoreProvider serverVars={savedToVars(props.path, props.saved)}>
      <ShellBody {...props} />
    </WindowStoreProvider>
  );
}

function toEntry(object: ShellObject): MenuEntry {
  return {
    id: object.id,
    textId: object.textId,
    icon: object.icon,
    displayAs: object.defaults.displayAs,
    action: object.defaults.action ?? { type: "none" },
  };
}

// Как выглядит объект. Особые — свой элемент; остальные — по настройкам из базы.
function renderObject(object: ShellObject, ctx: Ctx): ReactNode {
  const { locale, readyLocales, state } = ctx;
  const action = object.defaults.action;

  switch (object.id) {
    case "brand":
      return <ToolButton tool={{ id: object.id, textId: object.textId, icon: object.icon, href: "/", variant: "brand" }} />;
    case "search":
      return <SearchField />;
    case "language":
      return <LanguageSwitcher current={locale} ready={readyLocales} />;
    case "user":
      return <UserMenu email={state.email} />;
    case "login":
      return (
        <LoginTool
          textId={object.textId}
          variants={((object.manifest?.variants as LoginVariant[] | undefined) ?? [])}
          soonTextId={object.manifest?.soonTextId as string | undefined}
          texts={object.texts ?? {}}
        />
      );
    case "menu": {
      const items = (action?.items ?? [])
        .map((id) => ctx.byId.get(id))
        .filter((item): item is ShellObject => Boolean(item))
        .map(toEntry);
      return <ToolMenu tool={toEntry(object)} items={items} />;
    }
  }

  const variant = object.defaults.variant ?? "icon";
  if (action?.type === "view" && action.side && action.view) {
    return <ViewButton side={action.side} view={action.view} icon={object.icon} textId={object.textId} />;
  }
  if (action?.type === "link" && action.href) {
    return <ToolButton tool={{ id: object.id, textId: object.textId, icon: object.icon, href: action.href, variant }} />;
  }
  return <ToolButton tool={{ id: object.id, textId: object.textId, icon: object.icon, variant }} />;
}

// Объект и его вложенные объекты (если видимы). Ключ — id объекта.
function renderWithChildren(object: ShellObject, ctx: Ctx): ReactNode[] {
  const children = (object.defaults.children ?? [])
    .map((id) => ctx.byId.get(id))
    .filter(
      (child): child is ShellObject =>
        child !== undefined && objectVisible(child, ctx.path, ctx.vars, ctx.state),
    );
  return [
    <Fragment key={object.id}>{renderObject(object, ctx)}</Fragment>,
    ...children.flatMap((child) => renderWithChildren(child, ctx)),
  ];
}

function PanelHeading({ textId }: { textId: string }) {
  return (
    <Box>
      <Typography data-text={textId} sx={{ fontSize: "0.95rem" }} />
      <Box sx={{ borderTop: 1, borderColor: "divider", mt: 1 }} />
    </Box>
  );
}

// Настройки клиента на этой странице: какие его собственные объекты показывать. Меняют переменные окна.
function ObjectSettings({ path, candidates, state }: { path: string; candidates: ShellObject[]; state: ClientState }) {
  const { vars, setVar } = useWindowStore();
  const reset = () => candidates.forEach((object) => setVar(visibleKey(path, object.id), null));

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
      <Button type="button" variant="outlined" size="small" onClick={reset} sx={{ alignSelf: "flex-start" }}>
        <Typography component="span" data-text="site.reset" />
      </Button>
      {candidates.map((object) => {
        const checked = objectVisible(object, path, vars, state);
        return (
          <Box key={object.id} component="label" sx={{ display: "flex", alignItems: "center", gap: 1, cursor: "pointer" }}>
            <input type="checkbox" checked={checked} onChange={() => setVar(visibleKey(path, object.id), !checked)} />
            <Typography data-text={object.textId} sx={{ fontSize: "0.9rem" }} />
          </Box>
        );
      })}
    </Box>
  );
}

function ShellBody({
  withPanels = true,
  path,
  locale,
  readyLocales,
  page,
  objects,
  state,
  headerStart,
  headerStartPinned,
  headerCenter,
  headerEnd,
  headerEndPinned,
  children,
}: ShellProps) {
  const { vars } = useWindowStore();
  const byId = new Map(objects.map((object) => [object.id, object]));
  const ctx: Ctx = { path, locale, readyLocales, state, vars, byId };

  // Объекты страницы — в её порядке, только видимые.
  const listed = (page?.objects ?? [])
    .map((id) => byId.get(id))
    .filter((object): object is ShellObject => Boolean(object));
  const shown = listed.filter((object) => objectVisible(object, path, vars, state));

  // Размещение: сначала дефолтный шаблон страницы (JSON из базы), иначе — настройки самого объекта.
  const zones = ((page?.defaults as { template?: { zones?: Record<string, string[]> } } | undefined)?.template?.zones ??
    {}) as Record<string, string[]>;
  const placeOf = (object: ShellObject): { zone: string; edge: "left" | "right" | null } => {
    const inList = (name: string) => zones[name]?.includes(object.id) === true;
    if (inList("start")) return { zone: "start", edge: null };
    if (inList("center")) return { zone: "center", edge: null };
    if (inList("end")) return { zone: "end", edge: null };
    if (inList("endLeft")) return { zone: "end", edge: "left" };
    if (inList("endRight")) return { zone: "end", edge: "right" };
    return { zone: object.defaults.zone ?? "", edge: object.defaults.edge ?? null };
  };
  const zone = (name: string) => shown.filter((object) => placeOf(object).zone === name);
  const endObjects = zone("end");
  const endLeft = endObjects.filter((object) => placeOf(object).edge === "left");
  const endRight = endObjects.filter((object) => placeOf(object).edge === "right");
  const endFree = endObjects.filter((object) => !placeOf(object).edge);

  // Виды панелей: объекты, которые открывают вид сбоку. Панель есть, только если хотя бы один вид виден.
  const panelViews = (side: "left" | "right") => {
    const list = shown.filter((object) => object.defaults.action?.type === "view" && object.defaults.action.side === side);
    return {
      list,
      record: Object.fromEntries(
        list.map((object) => {
          const view = object.defaults.action?.view ?? object.id;
          const body =
            object.id === "settings" ? (
              <ObjectSettings
                path={path}
                state={state}
                candidates={listed.filter(
                  (candidate) =>
                    candidate.mode === "user" && candidate.layer === "extension" && objectAllowed(candidate, path, state),
                )}
              />
            ) : (
              <PanelHeading textId={object.textId} />
            );
          return [view, body];
        }),
      ) as Record<string, ReactNode>,
    };
  };
  const left = panelViews("left");
  const right = panelViews("right");
  // Структура книжной оболочки: две боковые панели и три зоны шапки есть всегда; содержимое панелей — видимые объекты.
  const hasLeft = withPanels;
  const hasRight = withPanels;
  const hasPanels = withPanels;

  // Выбор клиента сохраняем в базу, если он вошёл. Первое состояние (уже из базы) не отправляем.
  const lastSent = useRef<string | null>(null);
  useEffect(() => {
    if (!state.signedIn) return;
    const prefix = `obj.${path}.`;
    const objectSettings: Record<string, { visible: boolean }> = {};
    for (const [key, value] of Object.entries(vars)) {
      if (key.startsWith(prefix) && key.endsWith(".visible") && typeof value === "boolean") {
        objectSettings[key.slice(prefix.length, -".visible".length)] = { visible: value };
      }
    }
    const settings = { objects: objectSettings };
    const json = JSON.stringify(settings);
    if (lastSent.current === null) {
      lastSent.current = json;
      return;
    }
    if (json === lastSent.current) return;
    const timer = window.setTimeout(() => {
      lastSent.current = json;
      fetch("/api/client-settings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ path, settings }),
      }).catch(() => {
        lastSent.current = null;
      });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [vars, path, state.signedIn]);

  const renderAll = (list: ShellObject[]) => list.flatMap((object) => renderWithChildren(object, ctx));

  return (
    <Box sx={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <TextBinder path={path} locale={locale} />
      <Box
        component="a"
        href="#main-content"
        data-text="site.skipToContent"
        sx={{
          position: "absolute",
          left: 16,
          top: -80,
          zIndex: 1300,
          px: 2,
          py: 1,
          borderRadius: 2,
          bgcolor: "primary.main",
          color: "primary.contrastText",
          "&:focus": { top: 16 },
        }}
      />
      <SiteHeader
        start={
          <>
            {renderAll(zone("start"))}
            {headerStart}
          </>
        }
        startPinned={headerStartPinned}
        center={
          <>
            {renderAll(zone("center"))}
            {headerCenter}
          </>
        }
        end={
          <>
            {headerEnd}
            {renderAll(endFree)}
          </>
        }
        endPinned={
          <>
            {headerEndPinned}
            {renderAll(endLeft)}
          </>
        }
        endEdge={renderAll(endRight)}
        contentMaxWidth={hasPanels ? "none" : NARROW}
        hasLeft={hasLeft}
        hasRight={hasRight}
      />
      <Box sx={{ flex: 1, display: "flex", alignItems: "stretch", minHeight: 0 }}>
        {hasLeft && <PanelSlot side="left" labelTextId="book.tocLabel" views={left.record} />}
        <Box
          component="main"
          id="main-content"
          sx={{
            flex: 1,
            minWidth: 0,
            maxWidth: hasPanels ? "none" : NARROW,
            width: "100%",
            mx: hasPanels ? 0 : "auto",
            px: { xs: 2.5, md: 3 },
            py: { xs: 3, md: 4 },
          }}
        >
          {children}
        </Box>
        {hasRight && <PanelSlot side="right" labelTextId="book.discussionLabel" views={right.record} />}
      </Box>
    </Box>
  );
}
