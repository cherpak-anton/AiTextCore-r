import { WindowFrame } from "@/components/window/WindowFrame";
import { getUiLocale } from "@/lib/locale";
import { getReadyLocales } from "@/lib/texts";

// Библиотека отдаёт только своё содержимое. Объекты окна (шапка, панели) приходят из оболочки по базе.
export default async function LibraryPage() {
  const locale = await getUiLocale();
  const readyLocales = await getReadyLocales();

  return <WindowFrame path="/library" locale={locale} readyLocales={readyLocales} />;
}
