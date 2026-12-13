import { relations } from 'drizzle-orm';
import {
  bigint,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default('Manager'),
  friendCode: text('friend_code').unique(),
  language: text('language').notNull().default('en'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const clubs = pgTable(
  'clubs',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    careerId: text('career_id').notNull(),
    clubName: text('club_name').notNull(),
    countryId: text('country_id').notNull().default('estonia'),
    leagueKey: text('league_key').notNull().default('estonia'),
    season: integer('season').notNull().default(1),
    currentRound: integer('current_round').notNull().default(1),
    ovr: integer('ovr').notNull().default(74),
    budget: bigint('budget', { mode: 'number' }).notNull().default(0),
    encryptedState: text('encrypted_state'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('clubs_user_career_idx').on(table.userId, table.careerId)]
);

export const billingReceipts = pgTable('billing_receipts', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  provider: text('provider').notNull(),
  productId: text('product_id').notNull(),
  orderTokenHash: text('order_token_hash').notNull().unique(),
  priceEur: text('price_eur').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const safetyIncidents = pgTable('safety_incidents', {
  id: serial('id').primaryKey(),
  incidentId: text('incident_id').notNull().unique(),
  incidentType: text('incident_type').notNull(),
  category: text('category').notNull(),
  reporterUid: text('reporter_uid'),
  offenderUid: text('offender_uid').notNull(),
  strikeCount: integer('strike_count').notNull().default(0),
  deliveryStatus: text('delivery_status').notNull().default('logged'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  clubs: many(clubs),
  billingReceipts: many(billingReceipts),
}));

export const clubsRelations = relations(clubs, ({ one }) => ({
  owner: one(users, {
    fields: [clubs.userId],
    references: [users.id],
  }),
}));

export const billingReceiptsRelations = relations(billingReceipts, ({ one }) => ({
  buyer: one(users, {
    fields: [billingReceipts.userId],
    references: [users.id],
  }),
}));
