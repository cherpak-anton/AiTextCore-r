import { SiteFrame } from "@/components/site/SiteFrame";
import { getUiLocale } from "@/lib/locale";
import { getReadyLocales } from "@/lib/texts";

// Библиотека отдаёт только своё содержимое. Объекты окна (шапка, панели) приходят из оболочки по базе.
export default async function LibraryPage() {
  const locale = await getUiLocale();
  const readyLocales = await getReadyLocales();

  return <SiteFrame path="/library" locale={locale} readyLocales={readyLocales} />;
}
