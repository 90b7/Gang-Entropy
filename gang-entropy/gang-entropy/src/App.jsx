
import React, { useEffect, useState } from 'react';
import { supabase, isConfigured } from './supabase';
import { usernameToEmail } from './auth';
import { callAdmin } from './api';
import GangManager from './GangManager';
import EntropyEffects, { EntropyLogo } from './EntropyEffects';
import {
  Users, LogOut, Plus, RefreshCw, LockKeyhole,
  Trophy, Shield, Swords, TrendingUp, History,
  ChevronLeft, LayoutDashboard, Crown, ArrowUp,
  ArrowDown
} from 'lucide-react';

const menuItems = [
  { id: 'myrank', label: 'رانك عصابتك', icon: Shield },
  { id: 'ranking', label: 'رانك العصابات', icon: Trophy },
  { id: 'rivals', label: 'الخصوم', icon: Swords },
  { id: 'progress', label: 'تطور الرانك', icon: TrendingUp },
  { id: 'history', label: 'سجل التغييرات', icon: History }
];

function RankPlaceholder({ title, description, icon: Icon }) {
  return (
    <div className="rank-placeholder">
      <div className="rank-placeholder-icon">
        <Icon size={34} />
      </div>
      <p className="eyebrow">ENTROPY RANKED</p>
      <h2>{title}</h2>
      <p>{description}</p>
      <span className="coming-soon">سيتم تجهيز هذا القسم قريباً</span>
    </div>
  );
}

function GangRankPage({ section, gang, entries }) {
  const current = menuItems.find(item => item.id === section);
  const Icon = current?.icon || Trophy;

  if (section === 'myrank') {
    return (
      <section className="rank-page">
        <div className="rank-heading">
          <div>
            <p className="eyebrow">YOUR GANG RANK</p>
            <h1>رانك عصابتك</h1>
            <p>تابع رتبة عصابتك وتقدمها في المنافسة</p>
          </div>
          <Shield size={34} />
        </div>

        <div className="rank-main-card">
          <div className="rank-emblem-placeholder">
            <Crown size={58} />
          </div>
          <p className="eyebrow">CURRENT RANK</p>
          <h2>لم يتم تحديد الرتبة</h2>
          <p>سيظهر شعار الرانك هنا بعد تجهيز شعارات الرتب</p>
          <div className="rank-divider" />
          <div className="rank-info-grid">
            <div>
              <small>اسم العصابة</small>
              <b>{gang?.name || 'غير محدد'}</b>
            </div>
            <div>
              <small>النقاط</small>
              <b>—</b>
            </div>
            <div>
              <small>الترتيب</small>
              <b>—</b>
            </div>
          </div>
        </div>

        <RankPlaceholder
          title="تقدم الرانك"
          description="سيظهر هنا شريط التقدم والنقاط المطلوبة للوصول إلى الرتبة التالية."
          icon={TrendingUp}
        />
      </section>
    );
  }

  if (section === 'history') {
    return (
      <section className="rank-page">
        <div className="rank-heading">
          <div>
            <p className="eyebrow">RANK HISTORY</p>
            <h1>سجل التغييرات</h1>
            <p>متابعة السجلات والتغييرات الخاصة بعصابتك</p>
          </div>
          <History size={34} />
        </div>

        <div className="rank-list">
          {entries.map(item => (
            <article className="rank-list-item" key={item.id}>
              <div className="rank-list-icon">
                <History size={20} />
              </div>
              <div className="rank-list-content">
                <b>{item.title}</b>
                <p>{item.details || 'لا توجد تفاصيل'}</p>
                <small>
                  {new Date(item.created_at).toLocaleString('ar-SA')}
                </small>
              </div>
            </article>
          ))}
          {!entries.length && (
            <p className="empty">لا توجد تغييرات أو سجلات حتى الآن.</p>
          )}
        </div>
      </section>
    );
  }

  const descriptions = {
    ranking: 'استعرض رتب العصابات وترتيبها التنافسي وشعاراتها.',
    rivals: 'تابع العصابات المنافسة ومراكزها في الترتيب.',
    progress: 'تابع زيادة ونقصان النقاط وتطور ترتيب عصابتك.'
  };

  return (
    <section className="rank-page">
      <div className="rank-heading">
        <div>
          <p className="eyebrow">ENTROPY RANKED</p>
          <h1>{current?.label}</h1>
          <p>{descriptions[section]}</p>
        </div>
        <Icon size={34} />
      </div>

      <RankPlaceholder
        title={current?.label}
        description={descriptions[section]}
        icon={Icon}
      />
    </section>
  );
}

export default function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [gang, setGang] = useState(null);
  const [entries, setEntries] = useState([]);
  const [gangs, setGangs] = useState([]);
  const [accounts, setAccounts] = useState({});
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [entryType, setEntryType] = useState('');
  const [memberName, setMemberName] = useState('');
  const [entryGangId, setEntryGangId] = useState('');
  const [gangName, setGangName] = useState('');
  const [gangLeader, setGangLeader] = useState('');
  const [gangColor, setGangColor] = useState('#c69b45');
  const [gangUser, setGangUser] = useState('');
  const [gangPass, setGangPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [activeSection, setActiveSection] = useState('myrank');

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
      setAccounts({});
      setActiveSection('myrank');
    }
  }, [session]);

  async function loadDashboard() {
    if (!supabase || !session) return;

    setError('');

    const { data: p, error: pe } = await supabase
      .from('profiles')
      .select('user_id, username, role, gang_id, gangs(id, name, color, logo_url, leader_name, status)')
      .eq('user_id', session.user.id)
      .single();

    if (pe) {
      setError('تعذر تحميل ملف الحساب. تأكد من تنفيذ ملف SQL وإسناد الحساب إلى عصابة أو الإدارة.');
      return;
    }

    setProfile(p);
    setGang(p.gangs);

    if (p.role === 'admin') {
      const [
        { data: gs, error: ge },
        { data: es, error: ee },
        { data: ps, error: pe2 }
      ] = await Promise.all([
        supabase.from('gangs')
          .select('id,name,color,logo_url,leader_name,status,created_at')
          .order('created_at', { ascending: false }),

        supabase.from('gang_entries')
          .select('id,title,details,status,entry_type,member_name,created_at,gangs(name)')
          .order('created_at', { ascending: false }),

        supabase.from('profiles')
          .select('user_id,username,gang_id')
          .eq('role', 'gang')
          .not('gang_id', 'is', null)
      ]);

      if (ge || ee || pe2) {
        setError('تعذر تحميل بيانات الإدارة.');
      }

      setGangs(gs || []);
      setEntries(es || []);
      setAccounts(Object.fromEntries((ps || []).map(a => [a.gang_id, a])));
    } else if (!p.gang_id) {
      setEntries([]);
      setError('حسابك غير مرتبط بعصابة بعد. تواصل مع الإدارة.');
    } else if (p.gangs?.status === 'suspended') {
      setEntries([]);
      setError('تم إيقاف حساب عصابتك. تواصل مع الإدارة.');
    } else {
      const { data: es, error: ee } = await supabase
        .from('gang_entries')
        .select('id,title,details,status,entry_type,member_name,created_at')
        .order('created_at', { ascending: false });

      if (ee) {
        setError('تعذر تحميل بيانات العصابة.');
      }

      setEntries(es || []);
    }
  }

  async function signIn(e) {
    e.preventDefault();
    setBusy(true);
    setError('');

    const { error: e1 } = await supabase.auth.signInWithPassword({
      email: usernameToEmail(username),
      password
    });

    if (e1) {
      setError(/banned/i.test(e1.message || '')
        ? 'هذا الحساب موقوف. تواصل مع الإدارة.'
        : 'بيانات الدخول غير صحيحة أو الحساب غير مفعّل.');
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

    const payload = {
      title,
      details,
      entry_type: entryType.trim() || 'عام',
      member_name: memberName.trim() || null
    };

    if (profile?.role === 'admin') {
      payload.gang_id = entryGangId;
    }

    const { error: e1 } = await supabase
      .from('gang_entries')
      .insert(payload);

    if (e1) {
      setError('لم نتمكن من إضافة السجل. تحقق من صلاحيات الحساب.');
    } else {
      setTitle('');
      setDetails('');
      setEntryType('');
      setMemberName('');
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

    try {
      if (gangUser.trim()) {
        await callAdmin({
          action: 'create_gang',
          name: gangName,
          leader_name: gangLeader,
          color: gangColor,
          username: gangUser,
          password: gangPass
        });

        setNotice('تمت إضافة العصابة وإنشاء حسابها.');
      } else {
        const { error: e1 } = await supabase
          .from('gangs')
          .insert({
            name: gangName.trim(),
            leader_name: gangLeader.trim() || null,
            color: gangColor
          });

        if (e1) {
          throw new Error('تعذرت إضافة العصابة.');
        }

        setNotice('تمت إضافة العصابة. افتح إدارتها لإنشاء حسابها.');
      }

      setGangName('');
      setGangLeader('');
      setGangUser('');
      setGangPass('');
      await loadDashboard();
    } catch (err) {
      setError(err.message || 'تعذرت إضافة العصابة.');
    }

    setBusy(false);
  }

  const isAdmin = profile?.role === 'admin';
  const suspended = !isAdmin && (
    !profile?.gang_id || gang?.status === 'suspended'
  );

  if (!isConfigured) {
    return (
      <main className="setup">
        <EntropyEffects />
        <div className="panel setup-panel">
          <EntropyLogo />
          <p className="eyebrow">GANG ENTROPY</p>
          <h1>بوابة إدارة العصابات</h1>
          <p>الواجهة جاهزة، وباقي ربطها بقاعدة Supabase.</p>
          <div className="hint">
            انسخ ملف .env.example إلى .env، ثم أضف رابط مشروع Supabase ومفتاح anon / publishable.
            لا تضع service_role هنا أبداً.
          </div>
        </div>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="setup">
        <EntropyEffects />
        <form className="panel login" onSubmit={signIn}>
          <EntropyLogo />
          <p className="eyebrow">GANG ENTROPY</p>
          <h1>تسجيل الدخول</h1>
          <p className="muted">بوابتك الرسمية لإدارة العصابات</p>

          <label>
            اسم المستخدم
            <input
              type="text"
              dir="ltr"
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="username"
              value={username}
              onChange={e => setUsername(e.target.value)}
              required
            />
          </label>

          <label>
            كلمة المرور
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </label>

          {error && <div className="error">{error}</div>}

          <button disabled={busy}>
            {busy ? 'جارٍ الدخول...' : 'دخول البوابة'}
          </button>

          <small>الحسابات ينشئها مدير النظام، ولا يوجد تسجيل عام.</small>
        </form>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <EntropyEffects />

      <header className="topbar">
        <div className="brand">
          <EntropyLogo className="mini-mark" />
          <div>
            <b>GANG ENTROPY</b>
            <small>بوابة إدارة العصابات</small>
          </div>
        </div>

        <div className="user">
          <span>{isAdmin ? 'الإدارة' : gang?.name || 'حساب عصابة'}</span>
          <button className="ghost" onClick={signOut}>
            <LogOut size={17} /> خروج
          </button>
        </div>
      </header>

      {error && <div className="error wide">{error}</div>}
      {notice && <div className="notice">{notice}</div>}

      {isAdmin ? (
        <>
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

          <section className="panel section">
            <div className="section-title">
              <Users />
              <div>
                <h2>العصابات</h2>
                <p>إضافة العصابات وإدارة حساباتها</p>
              </div>
            </div>

            <form className="entry-form" onSubmit={addGang}>
              <div className="row">
                <input
                  value={gangName}
                  onChange={e => setGangName(e.target.value)}
                  placeholder="اسم العصابة الجديدة"
                  required
                />
                <input
                  value={gangLeader}
                  onChange={e => setGangLeader(e.target.value)}
                  placeholder="اسم القائد"
                />
                <input
                  type="color"
                  value={gangColor}
                  onChange={e => setGangColor(e.target.value)}
                  title="لون العصابة"
                />
              </div>

              <div className="row">
                <input
                  dir="ltr"
                  autoCapitalize="none"
                  value={gangUser}
                  onChange={e => setGangUser(e.target.value)}
                  placeholder="اسم مستخدم الحساب (اختياري)"
                />
                <input
                  type="password"
                  autoComplete="new-password"
                  value={gangPass}
                  onChange={e => setGangPass(e.target.value)}
                  placeholder="كلمة المرور (8 أحرف على الأقل)"
                  required={Boolean(gangUser.trim())}
                />
              </div>

              <button disabled={busy}>
                <Plus size={17} /> إضافة عصابة
              </button>
            </form>

            <div className="gang-grid">
              {gangs.map(g => (
                <GangManager
                  key={g.id}
                  gang={g}
                  account={accounts[g.id]}
                  onChanged={async msg => {
                    setError('');
                    setNotice(msg);
                    await loadDashboard();
                  }}
                  onError={setError}
                />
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
              <select
                value={entryGangId}
                onChange={e => setEntryGangId(e.target.value)}
                required
              >
                <option value="">اختر العصابة</option>
                {gangs.map(g => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>

              <input
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="عنوان السجل"
                required
              />

              <div className="row">
                <input
                  value={entryType}
                  onChange={e => setEntryType(e.target.value)}
                  placeholder="نوع السجل (اختياري)"
                />
                <input
                  value={memberName}
                  onChange={e => setMemberName(e.target.value)}
                  placeholder="العضو المرتبط (اختياري)"
                />
              </div>

              <textarea
                value={details}
                onChange={e => setDetails(e.target.value)}
                placeholder="التفاصيل..."
                rows="3"
              />

              <button disabled={busy}>
                <Plus size={17} /> إضافة سجل
              </button>
            </form>

            <div className="entries">
              {entries.map(item => (
                <article className="entry entropy-interactive" key={item.id}>
                  <div>
                    <b>{item.title}</b>
                    <span className="tag">{item.gangs?.name || 'غير محدد'}</span>
                    {item.entry_type && item.entry_type !== 'عام' && (
                      <span className="tag">{item.entry_type}</span>
                    )}
                    {item.member_name && (
                      <span className="tag">{item.member_name}</span>
                    )}
                  </div>
                  <p>{item.details}</p>
                  <small>{new Date(item.created_at).toLocaleString('ar-SA')}</small>
                </article>
              ))}
              {!entries.length && <p className="empty">لا توجد سجلات حتى الآن.</p>}
            </div>
          </section>
        </>
      ) : (
        <div className="gang-dashboard" dir="rtl">
          <aside className="gang-sidebar">
            <div className="sidebar-brand">
              <EntropyLogo />
              <p>ENTROPY RANKED</p>
            </div>

            <div className="sidebar-label">القائمة الرئيسية</div>

            <nav className="gang-nav">
              {menuItems.map(item => {
                const Icon = item.icon;
                const active = activeSection === item.id;

                return (
                  <button
                    key={item.id}
                    className={`gang-nav-item ${active ? 'active' : ''}`}
                    onClick={() => setActiveSection(item.id)}
                  >
                    <Icon size={19} />
                    <span>{item.label}</span>
                    {active && <ChevronLeft size={17} className="nav-arrow" />}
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
                  <small>العصابة الحالية</small>
                  <b>{gang?.name || 'غير محدد'}</b>
                </div>
              </div>

              <button className="sidebar-logout" onClick={signOut}>
                <LogOut size={17} />
                تسجيل الخروج
              </button>
            </div>
          </aside>

          <div className="gang-content">
            <header className="gang-content-top">
              <div>
                <p className="eyebrow">GANG ENTROPY / RANKED</p>
                <span>مرحباً بعودتك، {gang?.name || 'بك'}</span>
              </div>
              <button className="ghost" onClick={loadDashboard}>
                <RefreshCw size={16} /> تحديث
              </button>
            </header>

            {suspended ? (
              <div className="panel section">
                <h2>الحساب غير متاح</h2>
                <p>تواصل مع الإدارة لمعرفة التفاصيل.</p>
              </div>
            ) : (
              <GangRankPage
                section={activeSection}
                gang={gang}
                entries={entries}
              />
            )}

            <footer>
              GANG ENTROPY <span>نظام إدارة العصابات</span>
            </footer>
          </div>
        </div>
      )}
    </main>
  );
}
