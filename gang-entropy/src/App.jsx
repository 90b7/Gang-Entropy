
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
  Trophy,
  Swords,
  TrendingUp,
  History,
  ChevronLeft,
  Crown,
  Target,
  Medal,
  Eye,
  ArrowRight
} from 'lucide-react';

const menuItems = [
  { id: 'myrank', label: 'رانك عصابتك', icon: Shield },
  { id: 'ranking', label: 'رانك العصابات', icon: Trophy },
  { id: 'rivals', label: 'الخصوم', icon: Swords },
  { id: 'progress', label: 'تطور الرانك', icon: TrendingUp },
  { id: 'history', label: 'سجل التغييرات', icon: History }
];

const pageTitles = {
  myrank: 'رانك عصابتك',
  ranking: 'رانك العصابات',
  rivals: 'الخصوم',
  progress: 'تطور الرانك',
  history: 'سجل التغييرات'
};

function ComingSoon({ icon: Icon, title, description }) {
  return (
    <div className="rank-placeholder">
      <div className="rank-placeholder-icon">
        <Icon size={34} />
      </div>
      <span className="coming-soon">قريباً</span>
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  );
}

function MyRankPage({ gang }) {
  return (
    <div className="rank-page">
      <div className="rank-heading">
        <div>
          <p className="eyebrow">GANG RANKING SYSTEM</p>
          <h2>رانك عصابتك</h2>
          <p>تابع رتبة عصابتك ومكانتها بين العصابات</p>
        </div>
        <Shield size={30} />
      </div>

      <div className="rank-main-card">
        <div className="rank-emblem-placeholder">
          <Crown size={48} />
          <span>RANK EMBLEM</span>
        </div>

        <div className="rank-main-info">
          <span className="rank-label">CURRENT RANK</span>
          <h1>لم يتم تحديد الرتبة</h1>
          <p>{gang?.name || 'عصابتك'}</p>
        </div>

        <div className="rank-divider" />

        <div className="rank-info-grid">
          <div>
            <span>النقاط</span>
            <strong>—</strong>
          </div>
          <div>
            <span>الترتيب</span>
            <strong>—</strong>
          </div>
          <div>
            <span>المستوى</span>
            <strong>—</strong>
          </div>
        </div>
      </div>

      <div className="rank-list">
        <div className="rank-list-item">
          <Medal size={22} />
          <div>
            <b>شعار الرتبة</b>
            <p>سيتم إضافة شعارات الرتب لاحقاً</p>
          </div>
        </div>

        <div className="rank-list-item">
          <Target size={22} />
          <div>
            <b>نقاط العصابة</b>
            <p>سيظهر مجموع نقاط عصابتك هنا</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function GangRankPage({ page, gang, entries }) {
  if (page === 'myrank') {
    return <MyRankPage gang={gang} />;
  }

  if (page === 'ranking') {
    return (
      <ComingSoon
        icon={Trophy}
        title="رانك العصابات"
        description="هنا سيظهر ترتيب جميع العصابات حسب نقاطها ورتبها."
      />
    );
  }

  if (page === 'rivals') {
    return (
      <ComingSoon
        icon={Swords}
        title="الخصوم"
        description="هنا ستظهر العصابات المنافسة والتحديات بينها."
      />
    );
  }

  if (page === 'progress') {
    return (
      <ComingSoon
        icon={TrendingUp}
        title="تطور الرانك"
        description="تابع تقدم عصابتك والنقاط التي تحتاجها للوصول إلى الرتبة التالية."
      />
    );
  }

  if (page === 'history') {
    return (
      <div className="rank-page">
        <div className="rank-heading">
          <div>
            <p className="eyebrow">ACTIVITY LOG</p>
            <h2>سجل التغييرات</h2>
            <p>آخر السجلات المسجلة لعصابتك</p>
          </div>
          <History size={30} />
        </div>

        <div className="entries rank-entries">
          {entries.map(item => (
            <article className="entry entropy-interactive" key={item.id}>
              <b>{item.title}</b>
              <p>{item.details}</p>
              <small>
                {new Date(item.created_at).toLocaleString('ar-SA')}
              </small>
            </article>
          ))}

          {!entries.length && (
            <p className="empty">لا توجد تغييرات مسجلة حتى الآن.</p>
          )}
        </div>
      </div>
    );
  }

  return null;
}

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
  const [activePage, setActivePage] = useState('myrank');
  const [previewRank, setPreviewRank] = useState(false);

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
      setActivePage('myrank');
      setPreviewRank(false);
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
        .eq('gang_id', p.gang_id)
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
      <main
        className="setup entropy-theme"
        style={{
          position: 'relative',
          minHeight: '100vh',
          overflow: 'hidden',
          isolation: 'isolate',
          background: 'transparent'
        }}
      >
        <video
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            zIndex: 0,
            pointerEvents: 'none'
          }}
        >
          <source src="/videos/login-bg.mp4" type="video/mp4" />
        </video>

        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(90deg, rgba(0,0,0,.82), rgba(0,0,0,.48), rgba(0,0,0,.78))',
            zIndex: 1,
            pointerEvents: 'none'
          }}
        />

        <div style={{ position: 'relative', zIndex: 2, width: '100%' }}>
          <EntropyEffects />
        </div>

        <form
          className="panel login"
          onSubmit={signIn}
          style={{ position: 'relative', zIndex: 3 }}
        >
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

  if (profile?.role !== 'admin' || previewRank) {
    return (
      <main className="gang-dashboard entropy-theme">
        <EntropyEffects />

        <aside className="gang-sidebar">
          <div className="sidebar-brand">
            <EntropyLogo />
            <div>
              <b>GANG ENTROPY</b>
              <small>RANKED SYSTEM</small>
            </div>
          </div>

          <div className="sidebar-label">القائمة الرئيسية</div>

          <nav className="gang-nav">
            {menuItems.map(item => {
              const Icon = item.icon;

              return (
                <button
                  key={item.id}
                  className={`gang-nav-item ${activePage === item.id ? 'active' : ''}`}
                  onClick={() => setActivePage(item.id)}
                >
                  <Icon size={19} />
                  <span>{item.label}</span>
                  <ChevronLeft className="nav-arrow" size={16} />
                </button>
              );
            })}
          </nav>

          <div className="sidebar-bottom">
            <div className="sidebar-gang">
              <div className="sidebar-gang-mark">
                <Shield size={20} />
              </div>
              <div>
                <small>
                  {profile?.role === 'admin' ? 'وضع المعاينة' : 'العصابة الحالية'}
                </small>
                <b>{gang?.name || (profile?.role === 'admin' ? 'معاينة الإدارة' : 'حساب عصابة')}</b>
              </div>
            </div>

            {profile?.role === 'admin' ? (
              <button
                className="sidebar-logout"
                onClick={() => {
                  setPreviewRank(false);
                  setActivePage('myrank');
                }}
              >
                <ArrowRight size={17} />
                العودة للإدارة
              </button>
            ) : (
              <button className="sidebar-logout" onClick={signOut}>
                <LogOut size={17} />
                تسجيل الخروج
              </button>
            )}
          </div>
        </aside>

        <section className="gang-content">
          {profile?.role === 'admin' && (
            <div className="preview-banner">
              <Eye size={17} />
              أنت الآن في وضع معاينة واجهة العصابات
            </div>
          )}

          <header className="gang-content-top">
            <div>
              <p className="eyebrow">ENTROPY RANKED</p>
              <h1>{pageTitles[activePage]}</h1>
            </div>

            <div className="preview-actions">
              {profile?.role === 'admin' && (
                <button
                  className="gold-button"
                  onClick={() => {
                    setPreviewRank(false);
                    setActivePage('myrank');
                  }}
                >
                  <ArrowRight size={17} />
                  العودة للإدارة
                </button>
              )}

              <button className="ghost" onClick={loadDashboard}>
                <RefreshCw size={16} />
                تحديث
              </button>
            </div>
          </header>

          {error && <div className="error wide">{error}</div>}
          {notice && <div className="notice">{notice}</div>}

          <GangRankPage
            page={activePage}
            gang={gang}
            entries={entries}
          />

          <footer>
            GANG ENTROPY <span>نظام إدارة العصابات</span>
          </footer>
        </section>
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
          <span>الإدارة</span>
          <button className="ghost" onClick={signOut}>
            <LogOut size={17} /> خروج
          </button>
        </div>
      </header>

      <section className="welcome">
        <div>
          <p className="eyebrow">CONTROL PANEL</p>
          <h1>لوحة تحكم الإدارة</h1>
          <p>إدارة منظمة وآمنة ضمن نظام Entropy</p>
        </div>

        <button className="ghost" onClick={loadDashboard}>
          <RefreshCw size={16} /> تحديث
        </button>
      </section>

      <button
        className="gold-button"
        onClick={() => {
          setActivePage('myrank');
          setPreviewRank(true);
        }}
        style={{ marginBottom: '20px' }}
      >
        <Eye size={18} />
        معاينة واجهة الرانك
      </button>

      {error && <div className="error wide">{error}</div>}
      {notice && <div className="notice">{notice}</div>}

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

      <section className="panel section">
        <div className="section-title">
          <LockKeyhole />
          <div>
            <h2>سجلات جميع العصابات</h2>
            <p>عرض شامل حسب صلاحيات الإدارة</p>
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
            <article className="entry entropy-interactive" key={item.id}>
              <div>
                <b>{item.title}</b>
                <span className="tag">
                  {item.gangs?.name || 'غير محدد'}
                </span>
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
