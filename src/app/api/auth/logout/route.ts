import { NextResponse } from "next/server";
import { destroySession } from "@/lib/session";
import { siteUrl } from "@/lib/site";

// Выход: удаляет сессию и возвращает на библиотеку.
export async function GET() {
  await destroySession();
  return NextResponse.redirect(siteUrl("/library"));
}
