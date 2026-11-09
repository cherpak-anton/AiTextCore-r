import type { ToolMeta } from "@/tools/types";

const tool: ToolMeta = {
  id: "help",
  textId: "site.help",
  icon: "❓",
  kind: "permanent",
  // В центре шапки, рядом с поиском и языком.
  zone: "center",
  defaultVisible: true,
  pages: "all",
  action: {
    type: "none"
  }
};

export default tool;
