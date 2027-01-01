-- dados fictícios, só para desenvolvimento local. pode rodar mais de uma vez.

INSERT OR IGNORE INTO organizations (id, name, cnpj, created_at)
VALUES ('org_demo', '[ORGANIZAÇÃO] Ltda.', '00.000.000/0001-00', '2026-11-02T12:00:00Z');

INSERT OR IGNORE INTO users (id, organization_id, email, name, role, created_at) VALUES
  ('usr_analista', 'org_demo', 'm.teixeira@contratante.exemplo', 'Mariana Teixeira', 'analista', '2026-11-02T12:00:00Z'),
  ('usr_revisor', 'org_demo', 'r.nogueira@contratante.exemplo', 'Rafael Nogueira', 'revisor', '2026-11-02T12:00:00Z'),
  ('usr_admin', 'org_demo', 'h.prado@contratante.exemplo', 'Helena Prado', 'admin', '2026-11-02T12:00:00Z');

INSERT OR IGNORE INTO cases (id, organization_id, created_by, address, lat, lon, event_date, radius, purpose, legal_basis, codename, stage, created_at) VALUES
  ('0417', 'org_demo', 'usr_analista', 'Av. Paulista, entrada norte', -23.56157, -46.65607, '2026-12-18', 300, 'protecao_executiva', 'lgpd_art7_ix', 'ALFA-3', 4, '2026-12-11T21:31:40Z'),
  ('0416', 'org_demo', 'usr_analista', 'Teatro, saída de artistas', -23.56031, -46.65757, '2026-12-14', 300, 'avanco_de_evento', 'lgpd_art7_ix', 'BRAVO-1', 5, '2026-12-08T14:00:00Z'),
  ('0412', 'org_demo', 'usr_analista', 'Hotel, garagem', -23.56249, -46.65443, '2026-12-09', 300, 'protecao_executiva', 'lgpd_art7_ix', 'CHARLIE-2', 5, '2026-12-02T10:00:00Z'),
  ('0409', 'org_demo', 'usr_analista', 'Estádio, túnel de acesso', -23.56294, -46.65688, '2027-01-22', 500, 'avanco_de_evento', 'lgpd_art7_ix', 'DELTA-4', 3, '2026-12-10T09:00:00Z'),
  ('0407', 'org_demo', 'usr_analista', 'Sede corporativa, doca', -23.56086, -46.65404, '2027-01-05', 300, 'protecao_executiva', 'lgpd_art7_i', 'ECHO-5', 2, '2026-12-09T16:00:00Z'),
  ('0403', 'org_demo', 'usr_analista', 'Fórum, entrada lateral', -23.55959, -46.65531, '2027-01-30', 300, 'protecao_executiva', 'lgpd_art7_ix', 'FOXTROT-6', 0, '2026-12-12T11:00:00Z');
