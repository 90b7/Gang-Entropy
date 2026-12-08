// تسجيل الدخول باسم مستخدم: يُحوَّل داخلياً إلى بريد ثابت الصيغة لأن Supabase Auth يعتمد البريد.
// يجب أن يطابق هذا النطاق قيمة USERNAME_EMAIL_DOMAIN في الـ Edge Function وملف create_admin.sql.
export const USERNAME_EMAIL_DOMAIN = 'gang-entropy.vercel.app';

export function usernameToEmail(input) {
  const v = String(input || '').trim().toLowerCase();
  return v.includes('@') ? v : `${v}@${USERNAME_EMAIL_DOMAIN}`;
}
