import type { ToolMeta } from "@/tools/types";

const tool: ToolMeta = {
  id: "settings",
  textId: "site.settings",
  icon: "⚙",
  // Кнопка управления конфигурацией: видна всегда, когда клиент залогинен, и не скрывается (REQUIREMENTS 5.11).
  kind: "behavioral",
  zone: "end",
  defaultVisible: true,
  pages: "all",
  action: {
    type: "view",
    side: "right",
    view: "settings"
  },
  visibleWhen: "signed-in",
  // Место — только у края правой панели, как у входа (крайний правый или крайний левый).
  edge: "right",
  allowedEdges: ["left", "right"]
};

export default tool;
