-- Phase 13 reviewed migration (NOT applied to real MySQL in this phase).
-- Additive only: nullable district columns on institutional tables.
-- Apply only after explicit approval, on a reviewed backup, with ddl-auto=validate.
-- bb_facility_directory already has district (17-column schema verified in Phase 10E.6); do not add it there.

ALTER TABLE bb_hospitals ADD COLUMN district VARCHAR(255) NULL;
ALTER TABLE bb_blood_banks ADD COLUMN district VARCHAR(255) NULL;
