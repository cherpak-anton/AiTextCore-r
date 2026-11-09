import { NextResponse } from "next/server";
import { db } from "@/db";
import { clientSettings } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import type { SavedSettings } from "@/lib/shell-rules";

// Сохранение настроек клиента на странице. Гость не сохраняет: у него настройки только в браузере.
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: { path?: unknown; settings?: unknown };
  try {
    body = (await request.json()) as { path?: unknown; settings?: unknown };
  } catch {
    return NextResponse.json({ error: "bad_json" }, { status: 400 });
  }

  const path = body.path;
  if (typeof path !== "string" || !path.startsWith("/") || path.length > 200) {
    return NextResponse.json({ error: "bad_path" }, { status: 400 });
  }

  // Принимаем только видимость объектов: id → { visible: boolean }. Остальное отбрасываем.
  const incoming = (body.settings as SavedSettings | undefined)?.objects ?? {};
  const objects: Record<string, { visible: boolean }> = {};
  for (const [id, value] of Object.entries(incoming).slice(0, 300)) {
    if (/^[a-z0-9-]{1,64}$/.test(id) && typeof value?.visible === "boolean") {
      objects[id] = { visible: value.visible };
    }
  }

  const settings = { objects };
  await db
    .insert(clientSettings)
    .values({ userId: user.id, path, settings, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: [clientSettings.userId, clientSettings.path],
      set: { settings, updatedAt: new Date() },
    });

  return NextResponse.json({ ok: true });
}
