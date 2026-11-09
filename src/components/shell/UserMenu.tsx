"use client";

import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Popper from "@mui/material/Popper";
import Typography from "@mui/material/Typography";
import { useVar } from "@/components/shell/WindowStore";
import { ICON } from "@/components/site/toolStyles";

// Меню пользователя — тот же состав и порядок, что в старом проекте (UserMenu.tsx):
// библиотека, кабинет, язык (только телефон), настройки, /tell, /messages, установка приложения, выход.
// Пункты, для которых в новом проекте ещё нет страницы или входа, выводятся, но пока не активны.
type MenuItem = {
  id: string;
  textId: string;
  icon: string;
  // Показывается только на узком экране (как в старом проекте).
  phoneOnly?: boolean;
  // Действие. Без действия пункт неактивен до появления его страницы.
  onSelect?: () => void;
};

type UserMenuProps = {
  // Адрес вошедшего пользователя или null для гостя.
  email?: string | null;
};

export function UserMenu({ email = null }: UserMenuProps) {
  // Меню выводится порталом (Popper): иначе прокручиваемая зона шапки обрезает его.
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const open = Boolean(anchor);
  const menuRef = useRef<HTMLDivElement>(null);
  const [, setRightOpen] = useVar<boolean>("right.open", true);
  const [, setRightView] = useVar<string | null>("right.view", null);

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

  // «Настройки» открывают вид ⚙ в правой панели окна.
  const openSettings = () => {
    setRightView("settings");
    setRightOpen(true);
    setAnchor(null);
  };

  // «Выйти» — маршрут, который удаляет сессию и возвращает на библиотеку.
  const signOut = () => {
    setAnchor(null);
    window.location.assign("/api/auth/logout");
  };

  const items: MenuItem[] = [
    { id: "library", textId: "menu.library", icon: "📚", phoneOnly: true },
    { id: "cabinet", textId: "menu.cabinet", icon: "🗄️", phoneOnly: true },
    { id: "language", textId: "menu.language", icon: "🌐", phoneOnly: true },
    { id: "settings", textId: "menu.settings", icon: "⚙️", onSelect: openSettings },
    { id: "tell", textId: "menu.tell", icon: "🗣" },
    { id: "messages", textId: "menu.messages", icon: "✉️" },
    { id: "install", textId: "menu.install", icon: "📲" },
    { id: "logout", textId: "menu.logout", icon: "🚪", onSelect: email ? signOut : undefined },
  ];

  return (
    <>
      <Button
        type="button"
        color="inherit"
        data-text-aria="site.user"
        aria-expanded={open}
        onClick={(event) => setAnchor(open ? null : event.currentTarget)}
        sx={{ ...ICON, bgcolor: "primary.main", color: "primary.contrastText", "&:hover": { bgcolor: "primary.dark" } }}
      >
        T
      </Button>
      <Popper open={open} anchorEl={anchor} placement="bottom-end" sx={{ zIndex: 1200 }}>
        <Paper
          ref={menuRef}
          elevation={4}
          sx={{ mt: 1, width: 240, p: 1, border: 1, borderColor: "divider" }}
        >
          {email ? (
            <Typography sx={{ px: 1.5, py: 1, fontWeight: 700, overflowWrap: "anywhere" }}>{email}</Typography>
          ) : (
            <Typography data-text="user.guest" sx={{ px: 1.5, py: 1, fontWeight: 700 }} />
          )}
          {items.map((item) => (
            <Box
              key={item.id}
              component="button"
              type="button"
              disabled={!item.onSelect}
              onClick={item.onSelect}
              sx={{
                display: item.phoneOnly ? { xs: "flex", md: "none" } : "flex",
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
                cursor: item.onSelect ? "pointer" : "default",
                "&:hover:not(:disabled)": { bgcolor: "action.hover" },
                "&:disabled": { color: "text.disabled" },
              }}
            >
              <span aria-hidden="true">{item.icon}</span>
              <Typography component="span" data-text={item.textId} sx={{ fontSize: "0.9rem" }} />
            </Box>
          ))}
        </Paper>
      </Popper>
    </>
  );
}
