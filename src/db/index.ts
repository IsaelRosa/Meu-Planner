import { drizzle } from "drizzle-orm/mysql2";
import { createPool, type Pool, type RowDataPacket } from "mysql2/promise";
import { sql } from "drizzle-orm";

const databaseUrl = process.env.DATABASE_URL || "mysql://invalid:invalid@127.0.0.1:3306/invalid";

const globalForDb = globalThis as typeof globalThis & {
  __meuPlannerMysqlPool?: Pool;
};

export const pool =
  globalForDb.__meuPlannerMysqlPool ??
  createPool(databaseUrl);

if (process.env.NODE_ENV !== "production") {
  globalForDb.__meuPlannerMysqlPool = pool;
}

export const db = drizzle(pool);

let schemaPromise: Promise<void> | undefined;

export function ensureDatabaseSchema() {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      await db.execute(sql.raw(`
        CREATE TABLE IF NOT EXISTS users (
          id varchar(36) PRIMARY KEY,
          name varchar(100) NOT NULL,
          email varchar(255) NOT NULL,
          password_hash varchar(255) NOT NULL,
          created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT users_email_unique UNIQUE (email)
        )
      `));
      await db.execute(sql.raw(`
        CREATE TABLE IF NOT EXISTS sessions (
          token_hash varchar(64) PRIMARY KEY,
          user_id varchar(36) NOT NULL,
          expires_at timestamp NOT NULL,
          INDEX sessions_user_id_idx (user_id),
          CONSTRAINT sessions_user_id_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
      `));
      await db.execute(sql.raw(`
        CREATE TABLE IF NOT EXISTS subscriptions (
          id varchar(255) PRIMARY KEY,
          user_id varchar(36) NOT NULL,
          stripe_customer_id varchar(255),
          status varchar(40) NOT NULL DEFAULT 'incomplete',
          plan varchar(20) NOT NULL,
          current_period_end timestamp NULL,
          updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT subscriptions_user_id_unique UNIQUE (user_id),
          CONSTRAINT subscriptions_user_id_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
      `));
      await db.execute(sql.raw(`
        CREATE TABLE IF NOT EXISTS planner_spaces (
          id varchar(36) PRIMARY KEY,
          user_id varchar(36) NULL,
          document json NOT NULL,
          version int NOT NULL DEFAULT 0,
          updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
      `));
      await db.execute(sql.raw(`
        CREATE TABLE IF NOT EXISTS payment_requests (
          id varchar(36) PRIMARY KEY,
          user_id varchar(36) NOT NULL,
          plan varchar(20) NOT NULL,
          amount int NOT NULL,
          pix_payload varchar(1000) NOT NULL,
          status varchar(20) NOT NULL DEFAULT 'pending',
          created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
          reviewed_at timestamp NULL,
          reviewed_by varchar(255) NULL,
          INDEX payment_requests_user_id_idx (user_id),
          CONSTRAINT payment_requests_user_id_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
      `));
      const [columns] = await pool.query<RowDataPacket[]>(`
        SELECT COLUMN_NAME
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'planner_spaces'
          AND COLUMN_NAME = 'user_id'
      `);
      if (columns.length === 0) {
        await db.execute(sql.raw("ALTER TABLE planner_spaces ADD COLUMN user_id varchar(36) NULL AFTER id"));
      }
      const [indexes] = await pool.query<RowDataPacket[]>(`
        SELECT INDEX_NAME
        FROM INFORMATION_SCHEMA.STATISTICS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'planner_spaces'
          AND INDEX_NAME = 'planner_spaces_user_id_unique'
      `);
      if (indexes.length === 0) {
        await db.execute(sql.raw("CREATE UNIQUE INDEX planner_spaces_user_id_unique ON planner_spaces (user_id)"));
      }
    })().catch(error => {
      schemaPromise = undefined;
      throw error;
    });
  }
  return schemaPromise;
}
