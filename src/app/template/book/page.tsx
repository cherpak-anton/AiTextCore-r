import { WindowFrame } from "@/components/window/WindowFrame";
import { getUiLocale } from "@/lib/locale";
import { getReadyLocales } from "@/lib/texts";

// Адрес оболочки для примера: страница без своих объектов в базе, показывает только то, что включено.
export default async function TemplateBookPage() {
  const locale = await getUiLocale();
  const readyLocales = await getReadyLocales();

  return <WindowFrame path="/template/book" locale={locale} readyLocales={readyLocales} />;
}
