
import React, { useEffect, useState } from 'react';
import { supabase, isConfigured } from './supabase';
import EntropyEffects, { EntropyLogo } from './EntropyEffects';
import {
  Shield,
  Users,
  LogOut,
  Plus,
  RefreshCw,
  LockKeyhole,
  Swords
} from 'lucide-react';

export default function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [gang, setGang] = useState(null);
  const [entries, setEntries] = useState([]);
  const [gangs, setGangs] = useState([]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [gangName, setGangName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, next) => setSession(next)
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) {
      loadDashboard();
    } else {
      setProfile(null);
      setGang(null);
      setEntries([]);
      setGangs([]);
    }
  }, [session]);

  async function loadDashboard() {
    if (!supabase || !session) return;

    setError('');

    const { data: p, error: pe } = await supabase
      .from('profiles')
      .select('user_id, role, gang_id, gangs(id, name)')
      .eq('user_id', session.user.id)
      .single();

    if (pe) {
      setError(`تعذر تحميل ملف الحساب: ${pe.message}`);
      return;
    }

    setProfile(p);
    setGang(p.gangs);

    if (p.role === 'admin') {
      const [
        { data: gs, error: ge },
        { data: es, error: ee }
      ] = await Promise.all([
        supabase
          .from('gangs')
          .select('id,name,created_at')
          .order('created_at', { ascending: false }),

        supabase
          .from('gang_entries')
          .select('id,title,details,status,created_at,gangs(name)')
          .order('created_at', { ascending: false })
      ]);

      if (ge || ee) {
        setError(`تعذر تحميل بيانات الإدارة: ${(ge || ee).message}`);
      }

      setGangs(gs || []);
      setEntries(es || []);
    } else {
      const { data: es, error: ee } = await supabase
        .from('gang_entries')
        .select('id,title,details,status,created_at')
        .order('created_at', { ascending: false });

      if (ee) {
        setError(`تعذر تحميل بيانات العصابة: ${ee.message}`);
      }

      setEntries(es || []);
    }
  }

  async function signIn(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });

      if (loginError) {
        setError(`خطأ تسجيل الدخول: ${loginError.message}`);
      } else {
        console.log('LOGIN SUCCESS:', data.user);
        setNotice('تم تسجيل الدخول بنجاح.');
      }
    } catch (err) {
      setError(`حدث خطأ: ${err.message}`);
    }

    setBusy(false);
  }

  async function signOut() {
    await supabase.auth.signOut();
  }

  async function addEntry(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');

    const { error: e1 } = await supabase
      .from('gang_entries')
      .insert({ title, details });

    if (e1) {
      setError(`لم نتمكن من إضافة السجل: ${e1.message}`);
    } else {
      setTitle('');
      setDetails('');
      setNotice('تمت إضافة السجل.');
      await loadDashboard();
    }

    setBusy(false);
  }

  async function addGang(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');

    const { error: e1 } = await supabase
      .from('gangs')
      .insert({ name: gangName });

    if (e1) {
      setError(`تعذرت إضافة العصابة: ${e1.message}`);
    } else {
      setGangName('');
      setNotice(
        'تمت إضافة العصابة. أنشئ حسابها من Supabase Auth ثم اربطه بالعصابة في profiles.'
      );
      await loadDashboard();
    }

    setBusy(false);
  }

  if (!isConfigured) {
    return (
      <main className="setup entropy-theme">
        <EntropyEffects />
        <div className="panel setup-panel">
          <EntropyLogo />
          <p className="eyebrow">GANG ENTROPY</p>
          <h1>بوابة إدارة العصابات</h1>
          <p>الواجهة جاهزة، وباقي ربطها بقاعدة Supabase.</p>
          <div className="hint">
            انسخ ملف <b>.env.example</b> إلى <b>.env</b>،
            ثم أضف رابط مشروع Supabase ومفتاح anon / publishable.
            لا تضع service_role هنا أبداً.
          </div>
        </div>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="setup entropy-theme">
        <EntropyEffects />
        <form className="panel login" onSubmit={signIn}>
          <div className="login-logo">
            <EntropyLogo />
          </div>
          <p className="eyebrow">GANG ENTROPY</p>
          <h1>تسجيل الدخول</h1>
          <p className="muted">بوابتك الرسمية لإدارة العصابات</p>

          <div className="gold-line" />

          <label>
            البريد الإلكتروني
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </label>

          <label>
            كلمة المرور
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </label>

          {error && <div className="error">{error}</div>}
          {notice && <div className="notice">{notice}</div>}

          <button className="gold-button" disabled={busy}>
            {busy ? 'جارٍ الدخول...' : 'دخول البوابة'}
          </button>

          <small>
            الحسابات ينشئها مدير النظام، ولا يوجد تسجيل عام.
          </small>
        </form>
      </main>
    );
  }

  return (
    <main className="app-shell entropy-theme">
      <EntropyEffects />

      <header className="topbar">
        <div className="brand">
          <EntropyLogo className="header-logo" />
          <div>
            <b>GANG ENTROPY</b>
            <small>بوابة إدارة العصابات</small>
          </div>
        </div>

        <div className="user">
          <span>
            {profile?.role === 'admin'
              ? 'الإدارة'
              : gang?.name || 'حساب عصابة'}
          </span>
          <button className="ghost" onClick={signOut}>
            <LogOut size={17} /> خروج
          </button>
        </div>
      </header>

      <section className="welcome">
        <div>
          <p className="eyebrow">CONTROL PANEL</p>
          <h1>
            {profile?.role === 'admin'
              ? 'لوحة تحكم الإدارة'
              : `مرحباً، ${gang?.name || 'بك'}`}
          </h1>
          <p>إدارة منظمة وآمنة ضمن نظام Entropy</p>
        </div>
        <button className="ghost" onClick={loadDashboard}>
          <RefreshCw size={16} /> تحديث
        </button>
      </section>

      {error && <div className="error wide">{error}</div>}
      {notice && <div className="notice">{notice}</div>}

      {profile?.role === 'admin' && (
        <section className="panel section">
          <div className="section-title">
            <Users />
            <div>
              <h2>العصابات</h2>
              <p>إضافة العصابات وإدارة حساباتها</p>
            </div>
          </div>

          <form className="inline-form" onSubmit={addGang}>
            <input
              value={gangName}
              onChange={e => setGangName(e.target.value)}
              placeholder="اسم العصابة الجديدة"
              required
            />
            <button className="gold-button" disabled={busy}>
              <Plus size={17} /> إضافة عصابة
            </button>
          </form>

          <div className="gang-grid">
            {gangs.map(g => (
              <div className="gang-card entropy-interactive" key={g.id}>
                <Shield size={18} />
                <b>{g.name}</b>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="panel section">
        <div className="section-title">
          <LockKeyhole />
          <div>
            <h2>
              {profile?.role === 'admin'
                ? 'سجلات جميع العصابات'
                : 'سجلات العصابة'}
            </h2>
            <p>
              {profile?.role === 'admin'
                ? 'عرض شامل حسب صلاحيات الإدارة'
                : 'لا يمكن لحسابك الاطلاع على بيانات العصابات الأخرى'}
            </p>
          </div>
        </div>

        <form className="entry-form" onSubmit={addEntry}>
          <input
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="عنوان السجل"
            required
          />
          <textarea
            value={details}
            onChange={e => setDetails(e.target.value)}
            placeholder="التفاصيل..."
            rows="3"
          />
          <button className="gold-button" disabled={busy}>
            <Plus size={17} /> إضافة سجل
          </button>
        </form>

        <div className="entries">
          {entries.map(item => (
            <article
              className="entry entropy-interactive"
              key={item.id}
            >
              <div>
                <b>{item.title}</b>
                {profile?.role === 'admin' && (
                  <span className="tag">
                    {item.gangs?.name || 'غير محدد'}
                  </span>
                )}
              </div>
              <p>{item.details}</p>
              <small>
                {new Date(item.created_at).toLocaleString('ar-SA')}
              </small>
            </article>
          ))}

          {!entries.length && (
            <p className="empty">لا توجد سجلات حتى الآن.</p>
          )}
        </div>
      </section>

      <footer>
        GANG ENTROPY <span>نظام إدارة العصابات</span>
      </footer>
    </main>
  );
}
