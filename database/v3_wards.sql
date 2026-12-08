-- v3: UC names sort by number (UC-81 … UC-93, UC-119, UC-122) wherever pages use .order("name").
create collation if not exists numeric (provider = icu, locale = 'und-u-kn-true');
alter table union_councils alter column name type varchar(255) collate numeric;
-- Ward categorisation (attendance is still per UC and circle). Applied with database/v3_wards.js.
alter table participants add column if not exists ward text;
alter table participants add column if not exists full_name_ur text; -- filled by database/v3_urdu_names.js
