import Button from "@mui/material/Button";
import { PILL } from "@/components/site/toolStyles";

// Тул входа (REQUIREMENTS 5.8, 5.11, 5.18, 5.19). Метаданные — в index.ts этой папки:
// гость видит кнопку «Войти» (правило guest_only в базе), вошедший её не видит.
// Ведёт на вход через Google; аккаунт создаётся при первом входе.
export function LoginTool({ textId, href }: { textId: string; href: string }) {
  return (
    <Button component="a" href={href} color="inherit" sx={PILL}>
      <span data-text={textId} />
    </Button>
  );
}
