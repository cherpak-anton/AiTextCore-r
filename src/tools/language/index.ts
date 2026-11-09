import type { ToolMeta } from "@/tools/types";

const tool: ToolMeta = {
  id: "language",
  textId: "lang.choose",
  icon: "🌐",
  kind: "permanent",
  // В центре шапки, рядом с поиском и помощью.
  zone: "center",
  defaultVisible: true,
  pages: "all",
  action: {
    type: "none"
  }
};

export default tool;
