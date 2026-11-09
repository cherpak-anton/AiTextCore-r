import { TOOLS } from "@/tools";
import type { ToolMeta } from "@/tools/types";
import { type ClientState, toolShown } from "@/tools/visibility";

// Служебная страница только для просмотра: реестр инструментов с правилами показа.
// Окно и модель шаблона здесь не используются, ничего не меняет.

const GUEST: ClientState = { signedIn: false, isLanding: false, email: null, hasCabinet: false, ownAiConnected: false };
const SIGNED_IN: ClientState = { signedIn: true, isLanding: false, email: null, hasCabinet: true, ownAiConnected: false };
const PAGE = "/library";

const cell = { border: "1px solid #444", padding: "4px 8px", verticalAlign: "top" } as const;

function pagesText(tool: ToolMeta): string {
  return tool.pages === "all" ? "все" : tool.pages.join(", ");
}

function actionText(tool: ToolMeta): string {
  const action = tool.action;
  if (action.type === "link") return `ссылка ${action.href}`;
  if (action.type === "view") return `вид ${action.side}: ${action.view}`;
  if (action.type === "menu") return `меню: ${action.items.join(", ")}`;
  if (action.type === "window") return `окно ${action.page}`;
  return "нет";
}

function yesNo(value: boolean): string {
  return value ? "да" : "нет";
}

export default function ToolsPage() {
  return (
    <main style={{ padding: 16, fontFamily: "system-ui, sans-serif", fontSize: 13 }}>
      <h1 style={{ fontSize: 18 }}>Инструменты (реестр)</h1>
      <p>
        Всего инструментов: {TOOLS.length}. Страница только для просмотра. Видимость ниже — на странице {PAGE} по правилам
        (без выбора пользователя).
      </p>
      <table style={{ borderCollapse: "collapse", width: "100%" }}>
        <thead>
          <tr>
            <th style={cell}>Инструмент</th>
            <th style={cell}>Вид</th>
            <th style={cell}>Зона</th>
            <th style={cell}>Край</th>
            <th style={cell}>Разрешённые края</th>
            <th style={cell}>Правило показа</th>
            <th style={cell}>Страницы</th>
            <th style={cell}>Действие</th>
            <th style={cell}>Показ по умолчанию</th>
            <th style={cell}>Подпись</th>
            <th style={cell}>Гость</th>
            <th style={cell}>Вошедший</th>
          </tr>
        </thead>
        <tbody>
          {TOOLS.map((tool) => (
            <tr key={tool.id}>
              <td style={cell}>
                {tool.icon} <code>{tool.id}</code>
              </td>
              <td style={cell}>{tool.kind}</td>
              <td style={cell}>{tool.zone}</td>
              <td style={cell}>{tool.edge ?? "—"}</td>
              <td style={cell}>{tool.allowedEdges?.join(", ") ?? "—"}</td>
              <td style={cell}>{tool.visibleWhen ?? "—"}</td>
              <td style={cell}>{pagesText(tool)}</td>
              <td style={cell}>{actionText(tool)}</td>
              <td style={cell}>{yesNo(tool.defaultVisible)}</td>
              <td style={cell}>{tool.displayAs ?? "—"}</td>
              <td style={cell}>{yesNo(toolShown(tool, PAGE, {}, GUEST))}</td>
              <td style={cell}>{yesNo(toolShown(tool, PAGE, {}, SIGNED_IN))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
