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
