import { getPool } from './index.js';

/**
 * 幂等建表脚本：确保云端容器启动时自动具备完整 7 张 PostgreSQL 16 表与索引。
 */
export async function ensureSchema(): Promise<void> {
  const pool = getPool();
  await pool.query(`CREATE EXTENSION IF NOT EXISTS pgcrypto;`);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      email TEXT UNIQUE,
      password_hash TEXT,
      is_guest BOOLEAN NOT NULL DEFAULT true,
      balance_usd NUMERIC(12, 6) NOT NULL DEFAULT 10.000000,
      total_spent_usd NUMERIC(12, 6) NOT NULL DEFAULT 0.000000,
      byok_api_key_enc TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS projects (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      app_token TEXT NOT NULL,
      current_version_id UUID,
      published_slug TEXT UNIQUE,
      published_version_id UUID,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS projects_user_updated_idx
      ON projects (user_id, updated_at DESC);
    ALTER TABLE projects ADD COLUMN IF NOT EXISTS custom_domain TEXT UNIQUE;
    ALTER TABLE projects ADD COLUMN IF NOT EXISTS custom_domain_verified BOOLEAN NOT NULL DEFAULT false;

    CREATE TABLE IF NOT EXISTS messages (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      role TEXT NOT NULL,
      agent_name TEXT,
      content TEXT NOT NULL,
      metadata JSONB,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS messages_project_created_idx
      ON messages (project_id, created_at ASC);

    CREATE TABLE IF NOT EXISTS versions (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      version_num INTEGER NOT NULL,
      summary TEXT NOT NULL,
      bundle_html TEXT,
      build_status TEXT NOT NULL DEFAULT 'building',
      build_error TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE UNIQUE INDEX IF NOT EXISTS versions_project_num_uniq
      ON versions (project_id, version_num);

    CREATE TABLE IF NOT EXISTS project_files (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      version_id UUID NOT NULL REFERENCES versions(id) ON DELETE CASCADE,
      path TEXT NOT NULL,
      content TEXT NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS project_files_version_path_uniq
      ON project_files (version_id, path);

    CREATE TABLE IF NOT EXISTS usage_logs (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
      agent_name TEXT NOT NULL,
      model TEXT NOT NULL,
      thinking_level TEXT NOT NULL DEFAULT 'medium',
      input_tokens INTEGER NOT NULL,
      output_tokens INTEGER NOT NULL,
      thoughts_tokens INTEGER NOT NULL DEFAULT 0,
      cost_usd NUMERIC(12, 6) NOT NULL,
      billing_source TEXT NOT NULL DEFAULT 'platform',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS usage_logs_user_created_idx
      ON usage_logs (user_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS app_records (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      collection TEXT NOT NULL,
      data JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS app_records_project_collection_idx
      ON app_records (project_id, collection, created_at DESC);

    CREATE TABLE IF NOT EXISTS project_assets (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      filename TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      data_base64 TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS project_assets_project_created_idx
      ON project_assets (project_id, created_at DESC);
  `);
}
