import type { ToolMeta } from "@/tools/types";

const tool: ToolMeta = {
  id: "library",
  textId: "site.library",
  icon: "📚",
  kind: "permanent",
  // Рядом с поиском в центре шапки, как на старом сайте.
  zone: "center",
  defaultVisible: true,
  pages: "all",
  action: {
    type: "link",
    href: "/library"
  }
};

export default tool;
