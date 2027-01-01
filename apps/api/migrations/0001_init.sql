-- datas em ISO 8601 (texto), ids gerados pela API

CREATE TABLE organizations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  cnpj TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id),
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('analista', 'revisor', 'admin')),
  totp_secret TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE cases (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id),
  created_by TEXT NOT NULL REFERENCES users(id),
  address TEXT NOT NULL,
  lat REAL NOT NULL,
  lon REAL NOT NULL,
  event_date TEXT NOT NULL,
  radius INTEGER NOT NULL CHECK (radius IN (300, 500)),
  purpose TEXT NOT NULL CHECK (purpose IN ('protecao_executiva', 'avanco_de_evento', 'treinamento')),
  legal_basis TEXT NOT NULL CHECK (legal_basis IN ('lgpd_art7_ix', 'lgpd_art7_i')),
  -- só o codinome: o nome real do protegido não é guardado
  codename TEXT NOT NULL,
  stage INTEGER NOT NULL DEFAULT 0 CHECK (stage BETWEEN 0 AND 5),
  created_at TEXT NOT NULL
);

CREATE INDEX cases_by_organization ON cases (organization_id, created_at);

CREATE TABLE scans (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  hour INTEGER NOT NULL CHECK (hour BETWEEN 0 AND 23),
  engine_version TEXT NOT NULL,
  exposure REAL NOT NULL CHECK (exposure BETWEEN 0 AND 1),
  result TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX scans_by_case ON scans (case_id, created_at);

-- sem chave estrangeira para cases: a trilha fica guardada mesmo se o caso for apagado
CREATE TABLE audit_records (
  case_id TEXT NOT NULL,
  seq INTEGER NOT NULL CHECK (seq > 0),
  step TEXT NOT NULL,
  data TEXT NOT NULL,
  prev_hash TEXT NOT NULL,
  hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (case_id, seq)
);

-- só acrescenta: registro gravado não muda nem some
CREATE TRIGGER audit_records_no_update BEFORE UPDATE ON audit_records
BEGIN
  SELECT RAISE(ABORT, 'audit records are append only');
END;

CREATE TRIGGER audit_records_no_delete BEFORE DELETE ON audit_records
BEGIN
  SELECT RAISE(ABORT, 'audit records are append only');
END;

CREATE TABLE consents (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('essenciais', 'preferencias', 'medicao')),
  granted INTEGER NOT NULL CHECK (granted IN (0, 1)),
  created_at TEXT NOT NULL
);
