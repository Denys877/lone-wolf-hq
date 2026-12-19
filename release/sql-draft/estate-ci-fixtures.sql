-- Disposable CI fixtures only; roles are provisioned by workflow.
CREATE TABLE public."Members" (id bigint PRIMARY KEY, is_active boolean NOT NULL, rank text NOT NULL);
INSERT INTO public."Members" VALUES (1,true,'ALPHA'),(2,false,'ALPHA'),(3,true,'RECRUE');
INSERT INTO public."Members" VALUES (4,true,'OFFICER');
ALTER TABLE public."Members" ADD COLUMN telegram_id bigint;
ALTER TABLE public."Members" ADD COLUMN name text;
ALTER TABLE public."Members" ADD COLUMN points integer NOT NULL DEFAULT 0;
UPDATE public."Members" SET name='Fixture '||id;
UPDATE public."Members" SET telegram_id=id+100;
CREATE TABLE public.fortress_state(id integer PRIMARY KEY,locked boolean);
INSERT INTO public.fortress_state VALUES(1,false);
CREATE TABLE public.mlbb_review_config(id integer PRIMARY KEY,officer_id bigint);
INSERT INTO public.mlbb_review_config VALUES(1,NULL);
CREATE TABLE public.fortress_blocks(member_id bigint,until_at timestamptz);
CREATE TABLE public.mlbb_battles(id uuid PRIMARY KEY,member_id bigint NOT NULL,evidence_sha256 text,status text,created_at timestamptz);
CREATE TABLE public.mlbb_compact_report(LIKE public.mlbb_battles INCLUDING ALL);
-- Reproduce the production postgres default table grants.
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT TRUNCATE,REFERENCES,TRIGGER,MAINTAIN ON TABLES TO anon,authenticated,service_role;
GRANT SELECT,UPDATE ON public.fortress_state TO service_role;
GRANT SELECT ON public.fortress_blocks TO service_role;

-- A pre-existing HQ feature with a different access model. The economy audit
-- must not mistake it for a new estate object or change its grants.
CREATE TABLE public.lw_legacy_fixture(id integer PRIMARY KEY);
INSERT INTO public.lw_legacy_fixture VALUES(1);
GRANT SELECT ON public.lw_legacy_fixture TO authenticated;
CREATE FUNCTION public.lw_legacy_fixture() RETURNS integer LANGUAGE sql AS 'SELECT 1';
GRANT EXECUTE ON FUNCTION public.lw_legacy_fixture() TO authenticated;
