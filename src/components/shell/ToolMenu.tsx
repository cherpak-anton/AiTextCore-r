"use client";

import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Popper from "@mui/material/Popper";
import Typography from "@mui/material/Typography";
import { ICON, PILL } from "@/components/site/toolStyles";
// Минимум, что нужно меню: подпись, значок, как показывать и куда ведёт пункт.
export type MenuEntry = {
  id: string;
  textId: string;
  icon: string;
  displayAs?: "icon" | "text";
  action: { type: string; href?: string };
};

// Меню страницы: кнопка (значок ⋮ или слово «Меню») и список пунктов — инструментов из реестра.
// Пункт со ссылкой ведёт по адресу; без адреса неактивен, пока его страница не построена.
const ROW = {
  display: "flex",
  alignItems: "center",
  gap: 1.5,
  width: "100%",
  px: 1.5,
  py: 1,
  border: 0,
  borderRadius: 1,
  bgcolor: "transparent",
  color: "text.primary",
  font: "inherit",
  textAlign: "left",
  textDecoration: "none",
  cursor: "pointer",
  "&:hover": { bgcolor: "action.hover" },
} as const;

export function ToolMenu({ tool, items }: { tool: MenuEntry; items: MenuEntry[] }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const open = Boolean(anchor);
  const menuRef = useRef<HTMLDivElement>(null);

  // Закрывается по нажатию вне кнопки и вне самого меню.
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      const target = event.target as Node;
      if (anchor?.contains(target) || menuRef.current?.contains(target)) return;
      setAnchor(null);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open, anchor]);

  const asText = tool.displayAs === "text";

  return (
    <>
      <Button
        type="button"
        color="inherit"
        data-text-aria={tool.textId}
        aria-expanded={open}
        onClick={(event) => setAnchor(open ? null : event.currentTarget)}
        sx={asText ? PILL : ICON}
      >
        {asText ? <span data-text={tool.textId} /> : tool.icon}
      </Button>
      <Popper open={open} anchorEl={anchor} placement="bottom-start" sx={{ zIndex: 1200 }}>
        <Paper ref={menuRef} elevation={4} sx={{ mt: 1, minWidth: 220, p: 1, border: 1, borderColor: "divider" }}>
          {items.map((item) =>
            item.action.type === "link" ? (
              <Box key={item.id} component="a" href={item.action.href} onClick={() => setAnchor(null)} sx={ROW}>
                <span aria-hidden="true">{item.icon}</span>
                <Typography component="span" data-text={item.textId} sx={{ fontSize: "0.9rem" }} />
              </Box>
            ) : (
              <Box key={item.id} component="button" type="button" disabled sx={{ ...ROW, color: "text.disabled", cursor: "default" }}>
                <span aria-hidden="true">{item.icon}</span>
                <Typography component="span" data-text={item.textId} sx={{ fontSize: "0.9rem" }} />
              </Box>
            ),
          )}
        </Paper>
      </Popper>
    </>
  );
}
