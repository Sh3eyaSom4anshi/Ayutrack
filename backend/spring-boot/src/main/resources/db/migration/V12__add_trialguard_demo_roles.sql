INSERT INTO roles (name, description)
SELECT 'CLINICAL_MONITOR', 'Clinical monitor overseeing assigned-site visits, protocol adherence, and data quality'
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE name = 'CLINICAL_MONITOR');

INSERT INTO roles (name, description)
SELECT 'PHARMACOVIGILANCE', 'Pharmacovigilance officer reviewing adverse events, SAEs, causality, and safety signals'
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE name = 'PHARMACOVIGILANCE');

INSERT INTO roles (name, description)
SELECT 'ETHICS_COMMITTEE', 'Ethics committee reviewer overseeing approvals, protocol amendments, consent, and safety oversight'
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE name = 'ETHICS_COMMITTEE');

INSERT INTO roles (name, description)
SELECT 'REGULATOR', 'Regulator with read-only oversight of trials, compliance status, safety reports, and permitted audit logs'
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE name = 'REGULATOR');
