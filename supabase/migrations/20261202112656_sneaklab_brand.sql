alter table public.store_settings alter column store_name set default 'SneakLab';
update public.store_settings set store_name = 'SneakLab' where store_name = 'YEM/SHOP';
