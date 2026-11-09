import { SiteFrame } from "@/components/site/SiteFrame";
import { getUiLocale } from "@/lib/locale";
import { getReadyLocales } from "@/lib/texts";

// Адрес оболочки для примера: страница без своих объектов в базе, показывает только то, что включено.
export default async function TemplateBookPage() {
  const locale = await getUiLocale();
  const readyLocales = await getReadyLocales();

  return <SiteFrame path="/template/book" locale={locale} readyLocales={readyLocales} />;
}
