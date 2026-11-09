import type { ToolMeta } from "@/tools/types";

const tool: ToolMeta = {
  id: "login",
  textId: "site.login",
  icon: "Войти",
  kind: "behavioral",
  zone: "end",
  defaultVisible: true,
  pages: "all",
  action: {
    type: "link",
    href: "/api/auth/google"
  },
  visibleWhen: "guest-not-landing",
  // Вход всегда включён для гостя (поведенческий), место — только у края правой панели.
  edge: "right",
  allowedEdges: ["left", "right"]
};

export default tool;
