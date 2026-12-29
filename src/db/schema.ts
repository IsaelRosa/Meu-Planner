import { int, json, mysqlTable, timestamp, varchar } from "drizzle-orm/mysql-core";
import type { PlannerState } from "@/lib/planner";

export const plannerSpaces = mysqlTable("planner_spaces", {
  id: varchar("id", { length: 36 }).primaryKey(),
  document: json("document").$type<PlannerState>().notNull(),
  version: int("version").notNull().default(0),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
