-- =====================================================================
-- إنشاء حساب الإدارة (مرة واحدة فقط)
--
-- الخطوة 1 (من الواجهة، وليس من SQL):
--   Supabase Dashboard > Authentication > Users > Add user > Create new user
--     Email    : admin@gang-entropy.vercel.app      (اسم الدخول سيكون: admin)
--     Password : اختر كلمة مرور قوية (لا تكتبها في أي ملف)
--     فعّل "Auto Confirm User"
--
-- الخطوة 2: شغّل الأمر التالي في SQL Editor.
-- (إذا غيّرت اسم المستخدم، غيّره هنا وفي الإيميل أيضاً)
-- =====================================================================

insert into public.profiles (user_id, role, gang_id, username)
select id, 'admin', null, 'admin'
from auth.users
where email = 'admin@gang-entropy.vercel.app'
on conflict (user_id) do update
set role = 'admin', gang_id = null, username = 'admin';

-- تحقّق: يجب أن يظهر صف واحد بصلاحية admin
select p.username, p.role, u.email
from public.profiles p join auth.users u on u.id = p.user_id
where p.role = 'admin';
