import type { ToolMeta } from "@/tools/types";

const tool: ToolMeta = {
  id: "reader",
  textId: "site.reader",
  icon: "🎧",
  kind: "permanent",
  zone: "end",
  defaultVisible: true,
  pages: "all",
  action: {
    type: "view",
    side: "right",
    view: "reader"
  },
  // Чтение вслух — только вошедшему (на старом сайте гость его не видит).
  visibleWhen: "signed-in"
};

export default tool;
