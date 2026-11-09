import type { ReactNode } from "react";
import { Shell } from "@/components/window/Shell";
import type { Locale } from "@/lib/locale";
import { getCurrentUser } from "@/lib/session";
import { loadShell } from "@/lib/shell-data";
import type { ClientState } from "@/lib/shell-rules";

// Оболочка окна (REQUIREMENTS 5.21): всегда загружена. Страница передаёт только своё содержимое (children);
// объекты страницы, их состояние и их показ оболочка берёт из базы. Титульная (withCore={false})
// строит шапку сама — ей оболочка объектов не добавляет.
type SiteFrameProps = {
  path: string;
  locale: Locale;
  withCore?: boolean;
  readyLocales?: string[];
  headerStart?: ReactNode;
  headerStartPinned?: ReactNode;
  headerCenter?: ReactNode;
  headerEnd?: ReactNode;
  headerEndPinned?: ReactNode;
  children?: ReactNode;
};

export async function WindowFrame({
  path,
  locale,
  withCore = true,
  readyLocales = [],
  headerStart,
  headerStartPinned,
  headerCenter,
  headerEnd,
  headerEndPinned,
  children,
}: SiteFrameProps) {
  const user = withCore ? await getCurrentUser() : null;
  const state: ClientState = {
    signedIn: Boolean(user),
    email: user?.email ?? null,
    hasCabinet: Boolean(user),
    ownAiConnected: false,
  };
  const shell = withCore
    ? await loadShell(path, user?.id ?? null, state, locale)
    : { page: null, objects: [], saved: null };

  return (
    <Shell
      withPanels={withCore}
      path={path}
      locale={locale}
      readyLocales={readyLocales}
      page={shell.page}
      objects={shell.objects}
      saved={shell.saved}
      state={state}
      headerStart={headerStart}
      headerStartPinned={headerStartPinned}
      headerCenter={headerCenter}
      headerEnd={headerEnd}
      headerEndPinned={headerEndPinned}
    >
      {children}
    </Shell>
  );
}
