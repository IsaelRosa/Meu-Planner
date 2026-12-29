import { pgTable, uuid, jsonb, integer, timestamp } from "drizzle-orm/pg-core";
import type { PlannerState } from "@/lib/planner";

export const plannerSpaces = pgTable("planner_spaces", {
  id: uuid("id").primaryKey(),
  document: jsonb("document").$type<PlannerState>().notNull(),
  version: integer("version").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
