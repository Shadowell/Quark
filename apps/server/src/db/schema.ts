import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').unique(),
  passwordHash: text('password_hash'),
  isGuest: boolean('is_guest').notNull().default(true),
  balanceUsd: numeric('balance_usd', { precision: 12, scale: 6 }).notNull().default('10.000000'),
  totalSpentUsd: numeric('total_spent_usd', { precision: 12, scale: 6 })
    .notNull()
    .default('0.000000'),
  byokApiKeyEnc: text('byok_api_key_enc'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const projects = pgTable(
  'projects',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    description: text('description').notNull().default(''),
    appToken: text('app_token').notNull(),
    currentVersionId: uuid('current_version_id'),
    publishedSlug: text('published_slug').unique(),
    publishedVersionId: uuid('published_version_id'),
    customDomain: text('custom_domain').unique(),
    customDomainVerified: boolean('custom_domain_verified').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('projects_user_updated_idx').on(table.userId, table.updatedAt)]
);

export const messages = pgTable(
  'messages',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    role: text('role').notNull(), // 'user' | 'agent' | 'system'
    agentName: text('agent_name'), // 'Maya' | 'Leo' | 'Alex' | 'Sam'
    content: text('content').notNull(),
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('messages_project_created_idx').on(table.projectId, table.createdAt)]
);

export const versions = pgTable(
  'versions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    versionNum: integer('version_num').notNull(),
    summary: text('summary').notNull(),
    bundleHtml: text('bundle_html'),
    buildStatus: text('build_status').notNull().default('building'), // 'building' | 'success' | 'error'
    buildError: text('build_error'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex('versions_project_num_uniq').on(table.projectId, table.versionNum)]
);

export const projectFiles = pgTable(
  'project_files',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    versionId: uuid('version_id')
      .notNull()
      .references(() => versions.id, { onDelete: 'cascade' }),
    path: text('path').notNull(),
    content: text('content').notNull(),
  },
  (table) => [uniqueIndex('project_files_version_path_uniq').on(table.versionId, table.path)]
);

export const usageLogs = pgTable(
  'usage_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    projectId: uuid('project_id').references(() => projects.id, { onDelete: 'set null' }),
    agentName: text('agent_name').notNull(),
    model: text('model').notNull(),
    thinkingLevel: text('thinking_level').notNull().default('medium'),
    inputTokens: integer('input_tokens').notNull(),
    outputTokens: integer('output_tokens').notNull(),
    thoughtsTokens: integer('thoughts_tokens').notNull().default(0),
    costUsd: numeric('cost_usd', { precision: 12, scale: 6 }).notNull(),
    billingSource: text('billing_source').notNull().default('platform'), // 'platform' | 'byok'
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('usage_logs_user_created_idx').on(table.userId, table.createdAt)]
);

export const appRecords = pgTable(
  'app_records',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    collection: text('collection').notNull(),
    data: jsonb('data').$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('app_records_project_collection_idx').on(
      table.projectId,
      table.collection,
      table.createdAt
    ),
  ]
);

export const projectAssets = pgTable(
  'project_assets',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    filename: text('filename').notNull(),
    mimeType: text('mime_type').notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    dataBase64: text('data_base64').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('project_assets_project_created_idx').on(table.projectId, table.createdAt)]
);

export type UserRow = typeof users.$inferSelect;
export type ProjectRow = typeof projects.$inferSelect;
export type MessageRow = typeof messages.$inferSelect;
export type VersionRow = typeof versions.$inferSelect;
export type ProjectFileRow = typeof projectFiles.$inferSelect;
export type UsageLogRow = typeof usageLogs.$inferSelect;
export type AppRecordRow = typeof appRecords.$inferSelect;
export type ProjectAssetRow = typeof projectAssets.$inferSelect;
