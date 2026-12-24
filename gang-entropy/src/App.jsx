import React, { useEffect, useState } from 'react';
import { supabase } from './supabase';
import {
  LayoutDashboard, Users, Wallet, ClipboardList,
  ChartNoAxesCombined, LogOut, Plus, Trash2, Menu, X,
  Pencil, Save, XCircle
} from 'lucide-react';

const pages = [
  ['home', 'الرئيسية', LayoutDashboard],
  ['members', 'الأعضاء', Users],
  ['finance', 'البيانات المالية', Wallet],
  ['tasks', 'المهام', ClipboardList],
  ['reports', 'التقارير والإحصائيات', ChartNoAxesCombined]
];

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

export default function App() {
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

  const [editingMember, setEditingMember] = useState(null);
  const [editBalance, setEditBalance] = useState('');
  const [editIncome, setEditIncome] = useState('');
  const [editExpenses, setEditExpenses] = useState('');
  const [savingFinance, setSavingFinance] = useState(false);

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

      const [membersResult, tasksResult] = await Promise.all([
        supabase
          .from('mix_members')
          .select('*')
          .order('created_at', { ascending: true }),

        supabase
          .from('mix_tasks')
          .select('*')
          .order('created_at', { ascending: false })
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

  function openFinanceEditor(member) {
    if (!admin) return;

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

    const { error: updateError } = await supabase
      .from('mix_members')
      .update({
        balance,
        income,
        expenses
      })
      .eq('id', editingMember.id);

    if (updateError) {
      console.error('MIX FINANCE UPDATE ERROR:', updateError);
      setError(`تعذر حفظ البيانات المالية: ${getErrorMessage(updateError)}`);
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

  if (loading) {
    return (
      <main className="mix-login">
        <div className="mix-login-card">
          <div className="mix-logo">M<span>I</span>X</div>
          <h2>جاري الاتصال بنظام MIX...</h2>
        </div>
      </main>
    );
  }

  if (!session || !role) {
    return (
      <main className="mix-login">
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
    <div className="mix-app" dir="rtl">
      <aside className={`mix-sidebar ${menu ? 'open' : ''}`}>
        <div className="mix-brand">
          <b>M<span>I</span>X</b>
          <small>MANAGEMENT SYSTEM</small>
        </div>

        <div className="mix-nav-title">القائمة الرئيسية</div>

        {pages.map(([id, label, Icon]) => (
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
              />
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
                <small style={{ color: '#b5a06a' }}>MIX FINANCIAL CONTROL</small>
                <h2 style={{ margin: '8px 0 0' }}>تعديل بيانات العضو</h2>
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

function TaskTable({ tasks, admin, changeTask }) {
  return (
    <div className="mix-table-wrap">
      <table>
        <thead>
          <tr>
            <th>المهمة</th>
            <th>الحالة</th>
            {admin && <th>تحديث الحالة</th>}
          </tr>
        </thead>
        <tbody>
          {tasks.map(t => (
            <tr key={t.id}>
              <td>{t.title}</td>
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
            </tr>
          ))}
          {!tasks.length && (
            <tr>
              <td colSpan={admin ? 3 : 2}>لا توجد مهام</td>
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
  border: '1px solid rgba(190, 160, 95, 0.5)',
  borderRadius: '8px',
  background: 'rgba(190, 160, 95, 0.12)',
  color: '#d6bd83',
  cursor: 'pointer',
  fontWeight: 600,
  whiteSpace: 'nowrap'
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
  border: '1px solid rgba(190, 160, 95, 0.35)',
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
  color: '#d6bd83',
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
  background: '#b69a5c',
  color: '#111',
  fontWeight: 700,
  cursor: 'pointer'
};
