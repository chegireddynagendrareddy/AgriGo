-- Supabase Seed Data for AgriGo
-- Make sure pgcrypto is enabled for password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Insert Categories (using static UUIDs for easy referencing)
INSERT INTO public.categories (id, name, description, image) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Vegetables', 'Fresh and green farm vegetables', 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=500&q=80'),
  ('22222222-2222-2222-2222-222222222222', 'Fruits', 'Sweet, organic, and tree-ripened fruits', 'https://images.unsplash.com/photo-1619546813926-a78fa6372cd2?auto=format&fit=crop&w=500&q=80'),
  ('33333333-3333-3333-3333-333333333333', 'Grains', 'Freshly harvested wheat, rice, and cereals', 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=500&q=80'),
  ('44444444-4444-4444-4444-444444444444', 'Pulses', 'Rich source of protein lentils and beans', 'https://images.unsplash.com/photo-1547050605-2f228e965bd4?auto=format&fit=crop&w=500&q=80'),
  ('55555555-5555-5555-5555-555555555555', 'Spices', 'Aromatic Indian spices directly from growers', 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=500&q=80'),
  ('66666666-6666-6666-6666-666666666666', 'Dairy Products', 'Fresh cow milk, butter, ghee, and paneer', 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=500&q=80'),
  ('77777777-7777-7777-7777-777777777777', 'Organic Products', 'Certified 100% natural organic goods', 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=500&q=80'),
  ('88888888-8888-8888-8888-888888888888', 'Seeds', 'High-germination agricultural crop seeds', 'https://images.unsplash.com/photo-1447078806655-4092956f9863?auto=format&fit=crop&w=500&q=80'),
  ('99999999-9999-9999-9999-999999999999', 'Farm Products', 'Farm utilities, fertilizers, and compost', 'https://images.unsplash.com/photo-1589923188900-85dae523342b?auto=format&fit=crop&w=500&q=80'),
  ('00000000-0000-0000-0000-000000000000', 'Other', 'Miscellaneous agricultural items', 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=500&q=80')
ON CONFLICT (id) DO UPDATE SET 
  name = EXCLUDED.name, 
  description = EXCLUDED.description, 
  image = EXCLUDED.image;

-- 2. Insert Mock Users in auth.users
-- Password is 'password123' for all three
-- A. Mock Approved Farmer
INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, role, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, aud, confirmation_token)
VALUES (
  'abcdefab-1234-5678-abcd-efabcdefabcd',
  '00000000-0000-0000-0000-000000000000',
  'farmer1@agrigo.com',
  crypt('password123', gen_salt('bf')),
  now(),
  'authenticated',
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Nagendra Reddy","phone":"+919876543210","role":"farmer"}',
  now(),
  now(),
  'authenticated',
  ''
) ON CONFLICT (id) DO NOTHING;

-- B. Mock Customer
INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, role, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, aud, confirmation_token)
VALUES (
  'bcdefabc-1234-5678-abcd-efabcdefabcd',
  '00000000-0000-0000-0000-000000000000',
  'customer1@agrigo.com',
  crypt('password123', gen_salt('bf')),
  now(),
  'authenticated',
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Venkat Sai","phone":"+919876543211","role":"customer"}',
  now(),
  now(),
  'authenticated',
  ''
) ON CONFLICT (id) DO NOTHING;

-- C. Platform Admin
INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, role, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, aud, confirmation_token)
VALUES (
  'cdefabcd-1234-5678-abcd-efabcdefabcd',
  '00000000-0000-0000-0000-000000000000',
  'chegireddynagendrareddy@gmail.com',
  crypt('password123', gen_salt('bf')),
  now(),
  'authenticated',
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Nagendra Reddy","phone":"+919876543212","role":"admin"}',
  now(),
  now(),
  'authenticated',
  ''
) ON CONFLICT (id) DO NOTHING;

-- NOTE: The triggers will automatically create entries in public.profiles.
-- Let's update roles just in case triggers were not active when running this.
UPDATE public.profiles SET role = 'farmer' WHERE id = 'abcdefab-1234-5678-abcd-efabcdefabcd';
UPDATE public.profiles SET role = 'customer' WHERE id = 'bcdefabc-1234-5678-abcd-efabcdefabcd';
UPDATE public.profiles SET role = 'admin' WHERE id = 'cdefabcd-1234-5678-abcd-efabcdefabcd';

-- 3. Insert Farmer Details
INSERT INTO public.farmers (id, farm_name, location, village, district, state, pincode, farm_type, verification_status)
VALUES (
  'abcdefab-1234-5678-abcd-efabcdefabcd',
  'Nagendra Organic Farm',
  'Vijayawada',
  'Kankipadu',
  'Krishna',
  'Andhra Pradesh',
  '521151',
  'Organic Farming',
  'approved'
) ON CONFLICT (id) DO UPDATE SET
  farm_name = EXCLUDED.farm_name,
  location = EXCLUDED.location,
  village = EXCLUDED.village,
  district = EXCLUDED.district,
  state = EXCLUDED.state,
  pincode = EXCLUDED.pincode,
  farm_type = EXCLUDED.farm_type,
  verification_status = EXCLUDED.verification_status;

-- 4. Insert Mock Products for Nagendra Organic Farm
INSERT INTO public.products (id, farmer_id, category_id, name, description, price, unit, stock_quantity, minimum_order_quantity, organic, harvest_date, status, image_url) VALUES
  (
    'e1111111-1111-1111-1111-111111111111',
    'abcdefab-1234-5678-abcd-efabcdefabcd',
    '11111111-1111-1111-1111-111111111111',
    'Tomatoes',
    'Fresh, farm-plucked red tomatoes, grown completely organically without harmful chemical pesticides.',
    45.00,
    'kg',
    120.00,
    1.00,
    true,
    CURRENT_DATE - INTERVAL '2 days',
    'active',
    'https://images.unsplash.com/photo-1595855759920-86582396756a?auto=format&fit=crop&w=500&q=80'
  ),
  (
    'e2222222-2222-2222-2222-222222222222',
    'abcdefab-1234-5678-abcd-efabcdefabcd',
    '11111111-1111-1111-1111-111111111111',
    'Potatoes',
    'Premium quality starchy potatoes, perfect for daily kitchen use. Harvested from nutrient-rich riverbed soil.',
    30.00,
    'kg',
    250.00,
    2.00,
    false,
    CURRENT_DATE - INTERVAL '5 days',
    'active',
    'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=500&q=80'
  ),
  (
    'e3333333-3333-3333-3333-333333333333',
    'abcdefab-1234-5678-abcd-efabcdefabcd',
    '11111111-1111-1111-1111-111111111111',
    'Onions',
    'Fresh pink onions with long shelf life and excellent pungency. Sun-dried and graded for top quality.',
    40.00,
    'kg',
    300.00,
    2.00,
    false,
    CURRENT_DATE - INTERVAL '7 days',
    'active',
    'https://images.unsplash.com/photo-1508747705-3de1064db2a7?auto=format&fit=crop&w=500&q=80'
  ),
  (
    'e4444444-4444-4444-4444-444444444444',
    'abcdefab-1234-5678-abcd-efabcdefabcd',
    '11111111-1111-1111-1111-111111111111',
    'Green Chillies',
    'Spicy and vibrant green chillies, handpicked fresh daily. Ideal for spices and hot seasoning.',
    60.00,
    'kg',
    50.00,
    0.50,
    true,
    CURRENT_DATE - INTERVAL '1 day',
    'active',
    'https://images.unsplash.com/photo-1588252317543-e489fa47dbec?auto=format&fit=crop&w=500&q=80'
  ),
  (
    'e5555555-5555-5555-5555-555555555555',
    'abcdefab-1234-5678-abcd-efabcdefabcd',
    '33333333-3333-3333-3333-333333333333',
    'Sona Masoori Rice',
    'Premium aged Sona Masoori raw rice, lightweight and aromatic. Direct from the paddy fields of Krishna basin.',
    65.00,
    'kg',
    1000.00,
    10.00,
    true,
    CURRENT_DATE - INTERVAL '30 days',
    'active',
    'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=500&q=80'
  ),
  (
    'e6666666-6666-6666-6666-666666666666',
    'abcdefab-1234-5678-abcd-efabcdefabcd',
    '33333333-3333-3333-3333-333333333333',
    'Sharbati Wheat Flour',
    'Freshly ground, whole wheat Sharbati Atta. High in fiber and protein, makes soft rotis.',
    45.00,
    'kg',
    500.00,
    5.00,
    true,
    CURRENT_DATE - INTERVAL '15 days',
    'active',
    'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=500&q=80'
  ),
  (
    'e7777777-7777-7777-7777-777777777777',
    'abcdefab-1234-5678-abcd-efabcdefabcd',
    '55555555-5555-5555-5555-555555555555',
    'Organic Turmeric Powder',
    'High curcumin-content turmeric, stone-ground to preserve flavor, color, and antiseptic benefits.',
    180.00,
    'kg',
    80.00,
    0.25,
    true,
    CURRENT_DATE - INTERVAL '45 days',
    'active',
    'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?auto=format&fit=crop&w=500&q=80'
  ),
  (
    'e8888888-8888-8888-8888-888888888888',
    'abcdefab-1234-5678-abcd-efabcdefabcd',
    '22222222-2222-2222-2222-222222222222',
    'Organic Alphonso Mangoes',
    'Fresh, naturally ripened Alphonso mangoes. Extremely sweet, rich, and juicy.',
    150.00,
    'kg',
    150.00,
    1.00,
    true,
    CURRENT_DATE - INTERVAL '3 days',
    'active',
    'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=500&q=80'
  ),
  (
    'e9999999-9999-9999-9999-999999999999',
    'abcdefab-1234-5678-abcd-efabcdefabcd',
    '66666666-6666-6666-6666-666666666666',
    'A2 Desi Cow Ghee',
    'Traditional Bilona method ghee prepared from grass-fed Desi cows. Rich aroma and granular texture.',
    750.00,
    'kg',
    60.00,
    0.50,
    true,
    CURRENT_DATE - INTERVAL '10 days',
    'active',
    'https://images.unsplash.com/photo-1627914842512-42a176846985?auto=format&fit=crop&w=500&q=80'
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  price = EXCLUDED.price,
  unit = EXCLUDED.unit,
  stock_quantity = EXCLUDED.stock_quantity,
  minimum_order_quantity = EXCLUDED.minimum_order_quantity,
  organic = EXCLUDED.organic,
  harvest_date = EXCLUDED.harvest_date,
  status = EXCLUDED.status,
  image_url = EXCLUDED.image_url;
