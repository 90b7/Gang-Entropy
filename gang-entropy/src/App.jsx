import React, { useEffect, useState } from 'react';
import { supabase } from './supabase';
import {
  LayoutDashboard, Users, Wallet, ClipboardList,
  ChartNoAxesCombined, LogOut, Plus, Trash2, Menu, X,
  Pencil, Save, XCircle, UserPlus, CalendarCheck, Settings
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

// تاريخ اليوم حسب توقيت جهاز المستخدم
function todayDate() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

const money = n => new Intl.NumberFormat('en-US').format(Number(n) || 0);

function getErrorMessage(error) {
  if (!error) return 'خطأ غير معروف';
  return [
    error.message,
    error.details,
    error.hint,
    error.code ? `Code: ${error.code}` : ''
  ].filter(Boolean).join(' — ');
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
  const [showLoginIntro, setShowLoginIntro] = useState(false);
  const [siteSettings, setSiteSettings] = useState({ background_url: '', music_url: '', background_x: 50, background_y: 50, background_zoom: 100, volume: 65 });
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

      if (accessError) {
        console.error('MIX ACCESS ERROR:', accessError);
        setError(`تعذر قراءة صلاحيات الحساب: ${getErrorMessage(accessError)}`);
        setLoading(false);
        return false;
      }

      if (!access) {
        setRole('');
        setError(`هذا الحساب غير موجود في MIX. رقم الحساب: ${user.id}`);
        setLoading(false);
        return false;
      }

      const normalizedRole = String(access.role || '')
        .trim()
        .toLowerCase();

      if (!['admin', 'member'].includes(normalizedRole)) {
        setRole('');
        setError(`صلاحية الحساب غير معروفة: ${access.role}`);
        setLoading(false);
        return false;
      }

      setRole(normalizedRole);

      const { data: appearance } = await supabase.from('mix_site_settings').select('settings').eq('id', 'global').maybeSingle();
      if (appearance?.settings) { setSiteSettings(old => ({ ...old, ...appearance.settings })); if (Number.isFinite(Number(appearance.settings.volume))) setVolume(Number(appearance.settings.volume)); }

      const [membersResult, tasksResult, followersResult] = await Promise.all([
        supabase
          .from('mix_members')
          .select('*')
          .order('created_at', { ascending: true }),

        supabase
          .from('mix_tasks')
          .select('*')
          .order('created_at', { ascending: false }),

        supabase
          .from('mix_followers')
          .select('*')
          .order('created_at', { ascending: true })
      ]);

      if (membersResult.error) {
        console.error('MIX MEMBERS ERROR:', membersResult.error);
        setError(`خطأ تحميل الأعضاء: ${getErrorMessage(membersResult.error)}`);
      } else {
        setMembers(membersResult.data || []);
      }

      if (tasksResult.error) {
        console.error('MIX TASKS ERROR:', tasksResult.error);
        setError(`خطأ تحميل المهام: ${getErrorMessage(tasksResult.error)}`);
      } else {
        setTasks(tasksResult.data || []);
      }

      if (followersResult.error) {
        console.error('MIX FOLLOWERS ERROR:', followersResult.error);
        setError(`خطأ تحميل التابعين: ${getErrorMessage(followersResult.error)}`);
      } else {
        setFollowers(followersResult.data || []);
      }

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
      const { data: publicAppearance } = await supabase.from('mix_site_settings').select('settings').eq('id', 'global').maybeSingle();
      if (active && publicAppearance?.settings) {
        setSiteSettings(old => ({ ...old, ...publicAppearance.settings }));
        if (Number.isFinite(Number(publicAppearance.settings.volume))) setVolume(Number(publicAppearance.settings.volume));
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

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((event, currentSession) => {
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
    const loadedSuccessfully = await loadData(data.user);
    if (loadedSuccessfully) setShowLoginIntro(true);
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

    const { error: insertError } = await supabase
      .from('mix_members')
      .insert({ name: memberName.trim() });

    if (insertError) {
      setError(`تعذر إضافة العضو: ${getErrorMessage(insertError)}`);
    } else {
      setMemberName('');
      await refresh();
    }
  }

  async function addFollower(e) {
    e.preventDefault();
    if (!admin || !followerName.trim()) return;

    const { error: insertError } = await supabase
      .from('mix_followers')
      .insert({
        name: followerName.trim(),
        balance: 0,
        income: 0,
        expenses: 0
      });

    if (insertError) {
      setError(`تعذر إضافة التابع: ${getErrorMessage(insertError)}`);
    } else {
      setFollowerName('');
      await refresh();
    }
  }

  async function addTask(e) {
    e.preventDefault();
    if (!admin || !taskTitle.trim()) return;

    const { error: insertError } = await supabase
      .from('mix_tasks')
      .insert({
        title: taskTitle.trim(),
        status: 'جديدة'
      });

    if (insertError) {
      setError(`تعذر إضافة المهمة: ${getErrorMessage(insertError)}`);
    } else {
      setTaskTitle('');
      await refresh();
    }
  }

  async function changeTask(id, status) {
    if (!admin) return;

    const { error: updateError } = await supabase
      .from('mix_tasks')
      .update({ status })
      .eq('id', id);

    if (updateError) {
      setError(`تعذر تحديث المهمة: ${getErrorMessage(updateError)}`);
    } else {
      await refresh();
    }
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

    // إلغاء تحديد المهمة السابقة أولاً، ثم اعتماد المهمة الجديدة.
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
      .update({
        is_progress_task: true,
        target_amount: target
      })
      .eq('id', id);

    if (updateError) {
      setError(`تعذر اعتماد مهمة التقدم: ${getErrorMessage(updateError)}`);
    } else {
      await refresh();
    }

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

    if (
      !Number.isFinite(balance) ||
      !Number.isFinite(income) ||
      !Number.isFinite(expenses) ||
      editBalance.trim() === '' ||
      editIncome.trim() === '' ||
      editExpenses.trim() === ''
    ) {
      setError('تأكد من إدخال أرقام صحيحة في جميع الخانات.');
      return;
    }

    setSavingFinance(true);
    setError('');

    const { data: updated, error: updateError } = await supabase
      .from(editingType === 'follower' ? 'mix_followers' : 'mix_members')
      .update({
        balance,
        income,
        expenses
      })
      .eq('id', editingMember.id)
      .select('id');

    if (updateError) {
      console.error('MIX FINANCE UPDATE ERROR:', updateError);
      setError(`تعذر حفظ البيانات المالية: ${getErrorMessage(updateError)}`);
      setSavingFinance(false);
      return;
    }

    // سياسات RLS قد تمنع التحديث دون إرجاع خطأ
    if (editingType === 'follower' && !updated?.length) {
      setError('لم يتم حفظ بيانات التابع. تحقق من صلاحيات الجدول في Supabase.');
      setSavingFinance(false);
      return;
    }

    setEditingMember(null);
    setSavingFinance(false);
    await refresh();
  }

  async function deleteMember(id) {
    if (!admin || !window.confirm('هل تريد حذف العضو؟')) return;

    const { error: deleteError } = await supabase
      .from('mix_members')
      .delete()
      .eq('id', id);

    if (deleteError) {
      setError(`تعذر حذف العضو: ${getErrorMessage(deleteError)}`);
    } else {
      await refresh();
    }
  }

  async function deleteFollower(id) {
    if (!admin || !window.confirm('هل تريد حذف التابع؟')) return;

    const { data: deleted, error: deleteError } = await supabase
      .from('mix_followers')
      .delete()
      .eq('id', id)
      .select('id');

    if (deleteError) {
      setError(`تعذر حذف التابع: ${getErrorMessage(deleteError)}`);
    } else if (!deleted?.length) {
      setError('لم يتم حذف التابع. تحقق من صلاحيات الجدول في Supabase.');
    } else {
      await refresh();
    }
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
        const { error: uploadError } = await supabase.storage.from('mix-assets').upload(path, backgroundFile, { upsert: true });
        if (uploadError) throw uploadError;
        next.background_url = supabase.storage.from('mix-assets').getPublicUrl(path).data.publicUrl;
      }
      if (musicFile) {
        const path = `music/mix-${Date.now()}-${musicFile.name.replace(/[^a-zA-Z0-9._-]/g, '-')}`;
        const { error: uploadError } = await supabase.storage.from('mix-assets').upload(path, musicFile, { upsert: true });
        if (uploadError) throw uploadError;
        next.music_url = supabase.storage.from('mix-assets').getPublicUrl(path).data.publicUrl;
      }
      const { error: saveError } = await supabase.from('mix_site_settings').upsert({ id: 'global', settings: next });
      if (saveError) throw saveError;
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

  if (loading) {
    return (
      <>
        <AudioLayer audioRef={audioRef} session={session} volume={volume} muted={muted} musicUrl={siteSettings.music_url} />
        <main className="mix-login">
          <LoginSlideshow backgroundUrl={siteSettings.background_url} backgroundX={siteSettings.background_x} backgroundY={siteSettings.background_y} backgroundZoom={siteSettings.background_zoom} />
          <VolumeControl audioRef={audioRef} volume={volume} setVolume={setVolume} muted={muted} setMuted={setMuted} />
        <div className="mix-login-card">
          <div className="mix-logo">M<span>I</span>X</div>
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
        <main className="mix-login">
          <LoginSlideshow backgroundUrl={siteSettings.background_url} backgroundX={siteSettings.background_x} backgroundY={siteSettings.background_y} backgroundZoom={siteSettings.background_zoom} />
          <VolumeControl audioRef={audioRef} volume={volume} setVolume={setVolume} muted={muted} setMuted={setMuted} />
        <div className="mix-login-card">
          <div className="mix-logo">M<span>I</span>X</div>
          <small className="mix-kicker">GANG MANAGEMENT SYSTEM</small>
          <h1>تسجيل الدخول</h1>
          <p>مرحباً بك في نظام MIX</p>

          <form onSubmit={login}>
            <label>البريد الإلكتروني</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="البريد الإلكتروني"
              required
            />

            <label>كلمة المرور</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="كلمة المرور"
              required
            />

            <button disabled={busy}>
              {busy ? 'جاري الدخول...' : 'دخول النظام'}
            </button>
          </form>

          {error && <div className="mix-error">{error}</div>}
          <small className="mix-footer-text">AUTHORIZED ACCESS ONLY</small>
        </div>
        </main>
      </>
    );
  }

  const totalBalance = members.reduce(
    (s, m) => s + Number(m.balance || 0), 0
  );
  const totalIncome = members.reduce(
    (s, m) => s + Number(m.income || 0), 0
  );
  const totalExpenses = members.reduce(
    (s, m) => s + Number(m.expenses || 0), 0
  );
  const completed = tasks.filter(t => t.status === 'مكتملة').length;

  return (
    <>
    <AudioLayer audioRef={audioRef} session={session} volume={volume} muted={muted} musicUrl={siteSettings.music_url} />
    <VolumeControl audioRef={audioRef} volume={volume} setVolume={setVolume} muted={muted} setMuted={setMuted} />
    {showLoginIntro && <LoginSuccessIntro onFinish={() => setShowLoginIntro(false)} />}
    <div className="mix-app" dir="rtl">
      <style>{`.mix-appearance-form{width:100%}.mix-appearance-grid{display:grid;grid-template-columns:1fr 1fr;gap:22px}.mix-appearance-controls{display:grid;gap:11px}.mix-appearance-controls label{color:#d6d6d6;font-size:13px}.mix-appearance-controls input[type=file]{padding:10px;background:#101014;border:1px solid #373037;border-radius:8px;color:#ddd}.mix-appearance-controls input[type=range]{width:100%;accent-color:#b21f32}.mix-appearance-controls button{padding:13px;border:0;border-radius:9px;background:linear-gradient(120deg,#a71925,#5b1019);color:white;font-weight:800;cursor:pointer}.mix-appearance-preview{height:290px;position:relative;overflow:hidden;border:1px solid rgba(180,35,50,.5);border-radius:12px;background:#08080b;display:grid;place-items:center}.mix-appearance-preview small{position:absolute;z-index:2;top:10px;right:12px;background:#000a;padding:5px 9px;border-radius:5px}.mix-appearance-preview img{width:100%;height:100%;object-fit:cover}.mix-preview-empty{font-size:64px;letter-spacing:14px;color:#aaa}@media(max-width:700px){.mix-appearance-grid{grid-template-columns:1fr}.mix-appearance-preview{height:210px}}`}</style>
      <aside className={`mix-sidebar ${menu ? 'open' : ''}`}>
        <div className="mix-brand">
          <b>M<span>I</span>X</b>
          <small>MANAGEMENT SYSTEM</small>
        </div>

        <div className="mix-nav-title">القائمة الرئيسية</div>

        {pages.filter(([id]) => id !== 'appearance' || admin).map(([id, label, Icon]) => (
          <button
            key={id}
            className={page === id ? 'active' : ''}
            onClick={() => {
              setPage(id);
              setMenu(false);
            }}
          >
            <Icon size={19} />
            {label}
          </button>
        ))}

        <div className="mix-sidebar-bottom">
          <span>● النظام متصل</span>
          <button onClick={logout}>
            <LogOut size={18} /> تسجيل الخروج
          </button>
        </div>
      </aside>

      <main className="mix-main">
        <header className="mix-header">
          <button
            className="mix-menu"
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>

          <div>
            <small>MIX • CONTROL CENTER</small>
            <h2>{pages.find(p => p[0] === page)?.[1]}</h2>
          </div>

          <span className="mix-role">
            {admin ? 'مدير النظام' : 'عضو'}
          </span>
        </header>

        <div className="mix-content">
          {error && (
            <div className="mix-alert">
              {error}
              <button onClick={() => setError('')}>×</button>
            </div>
          )}

          {page === 'home' && (
            <>
              <section className="mix-hero">
                <div>
                  <small>WELCOME TO THE CREW</small>
                  <h1>إدارة <span>MIX</span></h1>
                  <p>
                    نظام إدارة العصابة ومتابعة الأعضاء والمهام والبيانات.
                  </p>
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
                <ProgressTaskCard
                  task={tasks.find(t => t.is_progress_task)}
                  totalBalance={totalBalance}
                />
              )}

              <Panel title="آخر المهام">
                <TaskTable
                  tasks={tasks.slice(0, 5)}
                  admin={admin}
                  changeTask={changeTask}
                />
              </Panel>
            </>
          )}

          {page === 'members' && (
            <Panel
              title="الأعضاء"
              action={admin && (
                <form className="mix-add-form" onSubmit={addMember}>
                  <input
                    value={memberName}
                    onChange={e => setMemberName(e.target.value)}
                    placeholder="اسم العضو"
                  />
                  <button>
                    <Plus size={16} /> إضافة عضو
                  </button>
                </form>
              )}
            >
              <div className="mix-table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>اسم العضو</th>
                      <th>الرصيد</th>
                      <th>الإيرادات</th>
                      <th>المصروفات</th>
                      {admin && <th>حذف</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((m, i) => (
                      <tr key={m.id}>
                        <td>{i + 1}</td>
                        <td>
                          <div style={memberNameCellStyle}>
                            <strong>{m.name}</strong>
                            {admin && (
                              <button
                                type="button"
                                style={editButtonStyle}
                                onClick={() => openFinanceEditor(m)}
                                title="تعديل البيانات المالية"
                              >
                                <Pencil size={14} />
                                تعديل
                              </button>
                            )}
                          </div>
                        </td>
                        <td>{money(m.balance)}</td>
                        <td>{money(m.income)}</td>
                        <td>{money(m.expenses)}</td>
                        {admin && (
                          <td>
                            <button
                              className="mix-delete"
                              onClick={() => deleteMember(m.id)}
                              title="حذف العضو"
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                    {!members.length && (
                      <tr>
                        <td colSpan={admin ? 6 : 5}>
                          لا يوجد أعضاء حتى الآن
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Panel>
          )}

          {page === 'followers' && (
            <Panel
              title="التابعين"
              action={admin && (
                <form className="mix-add-form" onSubmit={addFollower}>
                  <input
                    value={followerName}
                    onChange={e => setFollowerName(e.target.value)}
                    placeholder="اسم التابع"
                  />
                  <button>
                    <Plus size={16} /> إضافة تابع
                  </button>
                </form>
              )}
            >
              <div className="mix-table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>اسم التابع</th>
                      <th>الرصيد</th>
                      <th>الإيرادات</th>
                      <th>المصروفات</th>
                      {admin && <th>حذف</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {followers.map((f, i) => (
                      <tr key={f.id}>
                        <td>{i + 1}</td>
                        <td>
                          <div style={memberNameCellStyle}>
                            <strong>{f.name}</strong>
                            {admin && (
                              <button
                                type="button"
                                style={editButtonStyle}
                                onClick={() => openFinanceEditor(f, 'follower')}
                                title="تعديل البيانات المالية"
                              >
                                <Pencil size={14} />
                                تعديل
                              </button>
                            )}
                          </div>
                        </td>
                        <td>{money(f.balance)}</td>
                        <td>{money(f.income)}</td>
                        <td>{money(f.expenses)}</td>
                        {admin && (
                          <td>
                            <button
                              className="mix-delete"
                              onClick={() => deleteFollower(f.id)}
                              title="حذف التابع"
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                    {!followers.length && (
                      <tr>
                        <td colSpan={admin ? 6 : 5}>
                          لا يوجد تابعين حتى الآن
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Panel>
          )}

          {page === 'attendance' && (
            <AttendancePage
              members={members}
              followers={followers}
              admin={admin}
              date={attendanceDate}
              setDate={setAttendanceDate}
              setError={setError}
            />
          )}

          {page === 'finance' && (
            <>
              <div className="mix-stats">
                <Stat title="إجمالي الأرصدة" value={money(totalBalance)} />
                <Stat title="الإيرادات" value={money(totalIncome)} />
                <Stat title="المصروفات" value={money(totalExpenses)} />
                <Stat
                  title="الصافي"
                  value={money(totalIncome - totalExpenses)}
                />
              </div>

              <Panel title="البيانات المالية للأعضاء">
                <div className="mix-table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>العضو</th>
                        <th>الرصيد</th>
                        <th>الإيرادات</th>
                        <th>المصروفات</th>
                      </tr>
                    </thead>
                    <tbody>
                      {members.map(m => (
                        <tr key={m.id}>
                          <td>
                            <div style={memberNameCellStyle}>
                              <strong>{m.name}</strong>
                              {admin && (
                                <button
                                  type="button"
                                  style={editButtonStyle}
                                  onClick={() => openFinanceEditor(m)}
                                >
                                  <Pencil size={14} />
                                  تعديل البيانات
                                </button>
                              )}
                            </div>
                          </td>
                          <td>{money(m.balance)}</td>
                          <td>{money(m.income)}</td>
                          <td>{money(m.expenses)}</td>
                        </tr>
                      ))}
                      {!members.length && (
                        <tr>
                          <td colSpan={4}>لا توجد بيانات</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </Panel>
            </>
          )}

          {page === 'tasks' && (
            <Panel
              title="المهام"
              action={admin && (
                <form className="mix-add-form" onSubmit={addTask}>
                  <input
                    value={taskTitle}
                    onChange={e => setTaskTitle(e.target.value)}
                    placeholder="عنوان المهمة"
                  />
                  <button>
                    <Plus size={16} /> إضافة مهمة
                  </button>
                </form>
              )}
            >
              <TaskTable
                tasks={tasks}
                admin={admin}
                changeTask={changeTask}
                setProgressTask={setProgressTask}
                savingProgressTask={savingProgressTask}
              />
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
                    <label>رفع مقطع موسيقي جديد</label>
                    <input type="file" accept="audio/*" onChange={e => setMusicFile(e.target.files?.[0] || null)} />
                    <label>مستوى الصوت: {siteSettings.volume ?? volume}%</label>
                    <input type="range" min="0" max="100" value={siteSettings.volume ?? volume} onChange={e => { const v = Number(e.target.value); setSiteSettings(x => ({ ...x, volume: v })); setVolume(v); }} />
                    <button type="submit" disabled={savingAppearance}>{savingAppearance ? 'جاري الحفظ...' : 'حفظ وتطبيق الإعدادات'}</button>
                  </div>
                  <div className="mix-appearance-preview">
                    <small>معاينة الخلفية</small>
                    {(previewBackground || siteSettings.background_url) ? <img src={previewBackground || siteSettings.background_url} alt="معاينة خلفية MIX" style={{ objectPosition: `${siteSettings.background_x}% ${siteSettings.background_y}%`, transform: `scale(${siteSettings.background_zoom / 100})` }} /> : <div className="mix-preview-empty">MIX</div>}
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
                <Stat
                  title="المهام المتبقية"
                  value={tasks.length - completed}
                />
                <Stat
                  title="صافي الإيرادات"
                  value={money(totalIncome - totalExpenses)}
                />
              </div>

              <Panel title="نسبة إنجاز المهام">
                <h2>
                  {tasks.length
                    ? Math.round(completed / tasks.length * 100)
                    : 0}%
                </h2>
                <div className="mix-progress">
                  <span
                    style={{
                      width: `${
                        tasks.length
                          ? completed / tasks.length * 100
                          : 0
                      }%`
                    }}
                  />
                </div>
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
                <small style={{ color: '#ef5965' }}>MIX FINANCIAL CONTROL</small>
                <h2 style={{ margin: '8px 0 0' }}>
                  {editingType === 'follower'
                    ? 'تعديل بيانات التابع'
                    : 'تعديل بيانات العضو'}
                </h2>
                <p style={{ color: '#a7a7a7', marginBottom: 0 }}>
                  {editingMember.name}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setEditingMember(null)}
                style={closeButtonStyle}
              >
                <XCircle size={22} />
              </button>
            </div>

            <div style={formFieldsStyle}>
              <label style={fieldLabelStyle}>
                الرصيد
                <input
                  type="number"
                  step="any"
                  value={editBalance}
                  onChange={e => setEditBalance(e.target.value)}
                  style={financeInputStyle}
                  required
                />
              </label>

              <label style={fieldLabelStyle}>
                الإيرادات
                <input
                  type="number"
                  step="any"
                  value={editIncome}
                  onChange={e => setEditIncome(e.target.value)}
                  style={financeInputStyle}
                  required
                />
              </label>

              <label style={fieldLabelStyle}>
                المصروفات
                <input
                  type="number"
                  step="any"
                  value={editExpenses}
                  onChange={e => setEditExpenses(e.target.value)}
                  style={financeInputStyle}
                  required
                />
              </label>
            </div>

            <div style={modalActionsStyle}>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                style={cancelButtonStyle}
                disabled={savingFinance}
              >
                إلغاء
              </button>

              <button
                type="submit"
                style={saveButtonStyle}
                disabled={savingFinance}
              >
                <Save size={17} />
                {savingFinance ? 'جاري الحفظ...' : 'حفظ التعديلات'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
    </>
  );
}


function AudioLayer({ audioRef, session, volume, muted, musicUrl }) {
  React.useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const applyAudioSettings = () => {
      audio.volume = muted ? 0 : Math.max(0, Math.min(100, Number(volume) || 0)) / 100;
      audio.muted = Boolean(muted);
    };

    const tryPlay = () => {
      applyAudioSettings();
      const result = audio.play();
      if (result && typeof result.catch === 'function') result.catch(() => {});
    };

    applyAudioSettings();
    tryPlay();

    // بعض المتصفحات تمنع التشغيل التلقائي؛ نعيد المحاولة عند أول تفاعل حقيقي.
    const unlockAudio = () => {
      tryPlay();
      document.removeEventListener('pointerdown', unlockAudio);
      document.removeEventListener('keydown', unlockAudio);
      document.removeEventListener('touchstart', unlockAudio);
    };
    document.addEventListener('pointerdown', unlockAudio, { passive: true });
    document.addEventListener('keydown', unlockAudio);
    document.addEventListener('touchstart', unlockAudio, { passive: true });

    const onCanPlay = () => tryPlay();
    audio.addEventListener('canplay', onCanPlay);

    return () => {
      document.removeEventListener('pointerdown', unlockAudio);
      document.removeEventListener('keydown', unlockAudio);
      document.removeEventListener('touchstart', unlockAudio);
      audio.removeEventListener('canplay', onCanPlay);
    };
  }, [session, volume, muted, musicUrl, audioRef]);

  return musicUrl ? (
    <audio ref={audioRef} className="mix-audio-hidden" src={musicUrl} loop preload="auto" />
  ) : (
    <video ref={audioRef} className="mix-audio-hidden" src={session ? '/audio/access.mp4' : '/audio/intro.mp4'} loop playsInline preload="auto" aria-hidden="true" />
  );
}

function VolumeControl({ audioRef, volume, setVolume, muted, setMuted }) {
  return (
    <div className="mix-volume-control" dir="ltr">
      <button type="button" onClick={() => { const nextMuted = !muted; setMuted(nextMuted); if (!nextMuted && audioRef?.current) { audioRef.current.muted = false; audioRef.current.volume = Math.max(0, Math.min(100, Number(volume) || 0)) / 100; const playResult = audioRef.current.play(); if (playResult?.catch) playResult.catch(() => {}); } }} aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'}>
        {muted || Number(volume) === 0 ? '🔇' : '🔊'}
      </button>
      <input
        type="range"
        min="0"
        max="100"
        value={volume}
        onChange={e => setVolume(Number(e.target.value))}
        aria-label="مستوى الصوت"
      />
      <span>{muted ? '0' : volume}%</span>
    </div>
  );
}

function LoginSlideshow({ backgroundUrl, backgroundX = 50, backgroundY = 50, backgroundZoom = 100 }) {
  const slideshowImages = [
    '/members/1.png',
    '/members/2.jpg',
    '/members/3.png',
    '/members/4.png',
    '/members/5.png',
    '/members/6.jpg',
    '/members/7.png'
  ];

  const [current, setCurrent] = React.useState(0);

  React.useEffect(() => {
    // تحميل الصور مسبقاً حتى يكون الانتقال بينها سلساً.
    slideshowImages.forEach(src => {
      const image = new Image();
      image.src = src;
    });

    const timer = window.setInterval(() => {
      setCurrent(previous => (previous + 1) % slideshowImages.length);
    }, 2400);

    return () => window.clearInterval(timer);
  }, []);

  function handleImageError() {
    console.error('تعذر تحميل صورة السلايدشو:', slideshowImages[current]);
    setCurrent(previous => (previous + 1) % slideshowImages.length);
  }

  return (
    <div
      className="mix-login-slideshow"
      aria-hidden="true"
      style={backgroundUrl ? {
        backgroundImage: `url(${backgroundUrl})`,
        backgroundSize: `${backgroundZoom}%`,
        backgroundPosition: `${backgroundX}% ${backgroundY}%`
      } : undefined}
    >
      {!backgroundUrl && (
        <img
          key={slideshowImages[current]}
          className="mix-login-photo"
          src={slideshowImages[current]}
          alt=""
          onError={handleImageError}
        />
      )}
      <div className="mix-login-shade" />
    </div>
  );
}

function LoginSuccessIntro({ onFinish }) {
  React.useEffect(() => {
    const timer = window.setTimeout(onFinish, 3900);
    return () => window.clearTimeout(timer);
  }, [onFinish]);
  return (
    <div className="mix-access-intro">
      <div className="mix-access-grid" />
      <div className="mix-access-card">
        <small>SECURE AUTHENTICATION</small>
        <div className="mix-access-logo">MI<span>X</span></div>
        <strong>ACCESS GRANTED</strong>
        <p>WELCOME TO MIX OPERATIONS</p>
        <div className="mix-access-line" />
      </div>
    </div>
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
        const { data, error } = await supabase
          .from('mix_attendance')
          .select('person_type, person_id, status')
          .eq('attendance_date', date);

        if (error) throw error;
        if (!active) return;

        const records = {};
        (data || []).forEach(r => {
          records[`${r.person_type}:${r.person_id}`] = r.status;
        });
        setLoaded({ date, records, failed: false });
      } catch (err) {
        if (!active) return;
        console.error('MIX ATTENDANCE LOAD ERROR:', err);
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

    const updateRecord = () => supabase
      .from('mix_attendance')
      .update({ status })
      .eq('person_type', person.type)
      .eq('person_id', person.id)
      .eq('attendance_date', date)
      .select('id');

    try {
      // تحديث سجل اليوم إن وجد، وإلا إضافة سجل جديد
      let { data, error } = await updateRecord();
      if (error) throw error;

      if (!data?.length) {
        const { error: insertError } = await supabase
          .from('mix_attendance')
          .insert({
            person_type: person.type,
            person_id: person.id,
            attendance_date: date,
            status
          });

        if (insertError?.code === '23505') {
          // أضيف السجل في نفس اللحظة من جهاز آخر
          ({ data, error } = await updateRecord());
          if (error) throw error;
          if (!data?.length) throw insertError;
        } else if (insertError) {
          throw insertError;
        }
      }

      setLoaded(current => current.date === date
        ? { ...current, records: { ...current.records, [key]: status } }
        : current);
    } catch (err) {
      console.error('MIX ATTENDANCE SAVE ERROR:', err);
      setError(`تعذر حفظ تحضير ${person.name}: ${getErrorMessage(err)}`);
    } finally {
      setSaving(current => ({ ...current, [savingKey]: false }));
    }
  }

  const countOf = status => people.filter(
    p => loaded.records[`${p.type}:${p.id}`] === status
  ).length;

  return (
    <>
      {ready && (
        <div className="mix-stats">
          {attendanceStatuses.map(s => (
            <Stat key={s} title={s} value={countOf(s)} />
          ))}
        </div>
      )}

      <Panel
        title="التحضير اليومي"
        action={(
          <label style={{ ...fieldLabelStyle, gridAutoFlow: 'column', alignItems: 'center' }}>
            التاريخ
            <input
              type="date"
              value={date}
              onChange={e => e.target.value && setDate(e.target.value)}
              style={{ ...financeInputStyle, width: 'auto', colorScheme: 'dark' }}
            />
          </label>
        )}
      >
        {!ready && !failed && <p>جاري تحميل سجل التحضير...</p>}

        {failed && (
          <button
            type="button"
            style={editButtonStyle}
            onClick={() => setAttempt(n => n + 1)}
          >
            إعادة المحاولة
          </button>
        )}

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
                {!current && !isSaving && (
                  <small style={{ color: '#a7a7a7' }}>لم يُسجَّل</small>
                )}
              </div>

              {admin ? (
                <div style={statusGroupStyle}>
                  {attendanceStatuses.map(s => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={current === s}
                      disabled={isSaving}
                      onClick={() => saveStatus(person, s)}
                      style={current === s ? activeStatusStyle : editButtonStyle}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              ) : (
                current && <span style={typeBadgeStyle}>{current}</span>
              )}
            </div>
          );
        })}

        {ready && !people.length && <p>لا يوجد أعضاء أو تابعين حتى الآن</p>}
      </Panel>
    </>
  );
}

function Stat({ title, value }) {
  return (
    <div className="mix-stat">
      <small>{title}</small>
      <strong>{value}</strong>
    </div>
  );
}

function Panel({ title, action, children }) {
  return (
    <section className="mix-panel">
      <div className="mix-panel-header">
        <h3>{title}</h3>
        {action}
      </div>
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
        <strong style={{ color: '#ff6b75', fontSize: '18px' }}>
          {task.title}
        </strong>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px'
        }}>
          <strong style={{ fontSize: '22px' }}>
            {money(current)} / {money(target)}
          </strong>
          <span style={{ color: '#ff6b75' }}>
            المتبقي: {money(remaining)}
          </span>
        </div>
        <div className="mix-progress">
          <span
            style={{
              width: `${target > 0 ? Math.min(100, current / target * 100) : 0}%`
            }}
          />
        </div>
      </div>
    </Panel>
  );
}

function TaskTable({
  tasks,
  admin,
  changeTask,
  setProgressTask,
  savingProgressTask = false
}) {
  const [targetDrafts, setTargetDrafts] = useState({});

  useEffect(() => {
    setTargetDrafts(current => {
      const next = { ...current };
      tasks.forEach(task => {
        if (next[task.id] === undefined) {
          next[task.id] = String(task.target_amount ?? '');
        }
      });
      return next;
    });
  }, [tasks]);

  const canSetProgress = admin && typeof setProgressTask === 'function';

  return (
    <div className="mix-table-wrap">
      <table>
        <thead>
          <tr>
            <th>المهمة</th>
            <th>الحالة</th>
            {admin && <th>تحديث الحالة</th>}
            {canSetProgress && <th>مهمة التقدم المالي</th>}
          </tr>
        </thead>
        <tbody>
          {tasks.map(t => (
            <tr key={t.id}>
              <td>
                {t.title}
                {t.is_progress_task && (
                  <small style={{
                    display: 'inline-block',
                    marginRight: '8px',
                    color: '#ff6b75'
                  }}>
                    • المهمة المحددة
                  </small>
                )}
              </td>
              <td>{t.status}</td>
              {admin && (
                <td>
                  <select
                    value={t.status}
                    onChange={e => changeTask(t.id, e.target.value)}
                  >
                    <option>جديدة</option>
                    <option>قيد التنفيذ</option>
                    <option>مكتملة</option>
                  </select>
                </td>
              )}
              {canSetProgress && (
                <td>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '7px',
                    minWidth: '190px'
                  }}>
                    <input
                      type="number"
                      min="1"
                      step="any"
                      value={targetDrafts[t.id] ?? ''}
                      onChange={e => setTargetDrafts(current => ({
                        ...current,
                        [t.id]: e.target.value
                      }))}
                      placeholder="الهدف المالي"
                      style={{ ...financeInputStyle, width: '135px', padding: '8px' }}
                    />
                    <button
                      type="button"
                      style={t.is_progress_task ? activeStatusStyle : editButtonStyle}
                      disabled={savingProgressTask}
                      onClick={() => setProgressTask(t.id, targetDrafts[t.id])}
                    >
                      {savingProgressTask
                        ? 'جاري الحفظ...'
                        : t.is_progress_task
                          ? 'تحديث الهدف'
                          : 'اعتماد كمهمة التقدم'}
                    </button>
                  </div>
                </td>
              )}
            </tr>
          ))}
          {!tasks.length && (
            <tr>
              <td colSpan={canSetProgress ? 4 : admin ? 3 : 2}>
                لا توجد مهام
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

const memberNameCellStyle = {
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: '10px',
  minWidth: '180px'
};

const editButtonStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '7px',
  padding: '8px 11px',
  border: '1px solid rgba(190, 35, 50, 0.55)',
  borderRadius: '8px',
  background: 'rgba(190, 35, 50, 0.14)',
  color: '#ff6b75',
  cursor: 'pointer',
  fontWeight: 600,
  whiteSpace: 'nowrap'
};

const attendanceRowStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexWrap: 'wrap',
  gap: '12px',
  padding: '14px 0',
  borderBottom: '1px solid rgba(190, 35, 50, 0.20)'
};

const statusGroupStyle = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: '8px'
};

const activeStatusStyle = {
  ...editButtonStyle,
  background: '#b51f32',
  color: '#111'
};

const typeBadgeStyle = {
  padding: '3px 9px',
  borderRadius: '20px',
  border: '1px solid rgba(190, 35, 50, 0.38)',
  color: '#ff6b75'
};

const modalOverlayStyle = {
  position: 'fixed',
  inset: 0,
  zIndex: 9999,
  background: 'rgba(0, 0, 0, 0.78)',
  backdropFilter: 'blur(6px)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '18px'
};

const modalStyle = {
  width: '100%',
  maxWidth: '460px',
  background: '#151820',
  color: '#f5f5f5',
  border: '1px solid rgba(190, 35, 50, 0.38)',
  borderRadius: '16px',
  padding: '25px',
  boxShadow: '0 20px 70px rgba(0,0,0,0.5)'
};

const modalHeaderStyle = {
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'space-between',
  gap: '15px',
  marginBottom: '25px'
};

const closeButtonStyle = {
  border: 0,
  background: 'transparent',
  color: '#aaa',
  cursor: 'pointer',
  padding: '4px'
};

const formFieldsStyle = {
  display: 'grid',
  gap: '17px'
};

const fieldLabelStyle = {
  display: 'grid',
  gap: '8px',
  color: '#ff6b75',
  fontSize: '14px',
  fontWeight: 600
};

const financeInputStyle = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '13px',
  borderRadius: '8px',
  border: '1px solid #383d48',
  background: '#202530',
  color: '#fff',
  fontSize: '16px',
  outline: 'none'
};

const modalActionsStyle = {
  display: 'flex',
  gap: '10px',
  marginTop: '25px'
};

const cancelButtonStyle = {
  flex: 1,
  padding: '12px',
  borderRadius: '8px',
  border: '1px solid #444',
  background: 'transparent',
  color: '#ddd',
  cursor: 'pointer'
};

const saveButtonStyle = {
  flex: 2,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '8px',
  padding: '12px',
  borderRadius: '8px',
  border: 0,
  background: '#b51f32',
  color: '#111',
  fontWeight: 700,
  cursor: 'pointer'
};

// المقدمة السينمائية السرية - تعمل مرة عند فتح الموقع
function ClassifiedIntro({ onFinish }) {
  const [stage, setStage] = React.useState(0);

  React.useEffect(() => {
    const timers = [
      window.setTimeout(() => setStage(1), 1100),
      window.setTimeout(() => setStage(2), 2350),
      window.setTimeout(() => setStage(3), 5200),
      window.setTimeout(onFinish, 6250)
    ];
    return () => timers.forEach(window.clearTimeout);
  }, [onFinish]);

  return (
    <div className={`mix-classified-intro stage-${stage}`} aria-label="MIX classified introduction">
      <div className="mix-intro-grain" />
      <div className="mix-intro-scan" />

      <div className="mix-intro-logo-wrap">
        <div className="mix-intro-mark">MI<span>X</span></div>
        <div className="mix-intro-subtitle">GANG MANAGEMENT SYSTEM</div>
        <div className="mix-intro-line" />
      </div>

      <div className="mix-classified-file">
        <div className="mix-file-topline">
          <span>SECURITY LEVEL: BLACK</span>
          <span>FILE NO. MX-001</span>
        </div>
        <div className="mix-file-stamp">CLASSIFIED</div>
        <div className="mix-file-divider" />
        <div className="mix-file-center-logo">MI<span>X</span></div>
        <div className="mix-file-title">MIX // PRIVATE OPERATIONS</div>
        <div className="mix-file-meta">
          <span>AUTHORIZED PERSONNEL ONLY</span>
          <span>ACCESS GRANTED</span>
        </div>
        <div className="mix-file-bottomline">
          <span>CONFIDENTIAL</span>
          <span>DO NOT DISTRIBUTE</span>
        </div>
      </div>

      <div className="mix-intro-bottom">
        <span>INITIALIZING SECURE CONNECTION</span>
        <span className="mix-intro-dots">•••</span>
      </div>

      <style>{`
        .mix-classified-intro {
          position: fixed; inset: 0; z-index: 1000000; overflow: hidden;
          display: flex; align-items: center; justify-content: center;
          background: #020203; color: #e8e8e8; font-family: Arial, sans-serif;
          isolation: isolate;
        }
        .mix-intro-grain {
          position: absolute; inset: -50%; pointer-events: none; opacity: .12;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.32'/%3E%3C/svg%3E");
          animation: mixGrain .22s steps(2) infinite;
        }
        .mix-intro-scan {
          position: absolute; inset: 0; pointer-events: none;
          background: linear-gradient(transparent 49.8%, rgba(255,255,255,.035) 50%, transparent 50.3%);
          background-size: 100% 7px; opacity: .25;
        }
        .mix-intro-logo-wrap {
          position: absolute; text-align: center; opacity: 0; transform: scale(.72);
          filter: blur(12px); animation: mixLogoReveal 1.35s cubic-bezier(.16,.8,.22,1) .12s forwards;
        }
        .mix-intro-mark, .mix-file-center-logo {
          font-weight: 950; letter-spacing: .22em; font-size: clamp(76px, 15vw, 150px);
          line-height: 1; color: #e8e8e8;
          background: linear-gradient(180deg,#fff 0%,#8d9299 34%,#f7f7f7 52%,#555b63 78%,#d9dce0 100%);
          -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent;
          text-shadow: 0 0 35px rgba(255,255,255,.12);
        }
        .mix-intro-mark span, .mix-file-center-logo span { color: #a71925; -webkit-text-fill-color: #a71925; }
        .mix-intro-subtitle { margin-top: 17px; font-size: 10px; letter-spacing: .48em; color: #858585; }
        .mix-intro-line { height: 1px; width: 0; margin: 22px auto 0; background: linear-gradient(90deg,transparent,#a71925,transparent); animation: mixLine 1s ease .8s forwards; }
        .mix-classified-file {
          position: absolute; width: min(440px, calc(100vw - 42px)); min-height: 285px;
          padding: 22px 25px; box-sizing: border-box; border: 1px solid rgba(190,195,202,.45);
          background: linear-gradient(145deg,rgba(25,27,31,.98),rgba(7,8,10,.99));
          box-shadow: 0 30px 100px rgba(0,0,0,.9), inset 0 0 40px rgba(255,255,255,.025);
          opacity: 0; transform: perspective(1000px) rotateX(18deg) translateY(80px) scale(.82);
          transform-origin: center; clip-path: inset(0 0 100% 0);
        }
        .stage-1 .mix-intro-logo-wrap { animation: mixLogoAway .55s ease forwards; }
        .stage-1 .mix-classified-file { animation: mixFileAppear .85s cubic-bezier(.2,.8,.2,1) forwards; }
        .stage-2 .mix-classified-file { animation: mixFileOpen 1.2s cubic-bezier(.2,.75,.2,1) forwards; }
        .mix-file-topline, .mix-file-meta, .mix-file-bottomline {
          display: flex; justify-content: space-between; gap: 12px; color: #9b9da2;
          font-size: 8px; letter-spacing: .16em;
        }
        .mix-file-stamp {
          display: table; margin: 28px auto 15px; padding: 7px 15px;
          border: 2px solid #a71925; color: #c72b37; font-size: 19px;
          font-weight: 900; letter-spacing: .22em; transform: rotate(-5deg);
          text-shadow: 0 0 12px rgba(167,25,37,.3);
        }
        .mix-file-divider { height: 1px; background: linear-gradient(90deg,transparent,#74777d,transparent); }
        .mix-file-center-logo { margin: 12px 0 4px; text-align: center; font-size: 55px; letter-spacing: .18em; }
        .mix-file-title { text-align: center; color: #c5c6c9; font-size: 9px; letter-spacing: .25em; }
        .mix-file-meta { margin-top: 19px; color: #777b82; }
        .mix-file-meta span:last-child { color: #b52a35; }
        .mix-file-bottomline { margin-top: 20px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,.12); }
        .mix-intro-bottom {
          position: absolute; bottom: 34px; display: flex; gap: 12px; align-items: center;
          color: #777; font-size: 8px; letter-spacing: .24em; opacity: .75;
        }
        .mix-intro-dots { color: #b3222e; letter-spacing: .3em; animation: mixBlink .8s steps(2) infinite; }
        .stage-3 { animation: mixScreenExit 1.05s cubic-bezier(.7,0,.2,1) forwards; }
        @keyframes mixLogoReveal { to { opacity: 1; transform: scale(1); filter: blur(0); } }
        @keyframes mixLogoAway { to { opacity: 0; transform: scale(1.12); filter: blur(8px); } }
        @keyframes mixLine { to { width: 100%; } }
        @keyframes mixFileAppear { 0% { opacity: 0; transform: perspective(1000px) rotateX(18deg) translateY(80px) scale(.82); clip-path: inset(0 0 100% 0); } 100% { opacity: 1; transform: perspective(1000px) rotateX(0) translateY(0) scale(1); clip-path: inset(0 0 0 0); } }
        @keyframes mixFileOpen { 0% { transform: perspective(1000px) rotateX(0) scale(1); } 55% { transform: perspective(1000px) rotateX(-9deg) scale(1.035); box-shadow: 0 40px 120px rgba(120,10,20,.2),0 30px 100px #000; } 100% { transform: perspective(1000px) rotateX(0) scale(1.02); } }
        @keyframes mixScreenExit { to { opacity: 0; transform: scale(1.12); filter: blur(12px); visibility: hidden; } }
        @keyframes mixGrain { 0% { transform: translate(0,0); } 25% { transform: translate(2%,-1%); } 50% { transform: translate(-1%,2%); } 75% { transform: translate(1%,1%); } 100% { transform: translate(-2%,-1%); } }
        @keyframes mixBlink { 50% { opacity: .25; } }
        @media (prefers-reduced-motion: reduce) { .mix-classified-intro * { animation-duration: .01ms !important; } }
      `}</style>
    </div>
  );
}

function LoginStyles() {
  return (
    <style>{`
      .mix-audio-hidden { position: fixed; width: 1px; height: 1px; opacity: 0; pointer-events: none; left: -10px; bottom: -10px; }
      .mix-login { min-height: 100vh; width: 100%; position: relative; isolation: isolate; overflow: hidden; display: grid; place-items: center; padding: 24px; background: #050609; color: #f2f0ed; direction: rtl; }
      .mix-login-slideshow { position: absolute; inset: 0; z-index: -2; overflow: hidden; background: #07080b center/cover no-repeat; }
      .mix-login-photo { width: 100%; height: 100%; object-fit: cover; position: absolute; inset: 0; animation: mixPhotoIn 1.1s ease both; filter: saturate(.72) contrast(1.12); }
      .mix-login-shade { position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 45%, rgba(9,10,14,.24), rgba(4,5,8,.86) 76%), linear-gradient(135deg,rgba(91,8,18,.22),transparent 55%); }
      .mix-login:before { content: ''; position: absolute; inset: 0; z-index: -1; pointer-events: none; background: repeating-linear-gradient(0deg,rgba(255,255,255,.018) 0,rgba(255,255,255,.018) 1px,transparent 1px,transparent 4px); }
      .mix-login-card { position: relative; z-index: 2; width: min(440px,100%); padding: 38px 36px 30px; border: 1px solid rgba(190,35,50,.48); border-radius: 15px; background: linear-gradient(145deg,rgba(12,14,19,.34),rgba(5,6,9,.28)); box-shadow: 0 28px 100px rgba(0,0,0,.42), inset 0 0 40px rgba(180,30,45,.035); backdrop-filter: blur(5px); text-align: center; }
      .mix-logo { color: #f2eee6; font: 800 58px/1 'Rajdhani',sans-serif; letter-spacing: 12px; text-shadow: 0 0 30px rgba(190,35,50,.20); }
      .mix-logo span { color: #b51f32; }
      .mix-kicker { display: block; margin-top: 15px; color: #d94753; font: 600 10px 'Rajdhani',sans-serif; letter-spacing: 3px; }
      .mix-login-card h1 { margin: 25px 0 8px; font-size: 25px; }
      .mix-login-card h2 { margin: 22px 0 0; font-size: 18px; }
      .mix-login-card p { margin: 0 0 27px; color: #9297a1; font-size: 13px; }
      .mix-login-card form { display: grid; gap: 11px; text-align: right; }
      .mix-login-card label { margin-top: 5px; color: #f0a0a5; font-size: 12px; }
      .mix-login-card input { width: 100%; min-height: 47px; padding: 10px 13px; border: 1px solid rgba(190,35,50,.30); border-radius: 8px; outline: none; background: rgba(4,6,10,.88); color: #f3f0e8; direction: ltr; text-align: left; }
      .mix-login-card input:focus { border-color: #b51f32; box-shadow: 0 0 0 3px rgba(190,35,50,.14); }
      .mix-login-card form button { min-height: 48px; margin-top: 12px; border: 1px solid rgba(235,55,70,.58); border-radius: 8px; background: linear-gradient(110deg,#74101d,#c52a3c); color: #100f0c; font-weight: 800; transition: .2s ease; }
      .mix-login-card form button:hover { filter: brightness(1.12); transform: translateY(-2px); }
      .mix-login-card form button:disabled { opacity: .65; cursor: wait; }
      .mix-error { margin-top: 16px; padding: 11px; border: 1px solid rgba(190,65,75,.3); border-radius: 8px; background: rgba(130,25,35,.13); color: #ef9ca2; font-size: 12px; overflow-wrap: anywhere; }
      .mix-footer-text { display: block; margin-top: 25px; color: #666b74; font: 600 9px 'Rajdhani',sans-serif; letter-spacing: 3px; }
      .mix-volume-control { position: fixed; z-index: 100; left: 22px; bottom: 20px; display: flex; align-items: center; gap: 9px; padding: 8px 11px; border: 1px solid rgba(190,35,50,.32); border-radius: 30px; background: rgba(5,7,11,.78); color: #ff6b75; backdrop-filter: blur(10px); }
      .mix-volume-control button { border: 0; background: transparent; color: inherit; font-size: 17px; }
      .mix-volume-control input { width: 85px; accent-color: #e02b40; }
      .mix-volume-control span { min-width: 30px; font: 600 10px 'Rajdhani',sans-serif; }
      .mix-access-intro { position: fixed; inset: 0; z-index: 999999; display: grid; place-items: center; overflow: hidden; background: radial-gradient(ellipse at center,rgba(75,10,18,.42),rgba(2,3,6,.97) 72%); color: #eee; animation: mixAccessFade .35s ease both; }
      .mix-access-grid { position:absolute; inset:0; opacity:.18; background-image:linear-gradient(rgba(190,35,50,.22) 1px,transparent 1px),linear-gradient(90deg,rgba(190,35,50,.22) 1px,transparent 1px); background-size:42px 42px; mask-image:radial-gradient(ellipse,black,transparent 75%); }
      .mix-access-card { position:relative; width:min(460px,calc(100% - 36px)); padding:48px 28px; text-align:center; border:1px solid rgba(205,43,58,.58); background:rgba(5,7,11,.72); box-shadow:0 0 80px rgba(175,20,40,.18),inset 0 0 45px rgba(180,25,42,.08); backdrop-filter:blur(12px); animation:mixAccessCard .65s cubic-bezier(.2,.8,.2,1) both; }
      .mix-access-card small { color:#e45b68; font:600 10px Rajdhani,sans-serif; letter-spacing:4px; }
      .mix-access-logo { margin:18px 0 12px; color:#f5f2f0; font:800 76px/1 Rajdhani,sans-serif; letter-spacing:14px; }
      .mix-access-logo span { color:#c32338; }
      .mix-access-card strong { display:block; color:#f5f5f5; font:700 18px Rajdhani,sans-serif; letter-spacing:5px; }
      .mix-access-card p { margin:12px 0 0; color:#a7a7ad; font-size:11px; letter-spacing:2px; }
      .mix-access-line { height:2px; width:0; margin:25px auto 0; background:linear-gradient(90deg,transparent,#d22b40,transparent); animation:mixAccessLine 2.8s ease .2s forwards; }
      @keyframes mixAccessFade { from{opacity:0} to{opacity:1} }
      @keyframes mixAccessCard { from{opacity:0;transform:translateY(18px) scale(.96)} to{opacity:1;transform:translateY(0) scale(1)} }
      @keyframes mixAccessLine { to{width:90%} }
      @keyframes mixPhotoIn { from { opacity: .35; transform: scale(1.035); } to { opacity: 1; transform: scale(1); } }
      @media(max-width:520px) { .mix-login-card { padding: 30px 22px 24px; } .mix-logo { font-size: 49px; } .mix-volume-control { left: 12px; bottom: 12px; } }
    `}</style>
  );
}

export default function App() {
  const [showIntro, setShowIntro] = React.useState(true);
  const finishIntro = React.useCallback(() => setShowIntro(false), []);
  return (
    <>
      <LoginStyles />
      <MixDashboard />
      {showIntro && <ClassifiedIntro onFinish={finishIntro} />}
    </>
  );
}
