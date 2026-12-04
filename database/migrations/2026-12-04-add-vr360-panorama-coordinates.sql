ALTER TABLE public.media
  ADD COLUMN IF NOT EXISTS anh_360 boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS vi_do numeric(10, 7),
  ADD COLUMN IF NOT EXISTS kinh_do numeric(10, 7);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'media_vi_do_range_chk'
      AND conrelid = 'public.media'::regclass
  ) THEN
    ALTER TABLE public.media
      ADD CONSTRAINT media_vi_do_range_chk
      CHECK (vi_do IS NULL OR vi_do BETWEEN -90 AND 90);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'media_kinh_do_range_chk'
      AND conrelid = 'public.media'::regclass
  ) THEN
    ALTER TABLE public.media
      ADD CONSTRAINT media_kinh_do_range_chk
      CHECK (kinh_do IS NULL OR kinh_do BETWEEN -180 AND 180);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'media_coordinates_pair_chk'
      AND conrelid = 'public.media'::regclass
  ) THEN
    ALTER TABLE public.media
      ADD CONSTRAINT media_coordinates_pair_chk
      CHECK ((vi_do IS NULL) = (kinh_do IS NULL));
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS public.media_360_hotspots (
  id bigserial PRIMARY KEY,
  source_media_id integer NOT NULL
    REFERENCES public.media(id) ON DELETE CASCADE,
  target_media_id integer NOT NULL
    REFERENCES public.media(id) ON DELETE CASCADE,
  yaw numeric(7, 3) NOT NULL CHECK (yaw BETWEEN -180 AND 180),
  pitch numeric(7, 3) NOT NULL CHECK (pitch BETWEEN -90 AND 90),
  tieu_de text,
  thu_tu_hien_thi integer NOT NULL DEFAULT 0 CHECK (thu_tu_hien_thi >= 0),
  CONSTRAINT media_360_hotspots_not_self_chk
    CHECK (source_media_id <> target_media_id)
);

CREATE INDEX IF NOT EXISTS media_360_hotspots_source_order_idx
  ON public.media_360_hotspots (source_media_id, thu_tu_hien_thi, id);
