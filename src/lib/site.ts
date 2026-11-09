// Адрес сайта — единая точка для ссылок и редиректов (как в старом проекте, lib/site.ts).
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:5555";

export function siteUrl(path: string): string {
  return new URL(path, SITE_URL).toString();
}
