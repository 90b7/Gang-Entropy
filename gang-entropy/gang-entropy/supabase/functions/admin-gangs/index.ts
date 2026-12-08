// Edge Function: admin-gangs
// تنفّذ العمليات التي تحتاج صلاحية service_role (إنشاء حسابات Auth، الإيقاف، إعادة كلمة المرور).
// مفتاح service_role يُحقن تلقائياً في بيئة الدالة من Supabase، ولا يُكتب في أي ملف.
// لا يستطيع استدعاءها إلا مستخدم صلاحيته admin.
import { createClient } from 'npm:@supabase/supabase-js@2';

const DOMAIN = Deno.env.get('USERNAME_EMAIL_DOMAIN') ?? 'gang-entropy.vercel.app';
const ORIGIN = Deno.env.get('ALLOWED_ORIGIN') ?? '*';

const cors = {
  'Access-Control-Allow-Origin': ORIGIN,
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const USERNAME_RE = /^[a-z0-9_.-]{3,32}$/;
const COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const BAN_FOREVER = '876000h';

const admin = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  { auth: { autoRefreshToken: false, persistSession: false } },
);

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });
}
const fail = (message: string, status = 400) => json({ error: message }, status);

async function log(userId: string, action: string, gangId: string | null, details: Record<string, unknown>) {
  await admin.from('activity_logs').insert({ user_id: userId, action, gang_id: gangId, details });
}

function checkPassword(pw: unknown): string | null {
  if (typeof pw !== 'string' || pw.length < 8 || pw.length > 72) return 'كلمة المرور يجب أن تكون بين 8 و72 حرفاً.';
  return null;
}

function checkUsername(u: unknown): string | null {
  if (typeof u !== 'string' || !USERNAME_RE.test(u.trim().toLowerCase()))
    return 'اسم المستخدم: من 3 إلى 32 حرفاً إنجليزياً صغيراً أو أرقاماً أو (_ . -).';
  return null;
}

async function createAccount(gangId: string, usernameRaw: string, password: string) {
  const username = usernameRaw.trim().toLowerCase();
  const { data: taken } = await admin.from('profiles').select('user_id').eq('username', username).maybeSingle();
  if (taken) return { error: 'اسم المستخدم مستخدم مسبقاً.' };

  const { data: created, error: ce } = await admin.auth.admin.createUser({
    email: `${username}@${DOMAIN}`,
    password,
    email_confirm: true,
    user_metadata: { username },
  });
  if (ce || !created?.user) return { error: 'تعذّر إنشاء الحساب: ' + (ce?.message ?? 'خطأ غير معروف') };

  const { error: pe } = await admin.from('profiles').upsert(
    { user_id: created.user.id, role: 'gang', gang_id: gangId, username },
    { onConflict: 'user_id' },
  );
  if (pe) {
    await admin.auth.admin.deleteUser(created.user.id);
    return { error: 'تعذّر ربط الحساب بالعصابة.' };
  }
  return { userId: created.user.id, username };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return fail('Method not allowed', 405);

  // 1) تحقق من الهوية والصلاحية
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!token) return fail('غير مسجّل الدخول.', 401);
  const { data: u, error: ue } = await admin.auth.getUser(token);
  if (ue || !u?.user) return fail('جلسة غير صالحة.', 401);
  const adminId = u.user.id;
  const { data: me } = await admin.from('profiles').select('role').eq('user_id', adminId).maybeSingle();
  if (me?.role !== 'admin') return fail('هذه العملية للإدارة فقط.', 403);

  let body: any;
  try { body = await req.json(); } catch { return fail('طلب غير صالح.'); }

  try {
    switch (body.action) {
      // إنشاء عصابة جديدة + حسابها
      case 'create_gang': {
        const name = String(body.name ?? '').trim();
        if (name.length < 1 || name.length > 80) return fail('اسم العصابة مطلوب (حتى 80 حرفاً).');
        const color = body.color ? String(body.color) : '#c69b45';
        if (!COLOR_RE.test(color)) return fail('لون غير صالح.');
        const leader = body.leader_name ? String(body.leader_name).trim().slice(0, 80) : null;
        const e1 = checkUsername(body.username); if (e1) return fail(e1);
        const e2 = checkPassword(body.password); if (e2) return fail(e2);

        const { data: gang, error: ge } = await admin.from('gangs')
          .insert({ name, color, leader_name: leader }).select().single();
        if (ge) return fail(ge.code === '23505' ? 'اسم العصابة مستخدم مسبقاً.' : 'تعذّر إنشاء العصابة.');

        const acc = await createAccount(gang.id, body.username, body.password);
        if ('error' in acc) {
          await admin.from('gangs').delete().eq('id', gang.id);
          return fail(acc.error!);
        }
        await log(adminId, 'gang.create', gang.id, { name, username: acc.username });
        return json({ ok: true, gang, username: acc.username });
      }

      // إنشاء حساب لعصابة موجودة بلا حساب
      case 'create_account': {
        const gangId = String(body.gang_id ?? '');
        const e1 = checkUsername(body.username); if (e1) return fail(e1);
        const e2 = checkPassword(body.password); if (e2) return fail(e2);
        const { data: gang } = await admin.from('gangs').select('id,name').eq('id', gangId).maybeSingle();
        if (!gang) return fail('العصابة غير موجودة.', 404);
        const { data: existing } = await admin.from('profiles').select('user_id').eq('gang_id', gangId).limit(1);
        if (existing && existing.length) return fail('لهذه العصابة حساب بالفعل. استخدم إعادة تعيين كلمة المرور.', 409);
        const acc = await createAccount(gangId, body.username, body.password);
        if ('error' in acc) return fail(acc.error!);
        await log(adminId, 'account.create', gangId, { name: gang.name, username: acc.username });
        return json({ ok: true, username: acc.username });
      }

      // إيقاف / تفعيل العصابة (يحجب الدخول ويحجب البيانات عبر RLS)
      case 'set_status': {
        const gangId = String(body.gang_id ?? '');
        const status = body.status;
        if (status !== 'active' && status !== 'suspended') return fail('حالة غير صالحة.');
        const { data: gang, error: ge } = await admin.from('gangs')
          .update({ status }).eq('id', gangId).select('id,name').maybeSingle();
        if (ge || !gang) return fail('العصابة غير موجودة.', 404);
        const { data: profs } = await admin.from('profiles').select('user_id').eq('gang_id', gangId).eq('role', 'gang');
        for (const p of profs ?? []) {
          await admin.auth.admin.updateUserById(p.user_id, { ban_duration: status === 'suspended' ? BAN_FOREVER : 'none' });
        }
        await log(adminId, status === 'suspended' ? 'gang.suspend' : 'gang.activate', gangId, { name: gang.name });
        return json({ ok: true });
      }

      // إعادة تعيين كلمة مرور حساب العصابة
      case 'reset_password': {
        const gangId = String(body.gang_id ?? '');
        const e2 = checkPassword(body.password); if (e2) return fail(e2);
        const { data: prof } = await admin.from('profiles').select('user_id,username')
          .eq('gang_id', gangId).eq('role', 'gang').limit(1).maybeSingle();
        if (!prof) return fail('لا يوجد حساب لهذه العصابة.', 404);
        const { error: re } = await admin.auth.admin.updateUserById(prof.user_id, { password: body.password });
        if (re) return fail('تعذّر تغيير كلمة المرور.');
        await log(adminId, 'account.reset_password', gangId, { username: prof.username });
        return json({ ok: true });
      }

      default:
        return fail('عملية غير معروفة.');
    }
  } catch (_e) {
    return fail('خطأ داخلي في الخادم.', 500);
  }
});
