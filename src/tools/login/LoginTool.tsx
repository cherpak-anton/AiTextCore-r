import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Popper from "@mui/material/Popper";
import Typography from "@mui/material/Typography";
import { PILL } from "@/components/site/toolStyles";

// Тул входа (REQUIREMENTS 5.8, 5.11, 5.18, 5.19, 5.24). Описание — tool.json; тексты — texts.<язык>.json в базе.
// Кнопка «Войти» открывает варианты входа из tool.json: Google (работает), Email и пароль (пока не реализовано).
export type LoginVariant = { id: string; textId: string; enabled: boolean; href?: string };

export function LoginTool({
  textId,
  variants,
  soonTextId,
  texts,
}: {
  textId: string;
  variants: LoginVariant[];
  soonTextId?: string;
  texts: Record<string, string>;
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const open = Boolean(anchor);
  const menuRef = useRef<HTMLDivElement>(null);

  // Закрывается по нажатию вне кнопки и вне меню.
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

  return (
    <>
      <Button
        type="button"
        color="inherit"
        aria-expanded={open}
        onClick={(event) => setAnchor(open ? null : event.currentTarget)}
        sx={PILL}
      >
        <span data-text={textId} />
      </Button>
      <Popper open={open} anchorEl={anchor} placement="bottom-end" sx={{ zIndex: 1200 }}>
        <Paper ref={menuRef} elevation={4} sx={{ mt: 1, minWidth: 240, p: 1, border: 1, borderColor: "divider" }}>
          {variants.map((variant) =>
            variant.enabled && variant.href ? (
              <Box
                key={variant.id}
                component="a"
                href={variant.href}
                sx={{ display: "block", px: 1.5, py: 1, borderRadius: 1, color: "text.primary", textDecoration: "none", "&:hover": { bgcolor: "action.hover" } }}
              >
                <Typography component="span" sx={{ fontSize: "0.9rem" }}>
                  {texts[variant.textId] ?? variant.textId}
                </Typography>
              </Box>
            ) : (
              <Box key={variant.id} sx={{ display: "block", px: 1.5, py: 1, color: "text.disabled" }}>
                <Typography component="span" sx={{ fontSize: "0.9rem" }}>
                  {texts[variant.textId] ?? variant.textId}
                  {soonTextId && texts[soonTextId] ? ` · ${texts[soonTextId]}` : ""}
                </Typography>
              </Box>
            ),
          )}
        </Paper>
      </Popper>
    </>
  );
}
