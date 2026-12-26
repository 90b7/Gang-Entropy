
import React, { useEffect, useState } from 'react';
import { supabase } from './supabase';
import {
  LayoutDashboard, Users, Wallet, ClipboardList,
  ChartNoAxesCombined, LogOut, Plus, Trash2, Menu, X,
  Pencil, Save, XCircle, UserPlus, CalendarCheck, Settings,
  Volume2, VolumeX
} from 'lucide-react';

const pages = [
  ['home', 'الرئيسية', LayoutDashboard],
  ['members', 'الأعضاء', Users],
  ['followers', 'التابعين', UserPlus],
  ['attendance', 'التحضير', CalendarCheck],
  ['finance', 'البيانات المالية', Wallet],
  ['tasks', 'المهام', ClipboardList],
  ['reports', 'التقارير والإحصائيات', ChartNoAxesCombined],
  ['appearance', 'المظهر والصوت', Settings]
];

const attendanceStatuses = ['حاضر', 'غائب', 'متأخر', 'بعذر'];

function todayDate() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const money = n => new Intl.NumberFormat('en-US').format(Number(n) || 0);

function getErrorMessage(error) {
  if (!error) return 'خطأ غير معروف';
  return [error.message, error.details, error.hint, error.code ? `Code: ${error.code}` : ''].filter(Boolean).join(' — ');
}

function MixDashboard() {
  const [session, setSession] = useState(null);
  const [role, setRole] = useState('');
  const [page, setPage] = useState('home');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [members, setMembers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [menu, setMenu] = useState(false);
  const [memberName, setMemberName] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [savingProgressTask, setSavingProgressTask] = useState(false);

  const [editingMember, setEditingMember] = useState(null);
  const [editBalance, setEditBalance] = useState('');
  const [editIncome, setEditIncome] = useState('');
  const [editExpenses, setEditExpenses] = useState('');
  const [savingFinance, setSavingFinance] = useState(false);

  const [followers, setFollowers] = useState([]);
  const [followerName, setFollowerName] = useState('');
  const [editingType, setEditingType] = useState('member');
  const [attendanceDate, setAttendanceDate] = useState(todayDate);

  const [volume, setVolume] = useState(65);
  const [muted, setMuted] = useState(false);
  const audioRef = React.useRef(null);

  const [siteSettings, setSiteSettings] = useState({
    background_url: '',
    music_url: '',
    background_x: 50,
    background_y: 50,
    background_zoom: 100,
    volume: 65
  });

  const [backgroundFile, setBackgroundFile] = useState(null);
  const [musicFile, setMusicFile] = useState(null);
  const [previewBackground, setPreviewBackground] = useState('');
  const [savingAppearance, setSavingAppearance] = useState(false);

  const admin = role === 'admin';

  async function loadData(user) {
    if (!user || !supabase) {
      setError('تعذر الاتصال بقاعدة البيانات.');
      setLoading(false);
      return false;
    }

    setLoading(true);
    setError('');

    try {
      const { data: access, error: accessError } = await supabase
        .from('mix_access')
        .select('role')
        .eq('user_id', user.id)
        .maybeSingle();

      if (accessError) throw accessError;

      if (!access) {
        setRole('');
        setError(`هذا الحساب غير موجود في MIX. رقم الحساب: ${user.id}`);
        setLoading(false);
        return false;
      }

      const normalizedRole = String(access.role || '').trim().toLowerCase();

      if (!['admin', 'member'].includes(normalizedRole)) {
        setRole('');
        setError(`صلاحية الحساب غير معروفة: ${access.role}`);
        setLoading(false);
        return false;
      }

      setRole(normalizedRole);

      const { data: appearance } = await supabase
        .from('mix_site_settings')
        .select('settings')
        .eq('id', 'global')
        .maybeSingle();

      if (appearance?.settings) {
        setSiteSettings(old => ({ ...old, ...appearance.settings }));
        if (Number.isFinite(Number(appearance.settings.volume))) {
          setVolume(Number(appearance.settings.volume));
        }
      }

      const [membersResult, tasksResult, followersResult] = await Promise.all([
        supabase.from('mix_members').select('*').order('created_at', { ascending: true }),
        supabase.from('mix_tasks').select('*').order('created_at', { ascending: false }),
        supabase.from('mix_followers').select('*').order('created_at', { ascending: true })
      ]);

      if (membersResult.error) throw membersResult.error;
      if (tasksResult.error) throw tasksResult.error;
      if (followersResult.error) throw followersResult.error;

      setMembers(membersResult.data || []);
      setTasks(tasksResult.data || []);
      setFollowers(followersResult.data || []);
      setLoading(false);
      return true;
    } catch (err) {
      console.error('MIX LOAD ERROR:', err);
      setError(`حدث خطأ: ${getErrorMessage(err)}`);
      setLoading(false);
      return false;
    }
  }

  useEffect(() => {
    if (!supabase) {
      setError('إعدادات Supabase غير موجودة. تحقق من إعدادات Vercel.');
      setLoading(false);
      return;
    }

    let active = true;

    async function initialize() {
      const { data: publicAppearance } = await supabase
        .from('mix_site_settings')
        .select('settings')
        .eq('id', 'global')
        .maybeSingle();

      if (active && publicAppearance?.settings) {
        setSiteSettings(old => ({ ...old, ...publicAppearance.settings }));
        if (Number.isFinite(Number(publicAppearance.settings.volume))) {
          setVolume(Number(publicAppearance.settings.volume));
        }
      }

      const { data, error: sessionError } = await supabase.auth.getSession();
      if (!active) return;

      if (sessionError) {
        setError(`خطأ الجلسة: ${getErrorMessage(sessionError)}`);
        setLoading(false);
        return;
      }

      if (data.session) {
        setSession(data.session);
        await loadData(data.session.user);
      } else {
        setLoading(false);
      }
    }

    initialize();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, currentSession) => {
      if (!active) return;
      setSession(currentSession);

      if (currentSession) {
        if (event !== 'INITIAL_SESSION') {
          setTimeout(() => {
            if (active) loadData(currentSession.user);
          }, 0);
        }
      } else {
        setRole('');
        setMembers([]);
        setTasks([]);
        setFollowers([]);
        setEditingMember(null);
        setError('');
        setLoading(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function login(e) {
    e.preventDefault();
    if (!supabase) {
      setError('إعدادات الاتصال بقاعدة البيانات غير مكتملة.');
      return;
    }

    setBusy(true);
    setError('');

    const { data, error: loginError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password
    });

    if (loginError) {
      setError(`تعذر تسجيل الدخول: ${getErrorMessage(loginError)}`);
      setBusy(false);
      return;
    }

    setSession(data.session);
    await loadData(data.user);
    setBusy(false);
  }

  async function logout() {
    if (!supabase) return;
    const { error: logoutError } = await supabase.auth.signOut();

    if (logoutError) {
      setError(getErrorMessage(logoutError));
      return;
    }

    setSession(null);
    setRole('');
    setMembers([]);
    setTasks([]);
    setFollowers([]);
    setEditingMember(null);
    setError('');
  }

  async function refresh() {
    if (session) await loadData(session.user);
  }

  async function addMember(e) {
    e.preventDefault();
    if (!admin || !memberName.trim()) return;

    const { error } = await supabase.from('mix_members').insert({ name: memberName.trim() });

    if (error) setError(`تعذر إضافة العضو: ${getErrorMessage(error)}`);
    else {
      setMemberName('');
      await refresh();
    }
  }

  async function addFollower(e) {
    e.preventDefault();
    if (!admin || !followerName.trim()) return;

    const { error } = await supabase.from('mix_followers').insert({
      name: followerName.trim(),
      balance: 0,
      income: 0,
      expenses: 0
    });

    if (error) setError(`تعذر إضافة التابع: ${getErrorMessage(error)}`);
    else {
      setFollowerName('');
      await refresh();
    }
  }

  async function addTask(e) {
    e.preventDefault();
    if (!admin || !taskTitle.trim()) return;

    const { error } = await supabase.from('mix_tasks').insert({
      title: taskTitle.trim(),
      status: 'جديدة'
    });

    if (error) setError(`تعذر إضافة المهمة: ${getErrorMessage(error)}`);
    else {
      setTaskTitle('');
      await refresh();
    }
  }

  async function changeTask(id, status) {
    if (!admin) return;
    const { error } = await supabase.from('mix_tasks').update({ status }).eq('id', id);

    if (error) setError(`تعذر تحديث المهمة: ${getErrorMessage(error)}`);
    else await refresh();
  }

  async function setProgressTask(id, targetAmount) {
    if (!admin || savingProgressTask) return;

    const target = Number(targetAmount);
    if (!Number.isFinite(target) || target <= 0) {
      setError('أدخل مبلغًا مستهدفًا صحيحًا أكبر من صفر.');
      return;
    }

    setSavingProgressTask(true);
    setError('');

    const { error: clearError } = await supabase
      .from('mix_tasks')
      .update({ is_progress_task: false })
      .eq('is_progress_task', true);

    if (clearError) {
      setError(`تعذر إلغاء مهمة التقدم السابقة: ${getErrorMessage(clearError)}`);
      setSavingProgressTask(false);
      return;
    }

    const { error: updateError } = await supabase
      .from('mix_tasks')
      .update({ is_progress_task: true, target_amount: target })
      .eq('id', id);

    if (updateError) setError(`تعذر اعتماد مهمة التقدم: ${getErrorMessage(updateError)}`);
    else await refresh();

    setSavingProgressTask(false);
  }

  function openFinanceEditor(member, type = 'member') {
    if (!admin) return;
    setEditingType(type);
    setEditingMember(member);
    setEditBalance(String(member.balance ?? 0));
    setEditIncome(String(member.income ?? 0));
    setEditExpenses(String(member.expenses ?? 0));
    setError('');
  }

  async function saveFinance(e) {
    e.preventDefault();
    if (!admin || !editingMember || savingFinance) return;

    const balance = Number(editBalance);
    const income = Number(editIncome);
    const expenses = Number(editExpenses);

    if (![balance, income, expenses].every(Number.isFinite) ||
      editBalance.trim() === '' || editIncome.trim() === '' || editExpenses.trim() === '') {
      setError('تأكد من إدخال أرقام صحيحة في جميع الخانات.');
      return;
    }

    setSavingFinance(true);
    setError('');

    const { data: updated, error } = await supabase
      .from(editingType === 'follower' ? 'mix_followers' : 'mix_members')
      .update({ balance, income, expenses })
      .eq('id', editingMember.id)
      .select('id');

    if (error) {
      setError(`تعذر حفظ البيانات المالية: ${getErrorMessage(error)}`);
      setSavingFinance(false);
      return;
    }

    if (!updated?.length) {
      setError('لم يتم حفظ البيانات. تحقق من صلاحيات الجدول في Supabase.');
      setSavingFinance(false);
      return;
    }

    setEditingMember(null);
    setSavingFinance(false);
    await refresh();
  }

  async function deleteMember(id) {
    if (!admin || !window.confirm('هل تريد حذف العضو؟')) return;
    const { error } = await supabase.from('mix_members').delete().eq('id', id);

    if (error) setError(`تعذر حذف العضو: ${getErrorMessage(error)}`);
    else await refresh();
  }

  async function deleteFollower(id) {
    if (!admin || !window.confirm('هل تريد حذف التابع؟')) return;
    const { data, error } = await supabase.from('mix_followers').delete().eq('id', id).select('id');

    if (error) setError(`تعذر حذف التابع: ${getErrorMessage(error)}`);
    else if (!data?.length) setError('لم يتم حذف التابع. تحقق من صلاحيات الجدول في Supabase.');
    else await refresh();
  }

  async function saveAppearance(e) {
    e.preventDefault();
    if (!admin || savingAppearance) return;

    setSavingAppearance(true);
    setError('');

    try {
      let next = { ...siteSettings };

      if (backgroundFile) {
        const path = `backgrounds/mix-${Date.now()}-${backgroundFile.name.replace(/[^a-zA-Z0-9._-]/g, '-')}`;
        const { error } = await supabase.storage.from('mix-assets').upload(path, backgroundFile, { upsert: true });
        if (error) throw error;
        next.background_url = supabase.storage.from('mix-assets').getPublicUrl(path).data.publicUrl;
      }

      if (musicFile) {
        const path = `music/mix-${Date.now()}-${musicFile.name.replace(/[^a-zA-Z0-9._-]/g, '-')}`;
        const { error } = await supabase.storage.from('mix-assets').upload(path, musicFile, { upsert: true });
        if (error) throw error;
        next.music_url = supabase.storage.from('mix-assets').getPublicUrl(path).data.publicUrl;
      }

      const { error } = await supabase.from('mix_site_settings').upsert({ id: 'global', settings: next });
      if (error) throw error;

      setSiteSettings(next);
      setBackgroundFile(null);
      setMusicFile(null);
      setPreviewBackground('');
      setError('تم حفظ إعدادات MIX وتطبيقها بنجاح.');
    } catch (err) {
      setError(`تعذر حفظ إعدادات المظهر: ${getErrorMessage(err)}`);
    } finally {
      setSavingAppearance(false);
    }
  }

  const totalBalance = members.reduce((s, m) => s + Number(m.balance || 0), 0);
  const totalIncome = members.reduce((s, m) => s + Number(m.income || 0), 0);
  const totalExpenses = members.reduce((s, m) => s + Number(m.expenses || 0), 0);
  const completed = tasks.filter(t => t.status === 'مكتملة').length;

  if (loading) {
    return (
      <>
        <AudioLayer audioRef={audioRef} session={session} volume={volume} muted={muted} musicUrl={siteSettings.music_url} />
        <LoginStyles />
        <main className="mix-login">
          <LoginSlideshow {...siteSettings} />
          <VolumeControl volume={volume} setVolume={setVolume} muted={muted} setMuted={setMuted} />
          <div className="mix-login-card">
            <div className="mix-logo">M<span>I</span>X</div>
            <small className="mix-kicker">GANG MANAGEMENT SYSTEM</small>
            <h2>جاري الاتصال بنظام MIX...</h2>
          </div>
        </main>
      </>
    );
  }

  if (!session || !role) {
    return (
      <>
        <AudioLayer audioRef={audioRef} session={session} volume={volume} muted={muted} musicUrl={siteSettings.music_url} />
        <LoginStyles />
        <main className="mix-login">
          <LoginSlideshow {...siteSettings} />
          <VolumeControl volume={volume} setVolume={setVolume} muted={muted} setMuted={setMuted} />

          <div className="mix-login-card">
            <div className="mix-logo">M<span>I</span>X</div>
            <small className="mix-kicker">GANG MANAGEMENT SYSTEM</small>
            <div className="mix-login-divider" />
            <h1>تسجيل الدخول</h1>
            <p>مرحباً بك في نظام MIX</p>

            <form onSubmit={login}>
              <label>البريد الإلكتروني</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="أدخل البريد الإلكتروني"
                autoComplete="username"
                required
              />

              <label>كلمة المرور</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="أدخل كلمة المرور"
                autoComplete="current-password"
                required
              />

              <button disabled={busy}>
                {busy ? 'جاري التحقق من بياناتك...' : 'دخول النظام'}
                <span>←</span>
              </button>
            </form>

            {error && <div className="mix-error">{error}</div>}
            <small className="mix-footer-text">AUTHORIZED ACCESS ONLY</small>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <AudioLayer audioRef={audioRef} session={session} volume={volume} muted={muted} musicUrl={siteSettings.music_url} />
      <VolumeControl volume={volume} setVolume={setVolume} muted={muted} setMuted={setMuted} />
      <div className="mix-app" dir="rtl">
        <aside className={`mix-sidebar ${menu ? 'open' : ''}`}>
          <div className="mix-brand">
            <b>M<span>I</span>X</b>
            <small>MANAGEMENT SYSTEM</small>
          </div>

          <div className="mix-nav-title">القائمة الرئيسية</div>

          {pages.filter(([id]) => id !== 'appearance' || admin).map(([id, label, Icon]) => (
            <button key={id} className={page === id ? 'active' : ''} onClick={() => { setPage(id); setMenu(false); }}>
              <Icon size={19} />{label}
            </button>
          ))}

          <div className="mix-sidebar-bottom">
            <span>● النظام متصل</span>
            <button onClick={logout}><LogOut size={18} /> تسجيل الخروج</button>
          </div>
        </aside>

        <main className="mix-main">
          <header className="mix-header">
            <button className="mix-menu" onClick={() => setMenu(!menu)}>{menu ? <X /> : <Menu />}</button>
            <div>
              <small>MIX • CONTROL CENTER</small>
              <h2>{pages.find(p => p[0] === page)?.[1]}</h2>
            </div>
            <span className="mix-role">{admin ? 'مدير النظام' : 'عضو'}</span>
          </header>

          <div className="mix-content">
            {error && <div className="mix-alert">{error}<button onClick={() => setError('')}>×</button></div>}

            {page === 'home' && (
              <>
                <section className="mix-hero">
                  <div>
                    <small>WELCOME TO THE CREW</small>
                    <h1>إدارة <span>MIX</span></h1>
                    <p>نظام إدارة العصابة ومتابعة الأعضاء والمهام والبيانات.</p>
                  </div>
                  <strong>M</strong>
                </section>

                <div className="mix-stats">
                  <Stat title="عدد الأعضاء" value={members.length} />
                  <Stat title="إجمالي الأرصدة" value={money(totalBalance)} />
                  <Stat title="إجمالي الإيرادات" value={money(totalIncome)} />
                  <Stat title="عدد المهام" value={tasks.length} />
                </div>

                {tasks.some(t => t.is_progress_task) && (
                  <ProgressTaskCard task={tasks.find(t => t.is_progress_task)} totalBalance={totalBalance} />
                )}

                <Panel title="آخر المهام">
                  <TaskTable tasks={tasks.slice(0, 5)} admin={admin} changeTask={changeTask} />
                </Panel>
              </>
            )}

            {page === 'members' && (
              <Panel title="الأعضاء" action={admin && (
                <form className="mix-add-form" onSubmit={addMember}>
                  <input value={memberName} onChange={e => setMemberName(e.target.value)} placeholder="اسم العضو" />
                  <button><Plus size={16} /> إضافة عضو</button>
                </form>
              )}>
                <div className="mix-table-wrap">
                  <table>
                    <thead><tr><th>#</th><th>اسم العضو</th><th>الرصيد</th><th>الإيرادات</th><th>المصروفات</th>{admin && <th>حذف</th>}</tr></thead>
                    <tbody>
                      {members.map((m, i) => (
                        <tr key={m.id}>
                          <td>{i + 1}</td>
                          <td><div style={memberNameCellStyle}><strong>{m.name}</strong>{admin && <button type="button" style={editButtonStyle} onClick={() => openFinanceEditor(m)}><Pencil size={14} /> تعديل</button>}</div></td>
                          <td>{money(m.balance)}</td><td>{money(m.income)}</td><td>{money(m.expenses)}</td>
                          {admin && <td><button className="mix-delete" onClick={() => deleteMember(m.id)}><Trash2 size={16} /></button></td>}
                        </tr>
                      ))}
                      {!members.length && <tr><td colSpan={admin ? 6 : 5}>لا يوجد أعضاء حتى الآن</td></tr>}
                    </tbody>
                  </table>
                </div>
              </Panel>
            )}

            {page === 'followers' && (
              <Panel title="التابعين" action={admin && (
                <form className="mix-add-form" onSubmit={addFollower}>
                  <input value={followerName} onChange={e => setFollowerName(e.target.value)} placeholder="اسم التابع" />
                  <button><Plus size={16} /> إضافة تابع</button>
                </form>
              )}>
                <div className="mix-table-wrap">
                  <table>
                    <thead><tr><th>#</th><th>اسم التابع</th><th>الرصيد</th><th>الإيرادات</th><th>المصروفات</th>{admin && <th>حذف</th>}</tr></thead>
                    <tbody>
                      {followers.map((f, i) => (
                        <tr key={f.id}>
                          <td>{i + 1}</td>
                          <td><div style={memberNameCellStyle}><strong>{f.name}</strong>{admin && <button type="button" style={editButtonStyle} onClick={() => openFinanceEditor(f, 'follower')}><Pencil size={14} /> تعديل</button>}</div></td>
                          <td>{money(f.balance)}</td><td>{money(f.income)}</td><td>{money(f.expenses)}</td>
                          {admin && <td><button className="mix-delete" onClick={() => deleteFollower(f.id)}><Trash2 size={16} /></button></td>}
                        </tr>
                      ))}
                      {!followers.length && <tr><td colSpan={admin ? 6 : 5}>لا يوجد تابعين حتى الآن</td></tr>}
                    </tbody>
                  </table>
                </div>
              </Panel>
            )}

            {page === 'attendance' && (
              <AttendancePage members={members} followers={followers} admin={admin} date={attendanceDate} setDate={setAttendanceDate} setError={setError} />
            )}

            {page === 'finance' && (
              <>
                <div className="mix-stats">
                  <Stat title="إجمالي الأرصدة" value={money(totalBalance)} />
                  <Stat title="الإيرادات" value={money(totalIncome)} />
                  <Stat title="المصروفات" value={money(totalExpenses)} />
                  <Stat title="الصافي" value={money(totalIncome - totalExpenses)} />
                </div>
                <Panel title="البيانات المالية للأعضاء">
                  <div className="mix-table-wrap">
                    <table>
                      <thead><tr><th>العضو</th><th>الرصيد</th><th>الإيرادات</th><th>المصروفات</th></tr></thead>
                      <tbody>
                        {members.map(m => (
                          <tr key={m.id}>
                            <td><div style={memberNameCellStyle}><strong>{m.name}</strong>{admin && <button type="button" style={editButtonStyle} onClick={() => openFinanceEditor(m)}><Pencil size={14} /> تعديل البيانات</button>}</div></td>
                            <td>{money(m.balance)}</td><td>{money(m.income)}</td><td>{money(m.expenses)}</td>
                          </tr>
                        ))}
                        {!members.length && <tr><td colSpan={4}>لا توجد بيانات</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </Panel>
              </>
            )}

            {page === 'tasks' && (
              <Panel title="المهام" action={admin && (
                <form className="mix-add-form" onSubmit={addTask}>
                  <input value={taskTitle} onChange={e => setTaskTitle(e.target.value)} placeholder="عنوان المهمة" />
                  <button><Plus size={16} /> إضافة مهمة</button>
                </form>
              )}>
                <TaskTable tasks={tasks} admin={admin} changeTask={changeTask} setProgressTask={setProgressTask} savingProgressTask={savingProgressTask} />
              </Panel>
            )}

            {page === 'appearance' && admin && (
              <Panel title="إعدادات مظهر وصوت MIX">
                <form className="mix-appearance-form" onSubmit={saveAppearance}>
                  <div className="mix-appearance-grid">
                    <div className="mix-appearance-controls">
                      <label>رفع صورة خلفية شاشة الدخول</label>
                      <input type="file" accept="image/*" onChange={e => { const f = e.target.files?.[0]; setBackgroundFile(f || null); setPreviewBackground(f ? URL.createObjectURL(f) : ''); }} />
                      <label>تكبير الصورة: {siteSettings.background_zoom}%</label>
                      <input type="range" min="100" max="180" value={siteSettings.background_zoom} onChange={e => setSiteSettings(v => ({ ...v, background_zoom: Number(e.target.value) }))} />
                      <label>تحريك أفقي: {siteSettings.background_x}%</label>
                      <input type="range" min="0" max="100" value={siteSettings.background_x} onChange={e => setSiteSettings(v => ({ ...v, background_x: Number(e.target.value) }))} />
                      <label>تحريك عمودي: {siteSettings.background_y}%</label>
                      <input type="range" min="0" max="100" value={siteSettings.background_y} onChange={e => setSiteSettings(v => ({ ...v, background_y: Number(e.target.value) }))} />

                      <label>رفع مقطع موسيقي (MP4 / MP3 / WAV)</label>
                      <input type="file" accept="audio/*,video/mp4,.mp4" onChange={e => setMusicFile(e.target.files?.[0] || null)} />

                      <label>مستوى الصوت: {siteSettings.volume ?? volume}%</label>
                      <input type="range" min="0" max="100" value={siteSettings.volume ?? volume} onChange={e => { const v = Number(e.target.value); setSiteSettings(x => ({ ...x, volume: v })); setVolume(v); }} />
                      <button type="submit" disabled={savingAppearance}>{savingAppearance ? 'جاري الحفظ...' : 'حفظ وتطبيق الإعدادات'}</button>
                    </div>

                    <div className="mix-appearance-preview">
                      <small>معاينة الخلفية</small>
                      {(previewBackground || siteSettings.background_url)
                        ? <img src={previewBackground || siteSettings.background_url} alt="معاينة خلفية MIX" style={{ objectPosition: `${siteSettings.background_x}% ${siteSettings.background_y}%`, transform: `scale(${siteSettings.background_zoom / 100})` }} />
                        : <div className="mix-preview-empty">MIX</div>}
                    </div>
                  </div>
                </form>
              </Panel>
            )}

            {page === 'reports' && (
              <>
                <div className="mix-stats">
                  <Stat title="الأعضاء" value={members.length} />
                  <Stat title="المهام المكتملة" value={completed} />
                  <Stat title="المهام المتبقية" value={tasks.length - completed} />
                  <Stat title="صافي الإيرادات" value={money(totalIncome - totalExpenses)} />
                </div>
                <Panel title="نسبة إنجاز المهام">
                  <h2>{tasks.length ? Math.round(completed / tasks.length * 100) : 0}%</h2>
                  <div className="mix-progress"><span style={{ width: `${tasks.length ? completed / tasks.length * 100 : 0}%` }} /></div>
                </Panel>
              </>
            )}
          </div>

          <footer>MIX MANAGEMENT SYSTEM • SEASON 01</footer>
        </main>

        {editingMember && admin && (
          <div style={modalOverlayStyle}>
            <form style={modalStyle} onSubmit={saveFinance}>
              <div style={modalHeaderStyle}>
                <div>
                  <small style={{ color: '#b5a06a' }}>MIX FINANCIAL CONTROL</small>
                  <h2 style={{ margin: '8px 0 0' }}>{editingType === 'follower' ? 'تعديل بيانات التابع' : 'تعديل بيانات العضو'}</h2>
                  <p style={{ color: '#a7a7a7', marginBottom: 0 }}>{editingMember.name}</p>
                </div>
                <button type="button" onClick={() => setEditingMember(null)} style={closeButtonStyle}><XCircle size={22} /></button>
              </div>

              <div style={formFieldsStyle}>
                <label style={fieldLabelStyle}>الرصيد<input type="number" step="any" value={editBalance} onChange={e => setEditBalance(e.target.value)} style={financeInputStyle} required /></label>
                <label style={fieldLabelStyle}>الإيرادات<input type="number" step="any" value={editIncome} onChange={e => setEditIncome(e.target.value)} style={financeInputStyle} required /></label>
                <label style={fieldLabelStyle}>المصروفات<input type="number" step="any" value={editExpenses} onChange={e => setEditExpenses(e.target.value)} style={financeInputStyle} required /></label>
              </div>

              <div style={modalActionsStyle}>
                <button type="button" onClick={() => setEditingMember(null)} style={cancelButtonStyle} disabled={savingFinance}>إلغاء</button>
                <button type="submit" style={saveButtonStyle} disabled={savingFinance}><Save size={17} />{savingFinance ? 'جاري الحفظ...' : 'حفظ التعديلات'}</button>
              </div>
            </form>
          </div>
        )}
      </div>
    </>
  );
}

/* الصوت: عنصر audio فقط، حتى لو كان الملف MP4 */
function AudioLayer({ audioRef, session, volume, muted, musicUrl }) {
  const source = musicUrl || (session ? '/audio/access.mp4' : '/audio/intro.mp4');

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = muted ? 0 : Math.max(0, Math.min(100, volume)) / 100;
    audio.muted = muted;

    const playAudio = async () => {
      try {
        await audio.play();
      } catch {
        // قد يمنع المتصفح التشغيل التلقائي حتى يتفاعل المستخدم مع الصفحة.
      }
    };

    playAudio();
  }, [session, volume, muted, musicUrl, audioRef]);

  return (
    <>
      <audio
        ref={audioRef}
        className="mix-audio-hidden"
        src={source}
        loop
        preload="auto"
        playsInline
      />
      <LoginStyles />
    </>
  );
}

/* زر الصوت: أسفل اليسار ويظهر عند الاقتراب منه */
function VolumeControl({ volume, setVolume, muted, setMuted }) {
  return (
    <div className="mix-volume-control" dir="ltr">
      <div className="mix-volume-panel">
        <button
          type="button"
          className="mix-volume-toggle"
          onClick={() => setMuted(v => !v)}
          aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
          title={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
        >
          {muted || Number(volume) === 0 ? <VolumeX size={19} /> : <Volume2 size={19} />}
        </button>

        <div className="mix-volume-slider-wrap">
          <input
            type="range"
            min="0"
            max="100"
            value={volume}
            onChange={e => setVolume(Number(e.target.value))}
            aria-label="مستوى الصوت"
          />
          <span>{muted ? 0 : volume}%</span>
        </div>
      </div>
    </div>
  );
}

function LoginSlideshow({ background_url, background_x = 50, background_y = 50, background_zoom = 100 }) {
  const total = 30;
  const [current, setCurrent] = React.useState(1);
  const [failed, setFailed] = React.useState([]);

  React.useEffect(() => {
    let active = true;
    let timer;

    const findAndShowNext = from => {
      let checked = 0;
      const tryImage = candidate => {
        if (!active || checked >= total) return;
        const number = ((candidate - 1) % total) + 1;
        checked++;

        if (failed.includes(number) || number === current) {
          tryImage(number + 1);
          return;
        }

        const image = new Image();
        image.onload = () => { if (active) setCurrent(number); };
        image.onerror = () => {
          if (!active) return;
          setFailed(old => old.includes(number) ? old : [...old, number]);
          tryImage(number + 1);
        };
        image.src = `/members/${number}.jpg`;
      };
      tryImage(from);
    };

    timer = window.setInterval(() => findAndShowNext(current + 1), 4300);
    return () => { active = false; window.clearInterval(timer); };
  }, [current, failed]);

  return (
    <div
      className="mix-login-slideshow"
      aria-hidden="true"
      style={background_url ? {
        backgroundImage: `url(${background_url})`,
        backgroundSize: `${background_zoom}%`,
        backgroundPosition: `${background_x}% ${background_y}%`
      } : undefined}
    >
      {!background_url && <img key={current} className="mix-login-photo" src={`/members/${current}.jpg`} alt="" />}
      <div className="mix-login-shade" />
    </div>
  );
}

function LoginStyles() {
  return (
    <style>{`
      .mix-audio-hidden {
        position: fixed !important;
        width: 1px !important;
        height: 1px !important;
        opacity: 0 !important;
        pointer-events: none !important;
        left: -10000px !important;
        top: -10000px !important;
      }

      .mix-login {
        position: relative !important;
        isolation: isolate !important;
        width: 100% !important;
        min-height: 100vh !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        padding: 45px 18px !important;
        overflow: hidden !important;
        background: #050609 !important;
        color: #fff !important;
        direction: rtl !important;
      }

      .mix-login-slideshow {
        position: absolute !important;
        inset: 0 !important;
        z-index: 0 !important;
        background-color: #050609 !important;
        background-repeat: no-repeat !important;
        overflow: hidden !important;
      }

      .mix-login-photo {
        position: absolute !important;
        inset: 0 !important;
        width: 100% !important;
        height: 100% !important;
        object-fit: cover !important;
        opacity: .8 !important;
        filter: brightness(.55) contrast(1.12) saturate(.8) !important;
        animation: mixPhotoAppear 5s ease both !important;
      }

      .mix-login-shade {
        position: absolute !important;
        inset: 0 !important;
        z-index: 1 !important;
        background:
          radial-gradient(ellipse at center, rgba(5,5,8,.15), rgba(0,0,0,.76) 100%),
          linear-gradient(90deg, rgba(0,0,0,.48), rgba(0,0,0,.12), rgba(0,0,0,.48)),
          linear-gradient(0deg, rgba(0,0,0,.7), transparent 50%, rgba(0,0,0,.45)) !important;
      }

      .mix-login-card {
        position: relative !important;
        z-index: 3 !important;
        width: min(440px, calc(100vw - 32px)) !important;
        margin: auto !important;
        padding: 39px 39px 28px !important;
        display: flex !important;
        flex-direction: column !important;
        align-items: stretch !important;
        text-align: center !important;
        overflow: hidden !important;
        border: 1px solid rgba(255,255,255,.2) !important;
        border-radius: 8px !important;
        background: linear-gradient(145deg, rgba(22,23,28,.96), rgba(7,8,11,.97) 65%, rgba(26,10,14,.97)) !important;
        box-shadow: 0 30px 100px rgba(0,0,0,.78), 0 0 65px rgba(150,20,38,.14), inset 0 1px 0 rgba(255,255,255,.1) !important;
        backdrop-filter: blur(20px) !important;
        -webkit-backdrop-filter: blur(20px) !important;
        animation: mixCardAppear .75s cubic-bezier(.18,.8,.22,1) both !important;
      }

      .mix-login-card::before {
        content: "";
        position: absolute;
        inset: 8px;
        border: 1px solid rgba(255,255,255,.055);
        border-radius: 4px;
        pointer-events: none;
      }

      .mix-login-card::after {
        content: "";
        position: absolute;
        top: 0;
        left: 13%;
        right: 13%;
        height: 2px;
        background: linear-gradient(90deg, transparent, #9e1d2c, #eee, #9e1d2c, transparent);
      }

      .mix-logo {
        position: relative !important;
        z-index: 1 !important;
        margin: 0 0 10px !important;
        font-family: Arial, sans-serif !important;
        font-size: 57px !important;
        line-height: 1 !important;
        font-weight: 950 !important;
        letter-spacing: .2em !important;
        color: #f4f4f4 !important;
        text-shadow: 0 4px 25px rgba(255,255,255,.14) !important;
      }

      .mix-logo span { color: #b32637 !important; }

      .mix-kicker {
        position: relative !important;
        z-index: 1 !important;
        display: block !important;
        margin: 0 0 22px !important;
        color: #999ba2 !important;
        font: 600 9px/1.6 Arial, sans-serif !important;
        letter-spacing: .3em !important;
      }

      .mix-login-divider {
        height: 1px;
        width: 100%;
        margin: 0 0 22px;
        background: linear-gradient(90deg, transparent, rgba(255,255,255,.19), transparent);
      }

      .mix-login-card h1, .mix-login-card h2 {
        position: relative !important;
        z-index: 1 !important;
        margin: 0 0 6px !important;
        color: #f7f5f4 !important;
        font-size: 25px !important;
        font-weight: 750 !important;
        line-height: 1.5 !important;
      }

      .mix-login-card p {
        position: relative !important;
        z-index: 1 !important;
        margin: 0 0 25px !important;
        color: #a7a7ad !important;
        font-size: 13px !important;
      }

      .mix-login-card form {
        position: relative !important;
        z-index: 2 !important;
        display: flex !important;
        flex-direction: column !important;
        gap: 0 !important;
        width: 100% !important;
        text-align: right !important;
      }

      .mix-login-card form label {
        margin: 0 0 8px !important;
        color: #d8d8dc !important;
        font-size: 12px !important;
        font-weight: 650 !important;
      }

      .mix-login-card form input {
        width: 100% !important;
        height: 49px !important;
        margin: 0 0 19px !important;
        padding: 0 15px !important;
        border: 1px solid rgba(255,255,255,.14) !important;
        border-radius: 5px !important;
        outline: none !important;
        background: rgba(0,0,0,.36) !important;
        color: #fff !important;
        font-size: 13px !important;
        text-align: right !important;
        transition: .2s ease !important;
      }

      .mix-login-card form input:focus {
        border-color: rgba(179,38,55,.9) !important;
        box-shadow: 0 0 0 3px rgba(179,38,55,.13) !important;
      }

      .mix-login-card form input::placeholder { color: #777981 !important; }

      .mix-login-card form button {
        width: 100% !important;
        min-height: 51px !important;
        margin-top: 4px !important;
        padding: 0 18px !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 15px !important;
        border: 1px solid rgba(224,88,102,.45) !important;
        border-radius: 5px !important;
        background: linear-gradient(110deg, #68131e, #a82333 52%, #68131e) !important;
        color: #fff !important;
        font-size: 14px !important;
        font-weight: 750 !important;
        cursor: pointer !important;
        box-shadow: 0 8px 25px rgba(111,15,28,.27), inset 0 1px 0 rgba(255,255,255,.13) !important;
        transition: filter .2s, transform .2s !important;
      }

      .mix-login-card form button:hover {
        filter: brightness(1.18) !important;
        transform: translateY(-1px) !important;
      }

      .mix-login-card form button:disabled { opacity: .65 !important; cursor: wait !important; }

      .mix-error {
        position: relative !important;
        z-index: 2 !important;
        margin-top: 14px !important;
        padding: 10px 12px !important;
        border: 1px solid rgba(200,45,60,.3) !important;
        border-radius: 5px !important;
        background: rgba(150,20,35,.13) !important;
        color: #ff9ba5 !important;
        font-size: 12px !important;
      }

      .mix-footer-text {
        position: relative !important;
        z-index: 1 !important;
        display: block !important;
        margin-top: 25px !important;
        padding-top: 15px !important;
        border-top: 1px solid rgba(255,255,255,.09) !important;
        color: #777b82 !important;
        font: 600 8px Arial, sans-serif !important;
        letter-spacing: .22em !important;
        direction: ltr !important;
      }

      /* لوحة الصوت أسفل اليسار */
      .mix-volume-control {
        position: fixed !important;
        left: 20px !important;
        bottom: 20px !important;
        z-index: 99999 !important;
        direction: ltr !important;
        opacity: .32;
        transition: opacity .25s ease, transform .25s ease !important;
      }

      .mix-volume-control:hover,
      .mix-volume-control:focus-within {
        opacity: 1 !important;
        transform: translateY(-3px) !important;
      }

      .mix-volume-panel {
        display: flex !important;
        align-items: center !important;
        gap: 0 !important;
        min-height: 43px !important;
        padding: 5px !important;
        border: 1px solid rgba(255,255,255,.16) !important;
        border-radius: 30px !important;
        background: rgba(8,9,13,.86) !important;
        box-shadow: 0 8px 30px rgba(0,0,0,.4) !important;
        backdrop-filter: blur(14px) !important;
        -webkit-backdrop-filter: blur(14px) !important;
      }

      .mix-volume-toggle {
        width: 34px !important;
        height: 34px !important;
        flex: 0 0 34px !important;
        display: grid !important;
        place-items: center !important;
        border: 0 !important;
        border-radius: 50% !important;
        background: rgba(160,30,45,.2) !important;
        color: #eee !important;
        cursor: pointer !important;
      }

      .mix-volume-slider-wrap {
        display: flex !important;
        align-items: center !important;
        gap: 8px !important;
        max-width: 0 !important;
        overflow: hidden !important;
        opacity: 0 !important;
        transition: max-width .3s ease, opacity .2s ease, padding .3s ease !important;
        padding: 0 !important;
      }

      .mix-volume-control:hover .mix-volume-slider-wrap,
      .mix-volume-control:focus-within .mix-volume-slider-wrap {
        max-width: 170px !important;
        opacity: 1 !important;
        padding: 0 10px !important;
      }

      .mix-volume-slider-wrap input {
        width: 105px !important;
        accent-color: #b32637 !important;
        cursor: pointer !important;
      }

      .mix-volume-slider-wrap span {
        min-width: 30px !important;
        color: #ddd !important;
        font: 11px Arial, sans-serif !important;
      }

      @keyframes mixPhotoAppear {
        from { opacity: 0; transform: scale(1.07); }
        to { opacity: .8; transform: scale(1.01); }
      }

      @keyframes mixCardAppear {
        from { opacity: 0; transform: translateY(22px) scale(.97); filter: blur(5px); }
        to { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
      }

      @media (max-width: 520px) {
        .mix-login { padding: 25px 14px !important; }
        .mix-login-card { padding: 31px 23px 24px !important; }
        .mix-logo { font-size: 48px !important; }
        .mix-login-card h1 { font-size: 22px !important; }
        .mix-volume-control { left: 12px !important; bottom: 12px !important; }
      }
    `}</style>
  );
}

function AttendancePage({ members, followers, admin, date, setDate, setError }) {
  const [loaded, setLoaded] = useState({ date: '', records: {}, failed: false });
  const [saving, setSaving] = useState({});
  const [attempt, setAttempt] = useState(0);

  const people = [
    ...members.map(m => ({ ...m, type: 'member', typeLabel: 'عضو' })),
    ...followers.map(f => ({ ...f, type: 'follower', typeLabel: 'تابع' }))
  ];

  const ready = loaded.date === date && !loaded.failed;
  const failed = loaded.date === date && loaded.failed;

  useEffect(() => {
    let active = true;
    setLoaded({ date: '', records: {}, failed: false });

    async function loadAttendance() {
      try {
        const { data, error } = await supabase.from('mix_attendance')
          .select('person_type, person_id, status')
          .eq('attendance_date', date);

        if (error) throw error;
        if (!active) return;

        const records = {};
        (data || []).forEach(r => { records[`${r.person_type}:${r.person_id}`] = r.status; });
        setLoaded({ date, records, failed: false });
      } catch (err) {
        if (!active) return;
        setError(`تعذر تحميل التحضير: ${getErrorMessage(err)}`);
        setLoaded({ date, records: {}, failed: true });
      }
    }

    loadAttendance();
    return () => { active = false; };
  }, [date, attempt]);

  async function saveStatus(person, status) {
    const key = `${person.type}:${person.id}`;
    const savingKey = `${date}:${key}`;
    if (!admin || !ready || saving[savingKey]) return;

    setSaving(current => ({ ...current, [savingKey]: true }));
    setError('');

    const updateRecord = () => supabase.from('mix_attendance')
      .update({ status })
      .eq('person_type', person.type)
      .eq('person_id', person.id)
      .eq('attendance_date', date)
      .select('id');

    try {
      let { data, error } = await updateRecord();
      if (error) throw error;

      if (!data?.length) {
        const { error: insertError } = await supabase.from('mix_attendance').insert({
          person_type: person.type,
          person_id: person.id,
          attendance_date: date,
          status
        });

        if (insertError?.code === '23505') {
          ({ data, error } = await updateRecord());
          if (error) throw error;
          if (!data?.length) throw insertError;
        } else if (insertError) throw insertError;
      }

      setLoaded(current => current.date === date
        ? { ...current, records: { ...current.records, [key]: status } }
        : current);
    } catch (err) {
      setError(`تعذر حفظ تحضير ${person.name}: ${getErrorMessage(err)}`);
    } finally {
      setSaving(current => ({ ...current, [savingKey]: false }));
    }
  }

  const countOf = status => people.filter(p => loaded.records[`${p.type}:${p.id}`] === status).length;

  return (
    <>
      {ready && <div className="mix-stats">{attendanceStatuses.map(s => <Stat key={s} title={s} value={countOf(s)} />)}</div>}
      <Panel title="التحضير اليومي" action={
        <label style={{ ...fieldLabelStyle, gridAutoFlow: 'column', alignItems: 'center' }}>
          التاريخ
          <input type="date" value={date} onChange={e => e.target.value && setDate(e.target.value)} style={{ ...financeInputStyle, width: 'auto', colorScheme: 'dark' }} />
        </label>
      }>
        {!ready && !failed && <p>جاري تحميل سجل التحضير...</p>}
        {failed && <button type="button" style={editButtonStyle} onClick={() => setAttempt(n => n + 1)}>إعادة المحاولة</button>}

        {ready && people.map(person => {
          const key = `${person.type}:${person.id}`;
          const current = loaded.records[key];
          const isSaving = saving[`${date}:${key}`];

          return (
            <div key={key} style={attendanceRowStyle}>
              <div style={memberNameCellStyle}>
                <strong>{person.name}</strong>
                <small style={typeBadgeStyle}>{person.typeLabel}</small>
                {isSaving && <small>جاري الحفظ...</small>}
                {!current && !isSaving && <small style={{ color: '#a7a7a7' }}>لم يُسجَّل</small>}
              </div>
              {admin ? (
                <div style={statusGroupStyle}>
                  {attendanceStatuses.map(s => (
                    <button key={s} type="button" aria-pressed={current === s} disabled={isSaving}
                      onClick={() => saveStatus(person, s)}
                      style={current === s ? activeStatusStyle : editButtonStyle}>{s}</button>
                  ))}
                </div>
              ) : current && <span style={typeBadgeStyle}>{current}</span>}
            </div>
          );
        })}
        {ready && !people.length && <p>لا يوجد أعضاء أو تابعين حتى الآن</p>}
      </Panel>
    </>
  );
}

function Stat({ title, value }) {
  return <div className="mix-stat"><small>{title}</small><strong>{value}</strong></div>;
}

function Panel({ title, action, children }) {
  return (
    <section className="mix-panel">
      <div className="mix-panel-header"><h3>{title}</h3>{action}</div>
      {children}
    </section>
  );
}

function ProgressTaskCard({ task, totalBalance }) {
  if (!task) return null;
  const target = Number(task.target_amount || 0);
  const current = Number(totalBalance || 0);
  const remaining = Math.max(0, target - current);

  return (
    <Panel title="تقدم المهمة المحددة">
      <div style={{ display: 'grid', gap: '12px' }}>
        <strong style={{ color: '#d6bd83', fontSize: '18px' }}>{task.title}</strong>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
          <strong style={{ fontSize: '22px' }}>{money(current)} / {money(target)}</strong>
          <span style={{ color: '#d6bd83' }}>المتبقي: {money(remaining)}</span>
        </div>
        <div className="mix-progress"><span style={{ width: `${target > 0 ? Math.min(100, current / target * 100) : 0}%` }} /></div>
      </div>
    </Panel>
  );
}

function TaskTable({ tasks, admin, changeTask, setProgressTask, savingProgressTask = false }) {
  const [targetDrafts, setTargetDrafts] = useState({});

  useEffect(() => {
    setTargetDrafts(current => {
      const next = { ...current };
      tasks.forEach(task => {
        if (next[task.id] === undefined) next[task.id] = String(task.target_amount ?? '');
      });
      return next;
    });
  }, [tasks]);

  const canSetProgress = admin && typeof setProgressTask === 'function';

  return (
    <div className="mix-table-wrap">
      <table>
        <thead><tr><th>المهمة</th><th>الحالة</th>{admin && <th>تحديث الحالة</th>}{canSetProgress && <th>مهمة التقدم المالي</th>}</tr></thead>
        <tbody>
          {tasks.map(t => (
            <tr key={t.id}>
              <td>{t.title}{t.is_progress_task && <small style={{ display: 'inline-block', marginRight: '8px', color: '#d6bd83' }}>• المهمة المحددة</small>}</td>
              <td>{t.status}</td>
              {admin && <td><select value={t.status} onChange={e => changeTask(t.id, e.target.value)}><option>جديدة</option><option>قيد التنفيذ</option><option>مكتملة</option></select></td>}
              {canSetProgress && (
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '7px', minWidth: '190px' }}>
                    <input type="number" min="1" step="any" value={targetDrafts[t.id] ?? ''}
                      onChange={e => setTargetDrafts(current => ({ ...current, [t.id]: e.target.value }))}
                      placeholder="الهدف المالي" style={{ ...financeInputStyle, width: '135px', padding: '8px' }} />
                    <button type="button" style={t.is_progress_task ? activeStatusStyle : editButtonStyle}
                      disabled={savingProgressTask} onClick={() => setProgressTask(t.id, targetDrafts[t.id])}>
                      {savingProgressTask ? 'جاري الحفظ...' : t.is_progress_task ? 'تحديث الهدف' : 'اعتماد كمهمة التقدم'}
                    </button>
                  </div>
                </td>
              )}
            </tr>
          ))}
          {!tasks.length && <tr><td colSpan={canSetProgress ? 4 : admin ? 3 : 2}>لا توجد مهام</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

const memberNameCellStyle = { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '10px', minWidth: '180px' };
const editButtonStyle = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '7px', padding: '8px 11px', border: '1px solid rgba(190,160,95,.5)', borderRadius: '8px', background: 'rgba(190,160,95,.12)', color: '#d6bd83', cursor: 'pointer', fontWeight: 600, whiteSpace: 'nowrap' };
const attendanceRowStyle = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', padding: '14px 0', borderBottom: '1px solid rgba(190,160,95,.18)' };
const statusGroupStyle = { display: 'flex', flexWrap: 'wrap', gap: '8px' };
const activeStatusStyle = { ...editButtonStyle, background: '#b69a5c', color: '#111' };
const typeBadgeStyle = { padding: '3px 9px', borderRadius: '20px', border: '1px solid rgba(190,160,95,.35)', color: '#d6bd83' };
const modalOverlayStyle = { position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,.78)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '18px' };
const modalStyle = { width: '100%', maxWidth: '460px', background: '#151820', color: '#f5f5f5', border: '1px solid rgba(190,160,95,.35)', borderRadius: '16px', padding: '25px', boxShadow: '0 20px 70px rgba(0,0,0,.5)' };
const modalHeaderStyle = { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '15px', marginBottom: '25px' };
const closeButtonStyle = { border: 0, background: 'transparent', color: '#aaa', cursor: 'pointer', padding: '4px' };
const formFieldsStyle = { display: 'grid', gap: '17px' };
const fieldLabelStyle = { display: 'grid', gap: '8px', color: '#d6bd83', fontSize: '14px', fontWeight: 600 };
const financeInputStyle = { width: '100%', boxSizing: 'border-box', padding: '13px', borderRadius: '8px', border: '1px solid #383d48', background: '#202530', color: '#fff', fontSize: '16px', outline: 'none' };
const modalActionsStyle = { display: 'flex', gap: '10px', marginTop: '25px' };
const cancelButtonStyle = { flex: 1, padding: '12px', borderRadius: '8px', border: '1px solid #444', background: 'transparent', color: '#ddd', cursor: 'pointer' };
const saveButtonStyle = { flex: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '12px', borderRadius: '8px', border: 0, background: '#b69a5c', color: '#111', fontWeight: 700, cursor: 'pointer' };

export default function App() {
  return <MixDashboard />;
}
/* ===== تصميم شاشة دخول MIX ===== */
if (typeof document !== 'undefined' && !document.getElementById('mix-login-theme')) {
  const style = document.createElement('style');
  style.id = 'mix-login-theme';
  style.textContent = `
    html body .mix-login { padding-top: 90px !important; padding-bottom: 80px !important; }
    html body .mix-login .mix-logo { display: none !important; }

    html body .mix-login::after {
      content: "MIX"; position: absolute; top: 22px; left: 30px; z-index: 4; direction: ltr;
      font: 950 38px/1.15 Arial, sans-serif; letter-spacing: .18em; color: #f4f4f4;
      border-bottom: 3px solid #b32637; text-shadow: 0 3px 18px #000;
      transition: transform .25s, text-shadow .25s;
    }
    html body .mix-login::after:hover { transform: scale(1.06); text-shadow: 0 0 22px #c8283c; }

    html body .mix-login::before {
      content: "MIX • THE NEXT LEVEL"; position: absolute; top: 40px; right: 30px; z-index: 4;
      direction: ltr; font: 600 10px Arial, sans-serif; letter-spacing: .28em; color: #ddd;
    }

    html body .mix-login .mix-login-slideshow {
      transform: translate(var(--px, 0px), var(--py, 0px)) scale(1.04);
      transition: transform .35s ease-out;
    }
    html body .mix-login .mix-login-photo { filter: brightness(.75) contrast(1.08) !important; }
    html body .mix-login .mix-login-shade {
      background:
        radial-gradient(circle 240px at var(--mx, -500px) var(--my, -500px), rgba(190,28,48,.25), transparent),
        radial-gradient(ellipse at center, transparent 30%, rgba(0,0,0,.65)),
        linear-gradient(135deg, rgba(130,14,30,.25), transparent 45%, rgba(130,14,30,.2)) !important;
    }

    html body .mix-login .mix-login-card {
      background: linear-gradient(145deg, rgba(20,20,26,.45), rgba(8,8,12,.55), rgba(60,10,20,.42)) !important;
      backdrop-filter: blur(12px) !important;
      -webkit-backdrop-filter: blur(12px) !important;
      transition: border-color .3s, box-shadow .3s !important;
    }
    html body .mix-login .mix-login-card:hover {
      border-color: rgba(200,50,70,.55) !important;
      box-shadow: 0 30px 90px rgba(0,0,0,.7), 0 0 50px rgba(170,25,45,.3) !important;
    }

    @media (max-width: 640px) {
      html body .mix-login::after { left: 18px; font-size: 28px; }
      html body .mix-login::before { top: 32px; right: 16px; font-size: 8px; letter-spacing: .12em; }
    }
    @media (prefers-reduced-motion: reduce) {
      html body .mix-login .mix-login-slideshow { transform: none; transition: none; }
    }
  `;
  document.head.appendChild(style);

  document.addEventListener('pointermove', e => {
    const screen = e.pointerType === 'mouse' && document.querySelector('.mix-login');
    if (!screen) return;
    const r = screen.getBoundingClientRect();
    screen.style.setProperty('--mx', `${e.clientX - r.left}px`);
    screen.style.setProperty('--my', `${e.clientY - r.top}px`);
    screen.style.setProperty('--px', `${(0.5 - e.clientX / window.innerWidth) * 18}px`);
    screen.style.setProperty('--py', `${(0.5 - e.clientY / window.innerHeight) * 14}px`);
  });
}
