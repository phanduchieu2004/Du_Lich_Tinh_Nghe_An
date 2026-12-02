-- Adds a dedicated active status to festival records.
-- Existing festivals remain active until an administrator changes their status.
BEGIN;

ALTER TABLE public.vhttdl_le_hoi
  ADD COLUMN IF NOT EXISTS trang_thai BOOLEAN NOT NULL DEFAULT TRUE;

COMMIT;
