-- Review draft; disposable database only.
begin;
insert into clan_empire.item_templates(id,slot,rarity,min_level,strength,defense,endurance)
select s.slot||'_'||t.rarity,s.slot,t.rarity,t.min_level,
 case when s.stat='strength' then t.power else 0 end,
 case when s.stat='defense' then t.power else 0 end,
 case when s.stat='endurance' then t.power else 0 end
from (values ('helmet','defense'),('armor','defense'),('weapon','strength'),('gloves','strength'),('shield','defense'),('boots','endurance'),('amulet','endurance'),('ring','strength'),('artifact','endurance')) s(slot,stat)
cross join (values ('common',1,3),('uncommon',10,8),('rare',25,15),('epic',50,30),('legendary',100,60)) t(rarity,min_level,power);
commit;
