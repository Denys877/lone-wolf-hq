-- DRAFT ONLY. Apply after 04-functions.sql and before any battle inserts.
CREATE TRIGGER mlbb_register_battle BEFORE INSERT ON public.mlbb_battles FOR EACH ROW EXECUTE FUNCTION public.mlbb_register_battle();
