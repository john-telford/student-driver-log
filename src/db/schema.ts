import { sqliteTable, text, integer, type AnySQLiteColumn } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const userTypes = ['parent', 'student'] as const;
export const locationTypes = ['highway', 'residential', 'rural', 'urban', 'parking_lot', 'race_track'] as const;
export const weatherConditions = ['clear', 'rain', 'snow', 'fog', 'ice'] as const;
// Supported state rule sets (src/lib/states/). Kept here, like userTypes, so
// drizzle-kit can load the schema without the app's path aliases.
export const stateCodes = ['IL'] as const;
// A family's usage-data choice, held on the parent's row (arch AD-9).
export const usageDataChoices = ['on', 'off'] as const;

export type UserType = (typeof userTypes)[number];
export type LocationType = (typeof locationTypes)[number];
export type WeatherCondition = (typeof weatherConditions)[number];
export type StateCode = (typeof stateCodes)[number];
export type UsageDataChoice = (typeof usageDataChoices)[number];

export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  name: text('name').notNull(),
  userType: text('user_type', { enum: userTypes }).notNull(),
  // null for parent accounts; references users.id for student accounts
  parentId: integer('parent_id').references((): AnySQLiteColumn => users.id, { onDelete: 'cascade' }),
  // The state whose rules a student's hours and log follow. Every row holds a
  // code (the column default backfills existing rows with 'IL'), but only a
  // student's is read; the API reports null for a parent.
  state: text('state', { enum: stateCodes }).notNull().default('IL'),
  // Parent rows only: the family's usage-data choice. null means the parent
  // hasn't chosen, which counts as on (John, 2026-12-12: everyone on by
  // default). Read together with usageNoticeAt (src/lib/usage.ts).
  usageData: text('usage_data', { enum: usageDataChoices }),
  // Parent rows only: when the parent saw the family usage notice. Until it is
  // set, no account in the family sends usage anywhere.
  usageNoticeAt: text('usage_notice_at'),
  createdAt: text('created_at').notNull().default(sql`(current_timestamp)`),
});

export const trips = sqliteTable('trips', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  studentId: integer('student_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  createdBy: integer('created_by')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  tripDate: text('trip_date').notNull(),
  locationType: text('location_type', { enum: locationTypes }).notNull(),
  weather: text('weather', { enum: weatherConditions }).notNull(),
  daytimeMinutes: integer('daytime_minutes').notNull().default(0),
  nighttimeMinutes: integer('nighttime_minutes').notNull().default(0),
  notes: text('notes'),
  createdAt: text('created_at').notNull().default(sql`(current_timestamp)`),
});

export const passwordResetTokens = sqliteTable('password_reset_tokens', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull().unique(),
  expiresAt: text('expires_at').notNull(),
  usedAt: text('used_at'),
  createdAt: text('created_at').notNull().default(sql`(current_timestamp)`),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Trip = typeof trips.$inferSelect;
export type NewTrip = typeof trips.$inferInsert;
