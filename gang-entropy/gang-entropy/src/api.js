import { supabase } from './supabase';

// استدعاء Edge Function الخاصة بالإدارة (ترسل جلسة المستخدم تلقائياً، والتحقق من الصلاحية يتم في الخادم)
export async function callAdmin(body) {
  const { data, error } = await supabase.functions.invoke('admin-gangs', { body });
  if (error) {
    let msg = 'تعذّر تنفيذ العملية. تأكد من نشر الدالة admin-gangs في Supabase.';
    try { const j = await error.context.json(); if (j?.error) msg = j.error; } catch { /* keep default */ }
    throw new Error(msg);
  }
  if (data?.error) throw new Error(data.error);
  return data;
}
