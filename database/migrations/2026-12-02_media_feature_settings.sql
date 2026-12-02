CREATE TABLE IF NOT EXISTS public."media_feature_settings" (
  setting_key text PRIMARY KEY,
  media_id bigint NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public."media_feature_items" (
  setting_key text NOT NULL,
  media_id bigint NOT NULL,
  display_order integer NOT NULL CHECK (display_order >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (setting_key, media_id),
  UNIQUE (setting_key, display_order)
);

INSERT INTO public."media_feature_items"
  (setting_key, media_id, display_order, updated_at)
SELECT setting_key, media_id, 0, updated_at
FROM public."media_feature_settings"
ON CONFLICT (setting_key, media_id) DO NOTHING;
