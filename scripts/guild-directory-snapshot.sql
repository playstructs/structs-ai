-- Public guild facts only. Run with psql -X -qAt -v ON_ERROR_STOP=1.
-- No writes, player roster, signing data or operator credentials are exported.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout = '10s';
SELECT jsonb_pretty(jsonb_build_object(
  'observed_at', now(),
  'chain', (SELECT jsonb_agg(to_jsonb(c)) FROM structs.current_block c),
  'guilds', (SELECT jsonb_agg(to_jsonb(s) ORDER BY s.guild_index) FROM (
    SELECT g.id, g.index AS guild_index, g.name AS onchain_name,
      COALESCE(NULLIF(g.name, ''), gm.name, g.id) AS display_name,
      g.endpoint, g.primary_reactor_id, g.entry_substation_id,
      g.join_infusion_minimum::text, g.entry_rank::text,
      g.join_by_rank_purchase_enabled,
      g.updated_at AS chain_row_updated_at,
      gm.name AS metadata_name, gm.description, gm.tag, gm.language,
      gm.webapp, gm.website, gm.socials, gm.status,
      gm.updated_at AS metadata_updated_at,
      (SELECT count(*)::text FROM structs.player p WHERE p.guild_id = g.id) AS member_count
    FROM structs.guild g LEFT JOIN structs.guild_meta gm ON gm.id = g.id
  ) s),
  'orphan_metadata_ids', (SELECT COALESCE(jsonb_agg(gm.id), '[]'::jsonb)
    FROM structs.guild_meta gm LEFT JOIN structs.guild g ON g.id = gm.id
    WHERE g.id IS NULL)
));
COMMIT;
