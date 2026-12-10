// Правила оболочки (REQUIREMENTS 5.21–5.23): какие объекты подгружать и показывать.
// Файл общий для сервера и браузера: без базы и без React.

// Состояние клиента. Берётся из куки (сессия), базы (пользователь, кабинет) и браузера.
export type ClientState = {
  signedIn: boolean;
  email: string | null;
  hasCabinet: boolean;
  // Подключён ли собственный ИИ. Пока не хранится: всегда false.
  ownAiConnected: boolean;
};

// Признаки состояния сайта, по которым проверяются требования объектов.
export type Flags = Record<string, boolean | string | number>;

// Признаки для адреса страницы и состояния клиента.
export function flagsOf(state: ClientState, path: string): Flags {
  return {
    signed_in: state.signedIn,
    has_cabinet: state.hasCabinet,
    own_ai_connected: state.ownAiConnected,
    not_landing: path !== "/",
  };
}

// Настройки по умолчанию объекта (из таблицы site_objects).
export type ObjectDefaults = {
  zone?: string;
  edge?: "left" | "right" | null;
  defaultVisible?: boolean;
  variant?: "icon" | "pill";
  displayAs?: "icon" | "text";
  action?: {
    type: string;
    side?: "left" | "right";
    view?: string;
    href?: string;
    items?: string[];
  };
  // Вложенные объекты: показываются вместе с этим объектом.
  children?: string[];
};

// Описание требований объекта (поле rules в таблице site_objects).
// login_required: true — подгружать только вошедшему; guest_only: true — только гостю;
// любой другой признак — значение должно совпасть с признаком состояния (например, own_ai_connected: true).
export type ObjectRules = Record<string, boolean | string | number>;

// Объект, как его получает оболочка.
// layer: core — внутренний обязательный (не выключается клиентом); extension — расширение (клиент включает сам).
export type ShellObject = {
  id: string;
  mode: "template" | "behavioral" | "user";
  layer: "core" | "extension";
  kind: string;
  textId: string;
  icon: string;
  defaults: ObjectDefaults;
  rules: ObjectRules;
  // Описание тула из tool.json и тексты тула для языка страницы (из tool_texts).
  manifest?: Record<string, unknown>;
  texts?: Record<string, string>;
};

// Страница, как её получает оболочка.
export type ShellPage = {
  path: string;
  name: string;
  objects: string[];
  // Дефолтный шаблон страницы (JSON): { template: { zones: { start, center, end, endLeft, endRight } } } — списки id объектов.
  defaults?: Record<string, unknown>;
};

// Сохранённые настройки клиента на странице: что он включил или выключил.
export type SavedSettings = {
  objects?: Record<string, { visible?: boolean }>;
};

// Имя переменной окна, в которой хранится видимость объекта на конкретной странице.
export function visibleKey(path: string, id: string): string {
  return `obj.${path}.${id}.visible`;
}

// Выполнены ли требования объекта по признакам состояния. Прежде чем подгружать расширение, оболочка проверяет это.
export function requirementsMet(rules: ObjectRules, flags: Flags): boolean {
  for (const [key, expected] of Object.entries(rules)) {
    if (key === "login_required") {
      if (expected === true && !flags.signed_in) return false;
      continue;
    }
    if (key === "guest_only") {
      if (expected === true && flags.signed_in) return false;
      continue;
    }
    if (flags[key] !== expected) return false;
  }
  return true;
}

// Требования объекта выполнены для клиента на странице.
export function objectAllowed(object: ShellObject, path: string, state: ClientState): boolean {
  return requirementsMet(object.rules, flagsOf(state, path));
}

// Виден ли объект сейчас. Системный и обязательный — по требованиям. Пользовательский — ещё и по выбору клиента:
// сначала значение из браузера или сохранённое в базе (через переменные окна), иначе значение по умолчанию.
export function objectVisible(
  object: ShellObject,
  path: string,
  vars: Record<string, unknown>,
  state: ClientState,
): boolean {
  if (!objectAllowed(object, path, state)) return false;
  // Внутренний обязательный объект всегда виден, если его требования выполнены: клиент его не выключает.
  if (object.layer === "core") return true;
  if (object.mode !== "user") return true;
  const chosen = vars[visibleKey(path, object.id)];
  if (typeof chosen === "boolean") return chosen;
  return object.defaults.defaultVisible ?? true;
}
