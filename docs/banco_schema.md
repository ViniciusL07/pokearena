| table_name        | column_name      | data_type                | is_nullable | column_default    |
| ----------------- | ---------------- | ------------------------ | ----------- | ----------------- |
| battles           | id               | uuid                     | NO          | gen_random_uuid() |
| battles           | user_id          | uuid                     | NO          | auth.uid()        |
| battles           | team_id          | uuid                     | YES         | null              |
| battles           | result           | text                     | NO          | null              |
| battles           | turns            | integer                  | NO          | 0                 |
| battles           | created_at       | timestamp with time zone | NO          | now()             |
| battles           | run_id           | uuid                     | YES         | null              |
| battles           | npc_index        | integer                  | YES         | null              |
| game_config       | key              | text                     | NO          | null              |
| game_config       | value            | numeric                  | NO          | null              |
| game_config       | label            | text                     | NO          | null              |
| game_config       | group_name       | text                     | NO          | 'geral'::text     |
| gyms              | id               | smallint                 | NO          | null              |
| gyms              | kind             | text                     | NO          | 'gym'::text       |
| gyms              | name             | text                     | NO          | null              |
| gyms              | type             | text                     | YES         | null              |
| gyms              | badge_name       | text                     | YES         | null              |
| gyms              | synergy_required | integer                  | NO          | 0                 |
| gyms              | trainers         | jsonb                    | NO          | '[]'::jsonb       |
| inventory         | user_id          | uuid                     | NO          | auth.uid()        |
| inventory         | item_key         | text                     | NO          | null              |
| inventory         | quantity         | integer                  | NO          | 0                 |
| items             | key              | text                     | NO          | null              |
| items             | name             | text                     | NO          | null              |
| items             | kind             | text                     | NO          | null              |
| items             | price            | integer                  | NO          | null              |
| items             | value            | numeric                  | NO          | null              |
| items             | sort_order       | integer                  | NO          | 0                 |
| owned_pokemon     | id               | uuid                     | NO          | gen_random_uuid() |
| owned_pokemon     | user_id          | uuid                     | NO          | auth.uid()        |
| owned_pokemon     | pokemon_id       | integer                  | NO          | null              |
| owned_pokemon     | nickname         | text                     | YES         | null              |
| owned_pokemon     | level            | integer                  | NO          | 5                 |
| owned_pokemon     | xp               | integer                  | NO          | 0                 |
| owned_pokemon     | ability          | text                     | YES         | null              |
| owned_pokemon     | moves            | ARRAY                    | NO          | '{}'::text[]      |
| owned_pokemon     | created_at       | timestamp with time zone | NO          | now()             |
| pokedex_entries   | user_id          | uuid                     | NO          | auth.uid()        |
| pokedex_entries   | pokemon_id       | integer                  | NO          | null              |
| pokedex_entries   | obtained_at      | timestamp with time zone | NO          | now()             |
| pokemon_catalog   | pokemon_id       | integer                  | NO          | null              |
| pokemon_catalog   | rarity           | text                     | NO          | 'common'::text    |
| pokemon_catalog   | catch_difficulty | text                     | NO          | 'easy'::text      |
| profiles          | id               | uuid                     | NO          | null              |
| profiles          | username         | text                     | NO          | null              |
| profiles          | created_at       | timestamp with time zone | NO          | now()             |
| profiles          | is_admin         | boolean                  | NO          | false             |
| profiles          | money            | integer                  | NO          | 0                 |
| profiles          | synergy_points   | integer                  | NO          | 0                 |
| ranking_jogadores | user_id          | uuid                     | YES         | null              |
| ranking_jogadores | username         | text                     | YES         | null              |
| ranking_jogadores | vitorias         | integer                  | YES         | null              |
| ranking_jogadores | vitorias_elite   | integer                  | YES         | null              |
| ranking_jogadores | insignias        | integer                  | YES         | null              |
| ranking_jogadores | especies         | integer                  | YES         | null              |
| runs              | id               | uuid                     | NO          | gen_random_uuid() |
| runs              | user_id          | uuid                     | NO          | auth.uid()        |
| runs              | team_id          | uuid                     | YES         | null              |
| runs              | kind             | text                     | NO          | 'normal'::text    |
| runs              | gym_id           | smallint                 | YES         | null              |
| runs              | status           | text                     | NO          | 'active'::text    |
| runs              | result           | text                     | YES         | null              |
| runs              | npc_index        | integer                  | NO          | 1                 |
| runs              | total_npcs       | integer                  | NO          | null              |
| runs              | base_level       | integer                  | NO          | null              |
| runs              | candy_key        | text                     | YES         | null              |
| runs              | legendary_event  | boolean                  | NO          | false             |
| runs              | xp_earned        | integer                  | NO          | 0                 |
| runs              | money_earned     | integer                  | NO          | 0                 |
| runs              | defeated         | jsonb                    | NO          | '[]'::jsonb       |
| runs              | state            | jsonb                    | NO          | '{}'::jsonb       |
| runs              | created_at       | timestamp with time zone | NO          | now()             |
| runs              | finished_at      | timestamp with time zone | YES         | null              |
| team_members      | id               | uuid                     | NO          | gen_random_uuid() |
| team_members      | team_id          | uuid                     | NO          | null              |
| team_members      | owned_pokemon_id | uuid                     | NO          | null              |
| team_members      | position         | smallint                 | NO          | null              |
| teams             | id               | uuid                     | NO          | gen_random_uuid() |
| teams             | user_id          | uuid                     | NO          | auth.uid()        |
| teams             | name             | text                     | NO          | null              |
| teams             | created_at       | timestamp with time zone | NO          | now()             |
| teams             | synergy_points   | numeric                  | NO          | 0                 |
| tm_catalog        | tm_number        | smallint                 | NO          | null              |
| tm_catalog        | move_key         | text                     | NO          | null              |
| tm_catalog        | price            | integer                  | NO          | 2000              |
| tutor_catalog     | move_key         | text                     | NO          | null              |
| tutor_catalog     | price            | integer                  | NO          | 5000              |
| tutor_catalog     | min_species      | integer                  | NO          | 0                 |
| tutor_catalog     | min_badges       | integer                  | NO          | 0                 |
| tutor_catalog     | sort_order       | integer                  | NO          | 0                 |
| user_badges       | user_id          | uuid                     | NO          | auth.uid()        |
| user_badges       | gym_id           | smallint                 | NO          | null              |
| user_badges       | obtained_at      | timestamp with time zone | NO          | now()             |
| user_tms          | user_id          | uuid                     | NO          | auth.uid()        |
| user_tms          | tm_number        | smallint                 | NO          | null              |
| user_tms          | obtained_at      | timestamp with time zone | NO          | now()             |
| user_tutors       | user_id          | uuid                     | NO          | auth.uid()        |
| user_tutors       | move_key         | text                     | NO          | null              |
| user_tutors       | obtained_at      | timestamp with time zone | NO          | now()             |
| tablename       | policyname           | cmd    | qual                                                                                                                             | with_check                                                                                                                                                                                                                                                                               |
| --------------- | -------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| battles         | battles_delete_own   | DELETE | (user_id = ( SELECT auth.uid() AS uid))                                                                                          | null                                                                                                                                                                                                                                                                                     |
| battles         | battles_insert_own   | INSERT | null                                                                                                                             | (user_id = ( SELECT auth.uid() AS uid))                                                                                                                                                                                                                                                  |
| battles         | battles_select_all   | SELECT | true                                                                                                                             | null                                                                                                                                                                                                                                                                                     |
| game_config     | config_admin         | ALL    | is_admin()                                                                                                                       | is_admin()                                                                                                                                                                                                                                                                               |
| game_config     | config_select        | SELECT | true                                                                                                                             | null                                                                                                                                                                                                                                                                                     |
| gyms            | gyms_admin           | ALL    | is_admin()                                                                                                                       | is_admin()                                                                                                                                                                                                                                                                               |
| gyms            | gyms_select          | SELECT | true                                                                                                                             | null                                                                                                                                                                                                                                                                                     |
| inventory       | inventory_own        | ALL    | (user_id = ( SELECT auth.uid() AS uid))                                                                                          | (user_id = ( SELECT auth.uid() AS uid))                                                                                                                                                                                                                                                  |
| items           | items_admin          | ALL    | is_admin()                                                                                                                       | is_admin()                                                                                                                                                                                                                                                                               |
| items           | items_select         | SELECT | true                                                                                                                             | null                                                                                                                                                                                                                                                                                     |
| owned_pokemon   | owned_own            | ALL    | (user_id = ( SELECT auth.uid() AS uid))                                                                                          | (user_id = ( SELECT auth.uid() AS uid))                                                                                                                                                                                                                                                  |
| pokedex_entries | pokedex_delete_own   | DELETE | (user_id = ( SELECT auth.uid() AS uid))                                                                                          | null                                                                                                                                                                                                                                                                                     |
| pokedex_entries | pokedex_insert_own   | INSERT | null                                                                                                                             | (user_id = ( SELECT auth.uid() AS uid))                                                                                                                                                                                                                                                  |
| pokedex_entries | pokedex_select       | SELECT | true                                                                                                                             | null                                                                                                                                                                                                                                                                                     |
| pokemon_catalog | catalog_admin        | ALL    | is_admin()                                                                                                                       | is_admin()                                                                                                                                                                                                                                                                               |
| pokemon_catalog | catalog_select       | SELECT | true                                                                                                                             | null                                                                                                                                                                                                                                                                                     |
| profiles        | profiles_select      | SELECT | true                                                                                                                             | null                                                                                                                                                                                                                                                                                     |
| profiles        | profiles_update_own  | UPDATE | (id = ( SELECT auth.uid() AS uid))                                                                                               | (id = ( SELECT auth.uid() AS uid))                                                                                                                                                                                                                                                       |
| runs            | runs_own             | ALL    | (user_id = ( SELECT auth.uid() AS uid))                                                                                          | (user_id = ( SELECT auth.uid() AS uid))                                                                                                                                                                                                                                                  |
| team_members    | members_all_own      | ALL    | (EXISTS ( SELECT 1<br>   FROM teams t<br>  WHERE ((t.id = team_members.team_id) AND (t.user_id = ( SELECT auth.uid() AS uid))))) | ((EXISTS ( SELECT 1<br>   FROM teams t<br>  WHERE ((t.id = team_members.team_id) AND (t.user_id = ( SELECT auth.uid() AS uid))))) AND (EXISTS ( SELECT 1<br>   FROM owned_pokemon o<br>  WHERE ((o.id = team_members.owned_pokemon_id) AND (o.user_id = ( SELECT auth.uid() AS uid)))))) |
| teams           | teams_all_own        | ALL    | (user_id = ( SELECT auth.uid() AS uid))                                                                                          | (user_id = ( SELECT auth.uid() AS uid))                                                                                                                                                                                                                                                  |
| tm_catalog      | tm_catalog_admin     | ALL    | is_admin()                                                                                                                       | is_admin()                                                                                                                                                                                                                                                                               |
| tm_catalog      | tm_catalog_select    | SELECT | true                                                                                                                             | null                                                                                                                                                                                                                                                                                     |
| tutor_catalog   | tutor_catalog_admin  | ALL    | is_admin()                                                                                                                       | is_admin()                                                                                                                                                                                                                                                                               |
| tutor_catalog   | tutor_catalog_select | SELECT | true                                                                                                                             | null                                                                                                                                                                                                                                                                                     |
| user_badges     | badges_delete_own    | DELETE | (user_id = ( SELECT auth.uid() AS uid))                                                                                          | null                                                                                                                                                                                                                                                                                     |
| user_badges     | badges_insert_own    | INSERT | null                                                                                                                             | (user_id = ( SELECT auth.uid() AS uid))                                                                                                                                                                                                                                                  |
| user_badges     | badges_select        | SELECT | true                                                                                                                             | null                                                                                                                                                                                                                                                                                     |
| user_tms        | user_tms_own         | ALL    | (user_id = ( SELECT auth.uid() AS uid))                                                                                          | (user_id = ( SELECT auth.uid() AS uid))                                                                                                                                                                                                                                                  |
| user_tutors     | user_tutors_own      | ALL    | (user_id = ( SELECT auth.uid() AS uid))                                                                                          | (user_id = ( SELECT auth.uid() AS uid))                                                                                                                                                                                                                                                  |