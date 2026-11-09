import type { ToolMeta } from "@/tools/types";

// Меню страницы: кнопка ⋮ (или слово «Меню», по настройке отображения) и список пунктов.
// На библиотеке пункты — её разделы из реестра, как в меню старого сайта (Библиотека, Справка).
const tool: ToolMeta = {
  id: "menu",
  textId: "site.menu",
  icon: "⋮",
  kind: "page",
  zone: "center",
  defaultVisible: true,
  pages: ["/library"],
  action: { type: "menu", items: ["library", "help"] },
  displayAs: "icon",
};

export default tool;
