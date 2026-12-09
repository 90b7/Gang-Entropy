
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
  const [loginOpen, setLoginOpen] = useState(false);
  const [landingNotice, setLandingNotice] = useState('');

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
    const teamMembers = [
      { id: 1, role: 'إدارة المشروع', label: 'ENTROPY MANAGEMENT' },
      { id: 2, role: 'إدارة العصابات', label: 'GANGS MANAGEMENT' },
      { id: 3, role: 'الإشراف والمتابعة', label: 'SUPERVISION' },
      { id: 4, role: 'صناعة المحتوى', label: 'CONTENT TEAM' }
    ];

    return (
      <main className="entropy-landing" dir="rtl">
        <style>{`
          .entropy-landing{position:relative;min-height:100vh;overflow:hidden;background:#07090e;color:#f5f1e8;font-family:inherit;isolation:isolate}
          .entropy-landing *{box-sizing:border-box}
          .landing-video{position:absolute;inset:0;width:100%;height:100%;min-height:100vh;object-fit:cover;z-index:-3}
          .landing-shade{position:absolute;inset:0;z-index:-2;background:linear-gradient(180deg,rgba(3,5,9,.65),rgba(3,5,9,.35) 38%,#080a10 94%),linear-gradient(90deg,rgba(3,5,9,.55),transparent 50%,rgba(3,5,9,.55))}
          .landing-nav{position:relative;z-index:3;display:flex;align-items:center;justify-content:space-between;gap:18px;width:min(1200px,92%);margin:auto;padding:24px 0}
          .landing-brand{display:flex;align-items:center;gap:13px;color:#d6b56d;letter-spacing:2px;font-weight:800}
          .landing-brand small{display:block;color:#c7c0b2;font-size:10px;letter-spacing:3px;margin-top:4px}
          .landing-nav-actions{display:flex;gap:10px;align-items:center}
          .landing-btn{border:1px solid rgba(214,181,109,.65);border-radius:5px;padding:12px 22px;background:rgba(7,9,14,.55);color:#e7d3a1;font-weight:700;cursor:pointer;transition:transform .25s,background .25s,box-shadow .25s}
          .landing-btn:hover{transform:translateY(-3px);background:rgba(214,181,109,.15);box-shadow:0 8px 28px rgba(214,181,109,.16)}
          .landing-btn.primary{background:linear-gradient(135deg,#c9a65d,#8c6a2e);color:#111;border-color:#d9bd7d}
          .landing-hero{position:relative;z-index:1;min-height:calc(100vh - 90px);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:30px 20px 110px}
          .landing-kicker{color:#d6b56d;letter-spacing:5px;font-size:11px;font-weight:700;margin:22px 0 12px}
          .landing-title{font-family:Georgia,serif;font-size:clamp(42px,8vw,88px);letter-spacing:clamp(4px,1.5vw,13px);line-height:1;margin:0;color:#f5e7c6;text-shadow:0 8px 35px #000,0 0 35px rgba(214,181,109,.16)}
          .landing-subtitle{color:#d2c9b8;letter-spacing:4px;font-size:clamp(10px,1.5vw,14px);margin:22px 0 34px}
          .landing-divider{width:100px;height:1px;background:linear-gradient(90deg,transparent,#d6b56d,transparent);margin:0 auto 30px}
          .landing-hero-actions{display:flex;gap:12px;flex-wrap:wrap;justify-content:center}
          .landing-scroll{position:absolute;bottom:26px;display:flex;flex-direction:column;align-items:center;gap:9px;color:#c8b98f;font-size:10px;letter-spacing:3px;animation:landingFloat 2.8s ease-in-out infinite}
          .landing-scroll span{font-size:20px}
          .landing-team{position:relative;z-index:1;padding:90px 5vw 100px;background:linear-gradient(180deg,#080a10,#0c1018 45%,#07090e)}
          .landing-section-head{text-align:center;margin:0 auto 48px;max-width:700px}
          .landing-section-head p{color:#d6b56d;font-size:11px;letter-spacing:4px;margin:0 0 12px}
          .landing-section-head h2{font-size:clamp(27px,4vw,42px);margin:0;color:#f1e7d1}
          .landing-section-head span{display:block;width:76px;height:2px;background:#b8944e;margin:20px auto}
          .landing-section-head small{color:#a8a39a;font-size:14px}
          .landing-team-grid{width:min(1100px,100%);margin:auto;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px}
          .landing-person{position:relative;overflow:hidden;min-height:270px;padding:24px 18px;border:1px solid rgba(214,181,109,.2);border-radius:9px;background:linear-gradient(150deg,rgba(28,33,43,.94),rgba(10,13,20,.96));text-align:center;animation:landingFloat 6s ease-in-out infinite;transition:transform .3s,border-color .3s,box-shadow .3s}
          .landing-person:nth-child(2){animation-delay:-1.5s}.landing-person:nth-child(3){animation-delay:-3s}.landing-person:nth-child(4){animation-delay:-4.5s}
          .landing-person:hover{transform:translateY(-10px) scale(1.025);border-color:rgba(214,181,109,.75);box-shadow:0 18px 45px rgba(0,0,0,.35),0 0 25px rgba(214,181,109,.1);animation-play-state:paused}
          .landing-avatar{width:116px;height:116px;border-radius:50%;margin:4px auto 22px;display:grid;place-items:center;border:1px solid rgba(214,181,109,.55);background:radial-gradient(circle at 50% 30%,#42404a,#171a22 62%,#0a0c12);box-shadow:0 0 0 7px rgba(214,181,109,.045),0 12px 30px #000;color:#d6b56d;font-family:Georgia,serif;font-size:29px}
          .landing-person h3{font-size:18px;margin:0 0 8px;color:#f0e5ce}.landing-person p{font-size:12px;letter-spacing:2px;color:#c3a66c;margin:0}
          .landing-footer{border-top:1px solid rgba(214,181,109,.12);padding:24px;text-align:center;color:#888477;font-size:11px;letter-spacing:2px;background:#07090e}
          .landing-modal{position:fixed;inset:0;z-index:20;display:grid;place-items:center;padding:20px;background:rgba(0,0,0,.72);backdrop-filter:blur(7px)}
          .landing-login-card{position:relative;width:min(440px,100%);padding:34px 30px;border:1px solid rgba(214,181,109,.48);border-radius:10px;background:linear-gradient(145deg,rgba(20,24,32,.97),rgba(7,9,14,.98));box-shadow:0 25px 90px #000}
          .landing-login-card .login-logo{display:flex;justify-content:center;margin-bottom:12px}.landing-login-card h2{text-align:center;color:#f0e5ce;margin:8px 0}.landing-login-card .muted{text-align:center;color:#aaa397;margin:0 0 18px}
          .landing-login-card label{display:block;color:#d5c7a8;font-size:13px;margin:14px 0}.landing-login-card input{display:block;width:100%;margin-top:8px;padding:13px;border:1px solid rgba(214,181,109,.25);border-radius:5px;background:#0b0e15;color:#fff;outline:none}.landing-login-card input:focus{border-color:#c6a45e;box-shadow:0 0 0 3px rgba(198,164,94,.1)}
          .landing-login-card .gold-button{width:100%;margin-top:10px}.landing-login-card small{display:block;text-align:center;color:#aaa397;margin-top:16px;line-height:1.7}.landing-close{position:absolute;left:14px;top:12px;border:0;background:transparent;color:#d6b56d;font-size:25px;cursor:pointer}
          .landing-notice{position:fixed;z-index:30;bottom:24px;left:50%;transform:translateX(-50%);background:#171b24;border:1px solid #b8944e;color:#f0dfb8;padding:13px 20px;border-radius:6px;box-shadow:0 10px 35px #000;max-width:90%;text-align:center}
          @keyframes landingFloat{0%,100%{translate:0 0}50%{translate:0 -8px}}
          @media(max-width:850px){.landing-team-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
          @media(max-width:520px){.landing-nav{align-items:flex-start}.landing-brand{font-size:12px}.landing-nav-actions{gap:6px}.landing-btn{padding:10px 12px;font-size:12px}.landing-team{padding:65px 5vw}.landing-team-grid{gap:12px}.landing-person{min-height:230px;padding:18px 10px}.landing-avatar{width:90px;height:90px}.landing-person h3{font-size:15px}}
          @media(prefers-reduced-motion:reduce){.landing-person,.landing-scroll{animation:none}.landing-btn,.landing-person{transition:none}}
        `}</style>

        <video className="landing-video" autoPlay muted loop playsInline preload="auto" aria-hidden="true">
          <source src="/videos/login-bg.mp4" type="video/mp4" />
        </video>
        <div className="landing-shade" />

        <nav className="landing-nav">
          <div className="landing-brand">
            <EntropyLogo />
            <div>GANG ENTROPY<small>THE WORLD OF ENTROPY</small></div>
          </div>
          <div className="landing-nav-actions">
            <button className="landing-btn" onClick={() => setLoginOpen(true)}>تسجيل الدخول</button>
            <button className="landing-btn primary" onClick={() => setLandingNotice('إنشاء الحسابات متاح عن طريق إدارة Entropy فقط.')}>إنشاء حساب</button>
          </div>
        </nav>

        <section className="landing-hero">
          <div className="landing-kicker">WELCOME TO THE FRONTIER</div>
          <h1 className="landing-title">GANG ENTROPY</h1>
          <p className="landing-subtitle">A NEW ERA. A NEW LEGACY.</p>
          <div className="landing-divider" />
          <div className="landing-hero-actions">
            <button className="landing-btn primary" onClick={() => setLoginOpen(true)}>دخول البوابة</button>
            <button className="landing-btn" onClick={() => document.getElementById('entropy-team')?.scrollIntoView({ behavior: 'smooth' })}>القائمون على العمل</button>
          </div>
          <div className="landing-scroll"><span>⌄</span> SCROLL TO DISCOVER</div>
        </section>

        <section className="landing-team" id="entropy-team">
          <div className="landing-section-head">
            <p>THE PEOPLE BEHIND ENTROPY</p>
            <h2>القائمون على العمل</h2>
            <span />
            <small>فريق يقف خلف التجربة، ويصنع تفاصيل هذا العالم.</small>
          </div>
          <div className="landing-team-grid">
            {teamMembers.map(member => (
              <article className="landing-person" key={member.id}>
                <div className="landing-avatar">GE</div>
                <h3>{member.role}</h3>
                <p>{member.label}</p>
              </article>
            ))}
          </div>
        </section>

        <footer className="landing-footer">GANG ENTROPY · BUILT ON LEGACY</footer>

        {loginOpen && (
          <div className="landing-modal" onMouseDown={e => { if (e.target === e.currentTarget) setLoginOpen(false); }}>
            <form className="landing-login-card" onSubmit={signIn}>
              <button type="button" className="landing-close" aria-label="إغلاق" onClick={() => setLoginOpen(false)}>×</button>
              <div className="login-logo"><EntropyLogo /></div>
              <p className="eyebrow" style={{ textAlign: 'center' }}>GANG ENTROPY</p>
              <h2>تسجيل الدخول</h2>
              <p className="muted">اختر طريقك إلى عالم Entropy</p>
              <div className="gold-line" />
              <label>البريد الإلكتروني
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="username" />
              </label>
              <label>كلمة المرور
                <input type="password" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password" />
              </label>
              {error && <div className="error">{error}</div>}
              {notice && <div className="notice">{notice}</div>}
              <button className="gold-button" disabled={busy}>{busy ? 'جارٍ الدخول...' : 'دخول البوابة'}</button>
              <small>الحسابات ينشئها مدير النظام، ولا يوجد تسجيل عام.</small>
            </form>
          </div>
        )}

        {landingNotice && <div className="landing-notice" role="status">{landingNotice}<button onClick={() => setLandingNotice('')} style={{ marginRight: 14, background: 'none', border: 0, color: '#d6b56d', cursor: 'pointer' }}>×</button></div>}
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
