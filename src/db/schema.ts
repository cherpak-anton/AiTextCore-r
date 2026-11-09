import { boolean, jsonb, pgTable, primaryKey, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";

// Тексты сайта: одна строка на пару «адрес страницы + язык».
// Внутри — словарь «id → текст»; браузерный скрипт раскладывает их по элементам с data-text="id".
// Адрес "_common" — тексты, общие для всех страниц (шапка, подписи).
export const pageTexts = pgTable(
  "page_texts",
  {
    path: text("path").notNull(),
    locale: text("locale").notNull(),
    texts: jsonb("texts").$type<Record<string, string>>().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.path, table.locale] })],
);

// Пользователи, сессии, личные кабинеты и права — как в старом проекте (src/db/schema.ts),
// упрощено: роли и статусы — текстом вместо enum.
export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  // "sub" из Google id_token — устойчивый id аккаунта Google.
  googleId: varchar("google_id", { length: 255 }).unique(),
  avatarUrl: text("avatar_url"),
  // Согласие с Условиями использования (см. lib/legal.ts).
  tosAcceptedAt: timestamp("tos_accepted_at", { withTimezone: true }),
  tosVersion: varchar("tos_version", { length: 16 }),
  uiLanguage: varchar("ui_language", { length: 16 }).notNull().default("ru"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }),
});

export const sessions = pgTable("sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const cabinets = pgTable("cabinets", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  type: varchar("type", { length: 16 }).notNull().default("personal"),
  visibility: varchar("visibility", { length: 16 }).notNull().default("private"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const grants = pgTable("grants", {
  id: uuid("id").defaultRandom().primaryKey(),
  subjectUserId: uuid("subject_user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  resourceType: varchar("resource_type", { length: 16 }).notNull(),
  resourceId: uuid("resource_id").notNull(),
  role: varchar("role", { length: 16 }).notNull(),
  status: varchar("status", { length: 16 }).notNull().default("pending"),
  canDelegate: boolean("can_delegate").notNull().default(false),
  grantedByUserId: uuid("granted_by_user_id")
    .notNull()
    .references(() => users.id),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  tosAcceptedAt: timestamp("tos_accepted_at", { withTimezone: true }),
  tosVersion: varchar("tos_version", { length: 16 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// Страницы сайта: одна строка на адрес. Страница задаёт своё название, настройки по умолчанию
// и список объектов, которые на ней должны быть (id объектов в порядке показа).
export const sitePages = pgTable("site_pages", {
  path: text("path").primaryKey(),
  name: text("name").notNull(),
  defaults: jsonb("defaults").$type<Record<string, unknown>>().notNull().default({}),
  objects: jsonb("objects").$type<string[]>().notNull().default([]),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// Объекты сайта: инструменты и элементы. Одна строка на объект.
// mode — вид по REQUIREMENTS 5.10: template (на странице по её списку), behavioral (система по правилам),
// user (клиент включает и выключает). kind — тип из реестра (permanent, page, menu, window, behavioral).
// defaults — где и как показывать по умолчанию. rules — условия активации: кто видит (auth),
// на каких страницах (pages) и какие проверки должны выполниться (conditions).
export const siteObjects = pgTable("site_objects", {
  id: text("id").primaryKey(),
  mode: varchar("mode", { length: 16 }).notNull(),
  kind: varchar("kind", { length: 16 }).notNull(),
  source: varchar("source", { length: 16 }).notNull().default("registry"),
  // Слой: core — внутренний обязательный объект (без него сайт не работает, его не выключают);
  // extension — расширение: его включает и выключает клиент, оно видит состояние сайта.
  layer: varchar("layer", { length: 16 }).notNull().default("extension"),
  textId: text("text_id").notNull(),
  icon: text("icon").notNull(),
  defaults: jsonb("defaults").$type<Record<string, unknown>>().notNull(),
  rules: jsonb("rules").$type<Record<string, unknown>>().notNull(),
  // Полное описание тула из его tool.json (версия, название, требования, описание, условия, размещение).
  manifest: jsonb("manifest").$type<Record<string, unknown>>().notNull().default({}),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// Тексты тула по языкам: одна строка на пару «тул + язык». items — список { id, text }.
// Файлы src/tools/<id>/texts.<язык>.json загружаются сюда командой scripts/seed-tools.ts.
export const toolTexts = pgTable(
  "tool_texts",
  {
    toolId: text("tool_id").notNull(),
    locale: text("locale").notNull(),
    items: jsonb("items").$type<{ id: string; text: string }[]>().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.toolId, table.locale] })],
);

// Настройки клиента на странице: одна строка на пару «пользователь + адрес страницы».
// settings — что клиент включил или выключил: { objects: { [id]: { visible } } }.
// Используются, когда в браузере для объекта ничего не сохранено.
export const clientSettings = pgTable(
  "client_settings",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    path: text("path").notNull(),
    settings: jsonb("settings").$type<Record<string, unknown>>().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.path] })],
);
