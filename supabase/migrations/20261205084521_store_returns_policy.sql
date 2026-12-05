alter table public.store_settings
  add column returns_information text,
  add constraint store_settings_returns_information_length
    check (returns_information is null or char_length(returns_information) <= 1500);
