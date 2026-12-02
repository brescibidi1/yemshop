-- Development only. Run on a disposable local Supabase instance.
insert into public.categories (slug, name, sort_order, is_visible) values
  ('baskets', 'Baskets', 10, true),
  ('escarpins', 'Escarpins', 20, true),
  ('t-shirts', 'T-shirts', 30, true),
  ('casquettes', 'Casquettes', 40, true),
  ('sacoches', 'Sacoches', 50, true),
  ('portefeuilles', 'Portefeuilles', 60, true);

insert into public.products (category_id, slug, name, reference, regular_price_xof, promotional_price_xof, description, availability)
select categories.id, sample.slug, sample.name, sample.reference, sample.price, sample.promo, sample.description, sample.availability::public.catalog_availability
from (values
  ('baskets', 'dev-basket', 'Basket atelier', 'DEV-01', 24000, 22000, array['Basket basse à lacets.'], 'available'),
  ('t-shirts', 'dev-t-shirt', 'T-shirt atelier', 'DEV-02', 8500, null, null, 'confirmation'),
  ('casquettes', 'dev-casquette', 'Casquette atelier', 'DEV-03', 6500, null, null, 'confirmation'),
  ('sacoches', 'dev-sacoche', 'Sacoche atelier', 'DEV-04', 12500, null, null, 'confirmation')
) as sample(category, slug, name, reference, price, promo, description, availability)
join public.categories on categories.slug = sample.category;

insert into public.product_options (product_id, code, name)
select products.id, sample.code, sample.name from (values
  ('DEV-01', 'pointure', 'Pointure'), ('DEV-01', 'couleur', 'Couleur'),
  ('DEV-02', 'taille', 'Taille'), ('DEV-04', 'couleur', 'Couleur')
) as sample(reference, code, name) join public.products on products.reference = sample.reference;

insert into public.product_option_values (product_id, option_id, label)
select options.product_id, options.id, unnest(sample.labels)
from (values
  ('pointure', array['40', '41']), ('couleur', array['Noir', 'Écru']), ('taille', array['S', 'M'])
) as sample(code, labels) join public.product_options options using (code);

insert into public.product_images (product_id, asset_path, alt_text, sort_order, is_primary, presentation)
select id, asset_path, alt, rank, rank = 0, presentation::public.image_presentation
from public.products cross join (values
  ('/images/TRK-01.webp', 'Basket de profil', 0, 'photo'),
  ('/images/TRK-01-detail.webp', 'Détail de la basket', 1, 'detail')
) as imgs(asset_path, alt, rank, presentation) where reference = 'DEV-01';

insert into public.product_variants (product_id, reference, option_value_ids, regular_price_xof, stock_quantity, availability)
select p.id, sample.variant, array(
  select v.id from public.product_option_values v where v.product_id = p.id and v.label = any(sample.labels)
), sample.price, sample.stock, sample.availability::public.catalog_availability
from (values
  ('DEV-01', 'DEV-01-40-N', array['40','Noir'], null, 3, 'available'),
  ('DEV-01', 'DEV-01-41-E', array['41','Écru'], 25000, 0, 'unavailable'),
  ('DEV-02', 'DEV-02-M', array['M'], null, null, null),
  ('DEV-03', 'DEV-03-BASE', array[]::text[], null, null, null),
  ('DEV-04', 'DEV-04-N', array['Noir'], null, null, null)
) as sample(product, variant, labels, price, stock, availability)
join public.products p on p.reference = sample.product;

insert into public.product_specifications (product_id, label, value)
select id, 'Fermeture', 'Lacets' from public.products where reference = 'DEV-01';
insert into public.product_highlights (product_id, body)
select id, 'Semelle épaisse' from public.products where reference = 'DEV-01';
