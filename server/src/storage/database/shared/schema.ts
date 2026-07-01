import { pgTable, serial, timestamp, varchar, boolean, integer, index } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"
import { createSchemaFactory } from "drizzle-zod"
import { z } from "zod"


export const healthCheck = pgTable("health_check", {
	id: serial().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

// 闹钟表
export const alarms = pgTable(
  "alarms",
  {
    id: serial().primaryKey(),
    time: varchar("time", { length: 5 }).notNull(), // "HH:MM" 格式
    label: varchar("label", { length: 100 }).notNull().default(""),
    repeat_type: varchar("repeat_type", { length: 20 }).notNull().default("once"), // 'once', 'daily', 'weekdays', 'weekends', 'custom'
    repeat_days: varchar("repeat_days", { length: 20 }).default(""), // '0,1,2,3,4,5,6' (周日=0)
    skip_holidays: boolean("skip_holidays").notNull().default(false),
    enabled: boolean("enabled").notNull().default(true),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("alarms_enabled_idx").on(table.enabled),
    index("alarms_time_idx").on(table.time),
  ]
);

const { createInsertSchema } = createSchemaFactory({ coerce: { date: true } });
export const insertAlarmSchema = createInsertSchema(alarms).pick({
  time: true,
  label: true,
  repeat_type: true,
  repeat_days: true,
  skip_holidays: true,
  enabled: true,
});
export type Alarm = typeof alarms.$inferSelect;
export type InsertAlarm = z.infer<typeof insertAlarmSchema>;

// 节假日表
export const holidays = pgTable(
  "holidays",
  {
    id: serial().primaryKey(),
    date: varchar("date", { length: 10 }).notNull(), // "YYYY-MM-DD" 格式
    name: varchar("name", { length: 50 }).notNull(), // 节假日名称
    year: integer("year").notNull(),
  },
  (table) => [
    index("holidays_date_idx").on(table.date),
    index("holidays_year_idx").on(table.year),
  ]
);
