import React, { useState } from 'react';
import { supabase } from './supabase';
import { callAdmin } from './api';
import { Shield, Settings, Ban, Check, KeyRound, Upload, Plus } from 'lucide-react';

const BUCKET = 'gang-logos';
const TYPES = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };

// بطاقة العصابة + لوحة إدارتها (تعديل البيانات، الشعار، الإيقاف/التفعيل، الحساب)
export default function GangManager({ gang, account, onChanged, onError }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState(gang.name);
  const [leader, setLeader] = useState(gang.leader_name || '');
  const [color, setColor] = useState(gang.color || '#c69b45');
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');

  const suspended = gang.status === 'suspended';

  async function run(fn, okMsg) {
    setBusy(true); onError('');
    try { await fn(); await onChanged(okMsg); }
    catch (err) { onError(err.message || 'تعذر تنفيذ العملية.'); }
    setBusy(false);
  }

  const save = e => { e.preventDefault(); run(async () => {
    const { error } = await supabase.from('gangs')
      .update({ name: name.trim(), leader_name: leader.trim() || null, color }).eq('id', gang.id);
    if (error) throw new Error(error.code === '23505' ? 'اسم العصابة مستخدم مسبقاً.' : 'تعذر حفظ بيانات العصابة.');
  }, 'تم حفظ بيانات العصابة.'); };

  const uploadLogo = e => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    if (!TYPES[file.type]) return onError('صيغة الشعار يجب أن تكون PNG أو JPG أو WEBP.');
    if (file.size > 2 * 1024 * 1024) return onError('حجم الشعار يجب ألا يتجاوز 2 ميغابايت.');
    run(async () => {
      const path = `${gang.id}/${Date.now()}.${TYPES[file.type]}`;
      const { error: ue } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
      if (ue) throw new Error('تعذر رفع الشعار.');
      const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
      const { error: de } = await supabase.from('gangs').update({ logo_url: data.publicUrl }).eq('id', gang.id);
      if (de) { await supabase.storage.from(BUCKET).remove([path]); throw new Error('تعذر حفظ الشعار.'); }
      const marker = `/${BUCKET}/`;
      if (gang.logo_url && gang.logo_url.includes(marker)) {
        await supabase.storage.from(BUCKET).remove([decodeURIComponent(gang.logo_url.split(marker)[1])]);
      }
    }, 'تم رفع الشعار.');
  };

  const toggle = () => run(
    () => callAdmin({ action: 'set_status', gang_id: gang.id, status: suspended ? 'active' : 'suspended' }),
    suspended ? 'تم تفعيل العصابة.' : 'تم إيقاف العصابة.');

  const createAccount = e => { e.preventDefault(); run(async () => {
    await callAdmin({ action: 'create_account', gang_id: gang.id, username: user, password: pass });
    setUser(''); setPass('');
  }, 'تم إنشاء حساب العصابة.'); };

  const resetPassword = e => { e.preventDefault(); run(async () => {
    await callAdmin({ action: 'reset_password', gang_id: gang.id, password: pass });
    setPass('');
  }, 'تم تغيير كلمة المرور.'); };

  return <>
    <div className="gang-card" style={{ borderColor: gang.color || undefined }}>
      {gang.logo_url ? <img className="logo" src={gang.logo_url} alt="" /> : <Shield size={18}/>}
      <div className="grow"><b>{gang.name}</b>{gang.leader_name && <small>{gang.leader_name}</small>}</div>
      {suspended && <span className="tag off">موقوفة</span>}
      <button type="button" className="ghost" onClick={() => setOpen(o => !o)} aria-label="إدارة العصابة"><Settings size={16}/></button>
    </div>
    {open && <div className="gang-editor">
      <form className="entry-form" onSubmit={save}>
        <div className="row">
          <input value={name} onChange={e => setName(e.target.value)} placeholder="اسم العصابة" required/>
          <input value={leader} onChange={e => setLeader(e.target.value)} placeholder="اسم القائد"/>
          <input type="color" value={color} onChange={e => setColor(e.target.value)} title="لون العصابة"/>
        </div>
        <button disabled={busy}><Check size={16}/> حفظ التعديلات</button>
      </form>
      <h3>الشعار</h3>
      <label className="ghost file-btn"><Upload size={16}/> رفع شعار (PNG / JPG / WEBP حتى 2MB)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={uploadLogo} disabled={busy} hidden/></label>
      <h3>الحالة</h3>
      <div className="actions"><button type="button" className="ghost" disabled={busy} onClick={toggle}>{suspended ? <><Check size={16}/> تفعيل العصابة</> : <><Ban size={16}/> إيقاف العصابة</>}</button></div>
      <h3>الحساب</h3>
      {account
        ? <form className="entry-form" onSubmit={resetPassword}>
            <p className="muted">اسم المستخدم: <b dir="ltr">{account.username}</b></p>
            <div className="row"><input type="password" autoComplete="new-password" value={pass} onChange={e => setPass(e.target.value)} placeholder="كلمة مرور جديدة (8 أحرف على الأقل)" required/></div>
            <button disabled={busy}><KeyRound size={16}/> تغيير كلمة المرور</button>
          </form>
        : <form className="entry-form" onSubmit={createAccount}>
            <div className="row">
              <input dir="ltr" autoCapitalize="none" value={user} onChange={e => setUser(e.target.value)} placeholder="اسم المستخدم" required/>
              <input type="password" autoComplete="new-password" value={pass} onChange={e => setPass(e.target.value)} placeholder="كلمة المرور (8 أحرف على الأقل)" required/>
            </div>
            <button disabled={busy}><Plus size={16}/> إنشاء حساب للعصابة</button>
          </form>}
    </div>}
  </>;
}

