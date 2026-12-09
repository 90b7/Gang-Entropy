import React, { useEffect, useRef, useState } from 'react';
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
  ArrowRight,
  Menu,
  X
} from 'lucide-react';

const menuItems = [
  { id: 'home', label: 'الرئيسية', icon: Shield },
  { id: 'ranks', label: 'التصنيفات', icon: Trophy },
  { id: 'top', label: 'التوب', icon: Medal },
  { id: 'members', label: 'الأعضاء', icon: Users },
  { id: 'activity', label: 'الأنشطة', icon: TrendingUp }
];

const pageTitles = {
  home: 'الرئيسية',
  ranks: 'التصنيفات',
  top: 'التوب',
  members: 'الأعضاء',
  activity: 'الأنشطة'
};

const rankTiers = [
  { id: 'bronze', name: 'Bronze', min: 500, colors: ['#e8a56a', '#b8692f', '#7a3f17'], note: 'المستوى الأول' },
  { id: 'silver', name: 'Silver', min: 2000, colors: ['#f4f6fb', '#b7bfd0', '#7d8599'], note: 'تقدم في المنافسة' },
  { id: 'gold', name: 'Gold', min: 4500, colors: ['#ffe69a', '#e0a91f', '#9a6a07'], note: 'مرتبة متقدمة' },
  { id: 'platinum', name: 'Platinum', min: 6500, colors: ['#d9f4ff', '#7fc3e0', '#3f7f9c'], note: 'مرتبة مميزة' },
  { id: 'ruby', name: 'Ruby', min: 8500, colors: ['#ffb0c4', '#d62958', '#780d2c'], note: 'مرتبة النخبة' },
  { id: 'entropy', name: 'Entropy', min: 10000, colors: ['#fff0b0', '#d7ad4e', '#79551b'], note: 'قمة التصنيف' }
];

function getRankTier(points = 0) {
  return [...rankTiers].reverse().find(rank => points >= rank.min) || null;
}

function getGangPoints(transactions = [], gangId) {
  return transactions.filter(item => item.gang_id === gangId).reduce((sum, item) => sum + Number(item.points_delta || 0), 0);
}

function RankEmblem({ colors, index = 0, className = '' }) {
  const [a, b, c] = colors || rankTiers[2].colors;
  return (
    <svg className={className} viewBox="0 0 200 230" role="img" aria-label="شارة الرتبة">
      <defs>
        <linearGradient id={`rank-gradient-${index}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset=".55" stopColor={b} />
          <stop offset="1" stopColor={c} />
        </linearGradient>
      </defs>
      <path d="M100 6 186 54v98l-86 72-86-72V54Z" fill={`url(#rank-gradient-${index})`} />
      <path d="M100 22 170 62v84l-70 60-70-60V62Z" fill="#070d20" stroke={`url(#rank-gradient-${index})`} strokeWidth="3" />
      <g fill="none" stroke={`url(#rank-gradient-${index})`} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M70 82 100 98 130 82M70 108 100 124 130 108M70 134 100 150 130 134" />
      </g>
    </svg>
  );
}

function RankVisual({ rank, index = 0, className = '' }) {
  const [imageFailed, setImageFailed] = useState(false);
  if (!rank) return <RankEmblem colors={rankTiers[0].colors} index={index} className={className} />;
  const imagePath = `/images/ranks/${rank.id}.png`;
  return imageFailed ? (
    <RankEmblem colors={rank.colors} index={index} className={className} />
  ) : (
    <img
      className={`entropy-rank-image ${className}`}
      src={imagePath}
      alt={`رتبة ${rank.name}`}
      onError={() => setImageFailed(true)}
    />
  );
}

function HomeRankPage({ gang, points = 0, rank = null }) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const handleMove = event => {
    const rect = event.currentTarget.getBoundingClientRect();
    setTilt({
      x: ((event.clientY - rect.top) / rect.height - 0.5) * -20,
      y: ((event.clientX - rect.left) / rect.width - 0.5) * 26
    });
  };

  return (
    <div className="entropy-inner-page entropy-home-page">
      <div className="entropy-scene-bg" aria-hidden="true">
        <div className="entropy-grid-floor" />
      </div>

      <header className="entropy-page-heading entropy-identity-heading">
        <div className="entropy-identity-content">
          <p className="entropy-kicker">ENTROPY • SEASON III</p>
          <h1 className="entropy-gang-name" aria-label={gang?.name || 'YOUR GANG'}>
            {Array.from(gang?.name || 'YOUR GANG').map((letter, index) => (
              <span className="entropy-gang-letter" key={`${letter}-${index}`}>{letter === ' ' ? '\u00a0' : letter}</span>
            ))}
          </h1>
          <p className="entropy-identity-tagline">YOUR RANK • YOUR LEGACY</p>
        </div>
      </header>

      <div className="entropy-rank-layout">
        <div className="entropy-stat-column">
          <article className="entropy-glass-card">
            <span>ترتيب العصابة</span>
            <strong className="entropy-stat-number">—</strong>
            <small>يتم احتساب المركز من مجموع نقاط العصابات</small>
          </article>

          <article className="entropy-glass-card">
            <span>النقاط الحالية</span>
            <strong className="entropy-stat-number">{points.toLocaleString('en-US')}</strong>
            <small>مجموع نقاط العصابة</small>
          </article>
        </div>

        <div
          className="entropy-emblem-stage"
          onPointerMove={handleMove}
          onPointerLeave={() => setTilt({ x: 0, y: 0 })}
        >
          <div className="entropy-emblem-halo" />
          <div className="entropy-emblem-ring entropy-ring-one" />
          <div className="entropy-emblem-ring entropy-ring-two" />
          <div
            className="entropy-rank-emblem"
            style={{
              transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`
            }}
          >
            <RankVisual rank={rank || rankTiers[0]} index={rank ? rankTiers.indexOf(rank) : 0} />
          </div>
          <div className="entropy-emblem-ground" />
          <span className="entropy-emblem-caption">ENTROPY</span>
        </div>

        <div className="entropy-stat-column">
          <article className="entropy-glass-card entropy-current-rank">
            <span>الرتبة الحالية</span>
            <strong>{rank?.name || 'Unranked'}</strong>
            <small>{rank ? `الحد الأدنى ${rank.min.toLocaleString('en-US')} نقطة` : 'تحتاج إلى 500 نقطة لفتح Bronze'}</small>
          </article>

          <article className="entropy-glass-card">
            <div className="entropy-card-row">
              <span>التقدم للرتبة التالية</span>
              <b>{rank?.id === 'entropy' ? 'MAX' : `${Math.max(0, points - (rank?.min || 0)).toLocaleString('en-US')} نقطة`}</b>
            </div>
            <div className="entropy-progress-track">
              <i style={{ width: `${Math.min(100, rank ? (rank.id === 'entropy' ? 100 : ((points - rank.min) / ((rankTiers[rankTiers.indexOf(rank) + 1]?.min || rank.min + 1) - rank.min)) * 100) : (points / 500) * 100)}%` }} />
            </div>
            <small>{rank?.id === 'entropy' ? 'وصلت إلى أعلى رتبة' : `الرتبة التالية: ${rankTiers[rank ? rankTiers.indexOf(rank) + 1 : 0]?.name || 'Bronze'}`}</small>
          </article>

        </div>
      </div>

      <p className="entropy-data-note">
        تعرض هذه الصفحة بيانات العصابة المرتبطة بالحساب الحالي فقط.
      </p>
    </div>
  );
}

function RanksPage() {
  const railRef = useRef(null);
  const dragRef = useRef({ active: false, startX: 0, scrollLeft: 0 });
  const move = direction => {
    const rail = railRef.current;
    if (!rail) return;
    rail.scrollBy({ left: direction * 310, behavior: 'smooth' });
  };

  return (
    <div className="entropy-inner-page entropy-ranks-page">
      <div className="entropy-scene-bg" aria-hidden="true"><div className="entropy-grid-floor" /></div>
      <header className="entropy-page-heading">
        <div>
          <p className="entropy-kicker">RANK PROGRESSION</p>
          <h1>التصنيفات</h1>
          <p>اسحب البطاقات يميناً ويساراً لاستعراض مستويات الرانك</p>
        </div>
        <span className="entropy-season-chip">RANK TIERS</span>
      </header>

      <div className="entropy-rank-rail-wrap">
        <button className="entropy-rail-arrow right" onClick={() => move(-1)} aria-label="السابق"><ChevronLeft size={21} /></button>
        <div
          className="entropy-rank-rail"
          ref={railRef}
          onPointerDown={event => {
            if (event.pointerType !== 'mouse') return;
            dragRef.current = { active: true, startX: event.clientX, scrollLeft: railRef.current.scrollLeft };
            railRef.current.classList.add('is-dragging');
            railRef.current.setPointerCapture(event.pointerId);
          }}
          onPointerMove={event => {
            if (!dragRef.current.active) return;
            railRef.current.scrollLeft = dragRef.current.scrollLeft - (event.clientX - dragRef.current.startX);
          }}
          onPointerUp={() => { dragRef.current.active = false; railRef.current?.classList.remove('is-dragging'); }}
          onPointerCancel={() => { dragRef.current.active = false; railRef.current?.classList.remove('is-dragging'); }}
        >
          {rankTiers.map((rank, index) => (
            <article className={`entropy-tier-card ${index === 0 ? 'tier-first' : ''}`} key={rank.id}>
              <div className="entropy-tier-gem"><RankVisual rank={rank} index={index} /></div>
              <h2>{rank.name}</h2>
              <p className="entropy-tier-subtitle">{rank.min.toLocaleString('en-US')} نقطة</p>
              <div className="entropy-tier-divider" />
              <p className="entropy-tier-note">{rank.note}</p>
            </article>
          ))}
        </div>
        <button className="entropy-rail-arrow left" onClick={() => move(1)} aria-label="التالي"><ChevronLeft size={21} /></button>
      </div>
      <p className="entropy-data-note">تُفتح الرتب تلقائيًا حسب مجموع نقاط العصابة المسجل في النظام.</p>
    </div>
  );
}

function TopPage({ gangs = [], gang, pointTransactions = [] }) {
  const [selectedGang, setSelectedGang] = useState(null);
  const list = (Array.isArray(gangs) && gangs.length ? gangs : (gang?.id ? [gang] : []))
    .map(item => {
      const points = item.points != null ? Number(item.points) : getGangPoints(pointTransactions, item.id);
      return { ...item, points, rank: getRankTier(points) };
    })
    .sort((a, b) => b.points - a.points || String(a.name || '').localeCompare(String(b.name || ''), 'ar'));
  const selectedPosition = selectedGang ? list.findIndex(item => item.id === selectedGang.id) + 1 : 0;

  useEffect(() => {
    if (!selectedGang) return undefined;
    const closeOnEscape = event => { if (event.key === 'Escape') setSelectedGang(null); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [selectedGang]);

  return (
    <div className="entropy-inner-page entropy-top-page">
      <div className="entropy-top-aura" aria-hidden="true" />
      <div className="entropy-page-heading entropy-top-heading">
        <div>
          <p className="entropy-kicker">ENTROPY • GANG LEADERBOARD</p>
          <h1>توب العصابات</h1>
          <p>ترتيب العصابات حسب مجموع النقاط المسجلة في النظام</p>
        </div>
        <div className="entropy-top-heading-mark"><Trophy size={27} /></div>
      </div>

      <section className="entropy-top-summary">
        <div className="entropy-top-summary-icon"><Medal size={25} /></div>
        <div>
          <b>لوحة التوب</b>
          <p>يتم ترتيب العصابات تلقائيًا بناءً على مجموع النقاط الفعلي.</p>
        </div>
        <span className="entropy-top-count">{list.length} عصابة</span>
      </section>

      <section className="entropy-top-board">
        <div className="entropy-top-board-head">
          <div>
            <span className="entropy-kicker">THE LEADERBOARD</span>
            <h2>ترتيب العصابات</h2>
          </div>
          <span className="entropy-top-live"><i /> ترتيب مباشر من النقاط</span>
        </div>

        <div className="entropy-top-columns">
          <span>المركز</span><span>العصابة</span><span>الرتبة</span><span>النقاط</span><span />
        </div>

        {list.length ? (
          <div className="entropy-top-list">
            {list.map((item, index) => {
              const isCurrent = gang?.id && item.id === gang.id;
              return (
                <button
                  type="button"
                  className={`entropy-top-row ${isCurrent ? 'is-current' : ''}`}
                  key={item.id || item.name || index}
                  onClick={() => setSelectedGang(item)}
                >
                  <span className="entropy-top-position">{String(index + 1).padStart(2, '0')}</span>
                  <span className="entropy-top-gang">
                    <span className="entropy-top-gang-emblem"><Shield size={19} /></span>
                    <span>
                      <b>{item.name || 'عصابة بدون اسم'}</b>
                      {isCurrent && <small>عصابتك الحالية</small>}
                    </span>
                  </span>
                  <span className="entropy-top-tier">{item.rank?.name || 'بدون رتبة'}</span>
                  <strong className="entropy-top-points">{item.points.toLocaleString('en-US')}</strong>
                  <span className="entropy-top-open"><ChevronLeft size={18} /></span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="entropy-top-empty">
            <div><Trophy size={34} /></div>
            <h3>لا توجد عصابات للعرض</h3>
            <p>ستظهر العصابات هنا بعد تحميلها من قاعدة البيانات.</p>
          </div>
        )}

        <div className="entropy-top-footnote">
          <span><i /> البيانات مأخوذة من العصابات ونقاطها المسجلة</span>
          <span>اضغط على أي عصابة لعرض تفاصيلها</span>
        </div>
      </section>

      {selectedGang && (
        <div className="entropy-top-modal-backdrop" role="presentation" onMouseDown={event => {
          if (event.target === event.currentTarget) setSelectedGang(null);
        }}>
          <section className="entropy-top-modal" role="dialog" aria-modal="true" aria-label="تفاصيل العصابة">
            <button type="button" className="entropy-top-modal-close" onClick={() => setSelectedGang(null)} aria-label="إغلاق"><X size={20} /></button>
            <div className="entropy-top-modal-emblem"><Shield size={34} /></div>
            <span className="entropy-kicker">GANG PROFILE</span>
            <h2>{selectedGang.name || 'عصابة بدون اسم'}</h2>
            <p className="entropy-top-modal-subtitle">تفاصيل العصابة في لوحة التوب</p>
            <div className="entropy-top-modal-stats">
              <div><small>المركز</small><b>#{selectedPosition || '—'}</b></div>
              <div><small>النقاط</small><b>{selectedGang.points.toLocaleString('en-US')}</b></div>
              <div><small>الرتبة</small><b>{selectedGang.rank?.name || 'بدون رتبة'}</b></div>
            </div>
            <p className="entropy-top-modal-note">يُحتسب المركز والرانك من مجموع النقاط المسجلة للعصابة.</p>
            <button type="button" className="entropy-top-modal-action" onClick={() => setSelectedGang(null)}>إغلاق التفاصيل</button>
          </section>
        </div>
      )}
    </div>
  );
}

function GangRankPage({ page, gang, gangs, entries, points, rank, pointTransactions, onNavigate }) {
  if (page === 'home') return <HomeRankPage gang={gang} points={points} rank={rank} />;
  if (page === 'ranks') return <RanksPage />;
  if (page === 'top') return <TopPage gangs={gangs} gang={gang} pointTransactions={pointTransactions} />;
  if (page === 'members') {
    return <div className="entropy-inner-page"><div className="entropy-empty-state"><Users size={38} /><h2>الأعضاء</h2><p>صفحة الأعضاء مستقلة، وسيتم ربطها ببيانات أعضاء العصابة دون تغيير نظام الحسابات الحالي.</p></div></div>;
  }
  if (page === 'activity') {
    return (
      <div className="entropy-inner-page">
        <div className="entropy-page-heading"><div><p className="entropy-kicker">GANG ACTIVITY</p><h1>الأنشطة</h1><p>آخر السجلات المسجلة لعصابتك</p></div><TrendingUp size={28} /></div>
        <div className="entropy-activity-list">
          {entries.map(item => <article className="entropy-glass-card" key={item.id}><b>{item.title}</b><p>{item.details}</p><small>{new Date(item.created_at).toLocaleString('ar-SA')}</small></article>)}
          {!entries.length && <p className="entropy-data-note">لا توجد أنشطة مسجلة حتى الآن.</p>}
        </div>
      </div>
    );
  }
  return null;
}

const innerDashboardStyles = `
.gang-dashboard{position:relative;min-height:100vh;overflow:hidden;background:#04060c;color:#e9ebf2;font-family:'Tajawal',system-ui,sans-serif;}
.gang-dashboard .gang-sidebar{background:linear-gradient(200deg,#0b1736 0%,#060a18 60%,#04060c 100%);border-left:1px solid rgba(255,255,255,.08);}
.gang-dashboard .sidebar-brand{padding:8px 8px 26px;}
.gang-dashboard .gang-nav{gap:7px;}
.gang-dashboard .gang-nav-item{border-radius:12px;padding:13px 14px;color:#8e9ab8;transition:all .22s ease;}
.gang-dashboard .gang-nav-item:hover{background:rgba(255,255,255,.045);color:#e9ebf2;transform:translateX(-3px);}
.gang-dashboard .gang-nav-item.active{color:#ffd467;background:linear-gradient(270deg,rgba(224,169,31,.16),transparent);box-shadow:inset -3px 0 #ffd467;}
.gang-dashboard .gang-content{position:relative;isolation:isolate;background:radial-gradient(70% 60% at 50% 42%,#10285c 0%,#091433 38%,#04060c 78%);}
.gang-dashboard .entropy-corner-brand{position:absolute;top:24px;left:clamp(22px,4vw,58px);right:auto;direction:ltr;z-index:5;display:flex;align-items:center;pointer-events:none;}
.gang-dashboard .entropy-corner-logo{width:48px;height:48px;flex:0 0 48px;filter:drop-shadow(0 0 12px rgba(215,173,78,.22));}
.gang-dashboard .gang-content:before{content:'';position:absolute;inset:0;pointer-events:none;opacity:.22;background-image:linear-gradient(rgba(255,255,255,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.07) 1px,transparent 1px);background-size:56px 56px;mask-image:linear-gradient(to bottom,transparent,#000 30%,transparent 100%);}
.gang-dashboard .gang-content>*{position:relative;z-index:1;}
.gang-dashboard .gang-content-top{border-bottom:1px solid rgba(255,255,255,.07);padding-bottom:22px;margin-bottom:22px;}
.entropy-inner-page{position:relative;min-height:calc(100vh - 180px);padding:10px 0 28px;isolation:isolate;}
.entropy-scene-bg{position:absolute;inset:-25px -30px 0;z-index:-1;overflow:hidden;pointer-events:none;background:radial-gradient(ellipse at 50% 45%,rgba(16,40,92,.5),transparent 62%);}
.entropy-grid-floor{position:absolute;left:-30%;right:-30%;bottom:-36%;height:75%;transform:perspective(500px) rotateX(62deg);background-image:linear-gradient(rgba(255,255,255,.055) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.055) 1px,transparent 1px);background-size:48px 48px;mask-image:radial-gradient(closest-side,#000,transparent 85%);}
.entropy-page-heading{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:20px;}
.entropy-identity-heading{justify-content:center;text-align:center;margin:0 auto 26px;padding:18px 12px 22px;}
.entropy-identity-content{width:100%;display:flex;flex-direction:column;align-items:center;gap:7px;}
.entropy-identity-heading .entropy-kicker{margin:0;color:#d7ad4e;letter-spacing:3px;font-size:11px;}
.entropy-gang-name{display:flex;justify-content:center;align-items:center;flex-wrap:wrap;gap:clamp(2px,.45vw,7px);margin:0;color:#f4e5bf;font:800 clamp(30px,4.2vw,52px) 'Oxanium','Tajawal',sans-serif;letter-spacing:clamp(1px,.25vw,4px);text-shadow:0 0 24px rgba(215,173,78,.2);direction:ltr;}
.entropy-gang-letter{display:inline-block;transform:scale(1);transform-origin:50% 70%;transition:transform .22s cubic-bezier(.2,.8,.2,1);cursor:default;}
.entropy-gang-letter:hover{transform:scale(1.18);}
.entropy-identity-tagline{margin:0;color:#8794ad;font:600 10px 'Oxanium','Tajawal',sans-serif;letter-spacing:2.5px;}
.entropy-page-heading h1{font-size:clamp(25px,3vw,36px);font-weight:800;color:#f4f0e7;margin:2px 0 5px;}
.entropy-page-heading p:not(.entropy-kicker){color:#8e9ab8;font-size:14px;}
.entropy-kicker{color:#d7ad4e;font:700 11px 'Oxanium','Tajawal',sans-serif;letter-spacing:2px;margin-bottom:8px;}
.entropy-season-chip{white-space:nowrap;border:1px solid rgba(224,169,31,.4);border-radius:999px;padding:8px 14px;color:#ffd467;background:rgba(224,169,31,.08);font:700 11px 'Oxanium',sans-serif;letter-spacing:1px;}
.entropy-rank-layout{min-height:490px;display:grid;grid-template-columns:minmax(175px,1fr) minmax(260px,1.25fr) minmax(175px,1fr);align-items:center;gap:clamp(14px,2.4vw,34px);}
.entropy-stat-column{display:flex;flex-direction:column;gap:14px;}
.entropy-glass-card{padding:18px 19px;border:1px solid rgba(255,255,255,.09);border-radius:16px;background:linear-gradient(155deg,rgba(18,36,82,.65),rgba(6,10,24,.78));backdrop-filter:blur(9px);box-shadow:0 15px 35px rgba(0,0,0,.13);}
.entropy-glass-card>span,.entropy-glass-card small{display:block;color:#8e9ab8;font-size:13px;}
.entropy-stat-number{display:block;margin:8px 0 4px;font:800 clamp(34px,4vw,54px) 'Oxanium',sans-serif;color:#f5e8c6;}
.entropy-current-rank strong{display:block;margin:8px 0;color:#ffd467;font:800 clamp(27px,3vw,40px) 'Oxanium',sans-serif;}
.entropy-card-row{display:flex;justify-content:space-between;gap:10px;color:#aeb9d2;font-size:13px;}
.entropy-progress-track{height:7px;margin:15px 0 10px;border-radius:20px;background:rgba(255,255,255,.09);overflow:hidden;}
.entropy-progress-track i{display:block;width:0;height:100%;background:linear-gradient(90deg,#e0a91f,#ffd467);}
.entropy-emblem-stage{position:relative;aspect-ratio:1;max-height:440px;width:100%;display:grid;place-items:center;justify-self:center;perspective:900px;}
.entropy-emblem-halo{position:absolute;inset:8%;border-radius:50%;background:radial-gradient(closest-side,rgba(255,196,70,.28),rgba(224,169,31,.07) 58%,transparent 76%);animation:entropyBreathe 5s ease-in-out infinite;}
.entropy-emblem-ring{position:absolute;inset:5%;border-radius:50%;border:1px solid rgba(255,212,103,.24);background:conic-gradient(from 0deg,transparent 0 70%,rgba(255,212,103,.6) 85%,transparent 100%);mask:radial-gradient(closest-side,transparent calc(100% - 2px),#000 calc(100% - 1px));animation:entropySpin 16s linear infinite;}
.entropy-ring-two{inset:-3%;opacity:.45;animation-duration:27s;animation-direction:reverse;}
.entropy-emblem-logo{position:relative;width:43%;filter:drop-shadow(0 0 28px rgba(255,190,50,.4));animation:entropyFloat 6s ease-in-out infinite;}
.entropy-emblem-logo img,.entropy-emblem-logo svg{display:block;width:100%;height:auto;}
.entropy-emblem-ground{position:absolute;bottom:12%;width:48%;height:7%;border-radius:50%;background:radial-gradient(closest-side,rgba(255,190,50,.4),transparent);filter:blur(4px);}
.entropy-emblem-caption{position:absolute;bottom:2%;font:800 13px 'Oxanium',sans-serif;letter-spacing:5px;color:#d5b15f;text-shadow:0 0 18px rgba(224,169,31,.45);}
.entropy-text-link{align-self:flex-start;display:flex;align-items:center;gap:5px;color:#ffd467;font-size:13px;padding:5px 0;}
.entropy-text-link:hover{color:#fff0bd;}
.entropy-data-note{margin-top:22px;text-align:center;color:#71809f;font-size:12px;line-height:1.8;}
.entropy-rank-rail-wrap{position:relative;display:flex;align-items:center;min-height:430px;margin:4px -10px 0;}
.entropy-rank-rail{display:flex;align-items:center;gap:22px;width:100%;overflow-x:auto;padding:42px 44px 48px;scroll-snap-type:x mandatory;scrollbar-width:none;cursor:grab;user-select:none;touch-action:pan-x pan-y;}
.entropy-rank-rail::-webkit-scrollbar{display:none;}
.entropy-rank-rail.is-dragging{cursor:grabbing;scroll-snap-type:none;}
.entropy-tier-card{position:relative;flex:0 0 clamp(220px,24vw,280px);min-height:315px;padding:25px 20px 22px;text-align:center;border:1px solid rgba(255,255,255,.1);border-radius:21px;background:linear-gradient(165deg,rgba(18,36,82,.72),rgba(5,8,18,.94));opacity:.78;scroll-snap-align:center;transition:transform .3s,opacity .3s,border-color .3s,box-shadow .3s;}
.entropy-tier-card:hover{transform:translateY(-8px) scale(1.025);opacity:1;border-color:rgba(255,212,103,.55);box-shadow:0 18px 45px rgba(0,0,0,.25);}
.entropy-tier-gem{width:112px;height:130px;margin:0 auto 13px;filter:drop-shadow(0 0 15px rgba(224,169,31,.18));}
.entropy-tier-gem svg{width:100%;height:100%;}
.entropy-tier-card h2{font:800 25px 'Oxanium','Tajawal',sans-serif;color:#f2dca8;}
.entropy-tier-subtitle{margin-top:8px;color:#aab5ce;font-size:13px;}
.entropy-tier-divider{height:1px;margin:20px 0;background:linear-gradient(90deg,transparent,rgba(255,212,103,.35),transparent);}
.entropy-tier-note{color:#8e9ab8;font-size:13px;}
.entropy-rail-arrow{position:absolute;z-index:2;top:50%;display:grid;place-items:center;width:42px;height:42px;border:1px solid rgba(255,212,103,.4);border-radius:50%;background:rgba(6,10,24,.9);color:#ffd467;transform:translateY(-50%);}
.entropy-rail-arrow:hover{background:rgba(224,169,31,.2);}
.entropy-rail-arrow.right{right:2px;}
.entropy-rail-arrow.left{left:2px;}
.entropy-empty-state{min-height:55vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#8e9ab8;gap:12px;}
.entropy-empty-state svg{color:#d7ad4e;}
.entropy-empty-state h2{color:#f4f0e7;font-size:25px;}
.entropy-empty-state p{max-width:480px;line-height:1.9;}
.entropy-activity-list{display:grid;gap:12px;max-width:850px;}
.entropy-activity-list .entropy-glass-card b{color:#f4e7c8;}
.entropy-activity-list .entropy-glass-card p{margin:8px 0;color:#b2bdd4;}
.entropy-activity-list .entropy-glass-card small{color:#7f8ba7;}
@keyframes entropySpin{to{transform:rotate(360deg);}}
@keyframes entropyFloat{50%{transform:translateY(-11px) rotateY(5deg);}}
@keyframes entropyBreathe{50%{transform:scale(1.07);opacity:.75;}}
@media(max-width:1000px){.entropy-rank-layout{grid-template-columns:1fr;gap:15px}.entropy-emblem-stage{order:-1;max-width:360px;max-height:340px}.entropy-stat-column{display:grid;grid-template-columns:1fr 1fr}.entropy-text-link{grid-column:1/-1}.entropy-rank-rail-wrap{min-height:390px}}
@media(max-width:700px){.gang-dashboard .entropy-corner-brand{top:16px;left:16px;right:auto;direction:ltr;gap:8px;}.gang-dashboard .entropy-corner-logo{width:34px;height:34px;flex-basis:34px;}.gang-dashboard .gang-sidebar{inset:auto 0 0 0;width:100%;height:auto;min-height:66px;z-index:30;padding:6px 5px calc(6px + env(safe-area-inset-bottom,0px));border-left:0;border-top:1px solid rgba(255,255,255,.09);}.gang-dashboard .sidebar-brand,.gang-dashboard .sidebar-label,.gang-dashboard .sidebar-bottom{display:none;}.gang-dashboard .gang-nav{display:flex;flex-direction:row;justify-content:space-around;gap:2px;}.gang-dashboard .gang-nav-item{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:4px;padding:7px 3px;font-size:10px;white-space:nowrap;}.gang-dashboard .gang-nav-item .nav-arrow{display:none;}.gang-dashboard .gang-content{margin-right:0!important;padding:20px 15px 90px!important;}.gang-dashboard .gang-content-top{align-items:flex-start;gap:10px;}.gang-dashboard .preview-actions{flex-wrap:wrap;justify-content:flex-end;}.entropy-page-heading{align-items:flex-start;}.entropy-season-chip{font-size:9px;padding:7px 9px;}.entropy-stat-column{grid-template-columns:1fr 1fr;}.entropy-glass-card{padding:14px;}.entropy-stat-number{font-size:34px;}.entropy-rank-rail{padding:38px 28px;}.entropy-tier-card{flex-basis:76vw;}.entropy-rail-arrow{display:none;}}
.entropy-rank-emblem{position:relative;z-index:2;width:43%;transform-style:preserve-3d;transition:transform .2s ease-out;filter:drop-shadow(0 0 28px rgba(255,190,50,.5));animation:entropyFloat 6s ease-in-out infinite;}
.entropy-rank-emblem svg,.entropy-rank-emblem .entropy-rank-image{display:block;width:100%;height:auto;}
@media(prefers-reduced-motion:reduce){.entropy-emblem-halo,.entropy-emblem-ring,.entropy-emblem-logo,.entropy-rank-emblem{animation:none!important;transition:none!important;}}

/* القائمة الجانبية المنبثقة من أعلى اليمين */
.gang-dashboard .gang-menu-dock{position:fixed;top:22px;right:22px;z-index:60;width:54px;height:54px;}
.gang-dashboard .gang-menu-trigger{position:relative;z-index:2;width:54px;height:54px;display:grid;place-items:center;border:1px solid rgba(255,212,103,.38);border-radius:14px;background:rgba(7,13,30,.88);color:#ffd467;backdrop-filter:blur(12px);box-shadow:0 8px 28px rgba(0,0,0,.3);cursor:pointer;transition:background .2s,border-color .2s,transform .2s;}
.gang-dashboard .gang-menu-trigger:hover{background:rgba(224,169,31,.16);border-color:#ffd467;transform:translateY(-2px);}
.gang-dashboard .gang-sidebar{position:absolute;top:0;right:0;width:292px;min-height:min(700px,calc(100vh - 44px));display:flex;flex-direction:column;padding:24px 18px 18px;border:1px solid rgba(255,212,103,.2);border-radius:18px;background:linear-gradient(200deg,rgba(11,23,54,.98),rgba(6,10,24,.98) 65%,rgba(4,6,12,.99));box-shadow:0 24px 75px rgba(0,0,0,.55);backdrop-filter:blur(18px);opacity:0;visibility:hidden;pointer-events:none;transform:translateX(calc(100% + 30px));transition:transform .28s ease,opacity .22s ease,visibility .22s;}
.gang-dashboard .gang-menu-dock:hover .gang-sidebar,.gang-dashboard .gang-menu-dock:focus-within .gang-sidebar,.gang-dashboard .gang-menu-dock.menu-open .gang-sidebar{opacity:1;visibility:visible;pointer-events:auto;transform:translateX(0);}
.gang-dashboard .gang-sidebar .sidebar-brand{padding:4px 8px 25px;}
.gang-dashboard .gang-sidebar .gang-nav{display:flex;flex-direction:column;gap:7px;flex:1;}
.gang-dashboard .gang-sidebar .gang-nav-item{width:100%;display:flex;align-items:center;gap:13px;text-align:right;}
.gang-dashboard .gang-sidebar .sidebar-bottom{margin-top:20px;}
.gang-dashboard .gang-content{margin-right:0!important;width:100%;padding:34px clamp(22px,5vw,76px) 30px!important;}
.gang-dashboard .gang-content-top{padding-right:66px;}
.points-management .entry-form select{width:100%;padding:13px 14px;border:1px solid rgba(255,212,103,.2);border-radius:8px;background:#0b1225;color:#f4f0e7;font:inherit;}
.points-management .entry-form input,.points-management .entry-form textarea{width:100%;}
.gang-grid .gang-card span,.gang-grid .gang-card small{display:block;color:#b7c2d8;font-size:12px;margin-top:4px;}
@media(max-width:700px){
 .gang-dashboard .gang-menu-dock{top:12px;right:12px;width:48px;height:48px;}
 .gang-dashboard .gang-menu-trigger{width:48px;height:48px;border-radius:12px;}
 .gang-dashboard .gang-sidebar{position:absolute;top:0;right:0;width:min(292px,calc(100vw - 24px));min-height:min(660px,calc(100vh - 24px));padding:20px 14px 14px;}
 .gang-dashboard .gang-sidebar .sidebar-brand,.gang-dashboard .gang-sidebar .sidebar-label,.gang-dashboard .gang-sidebar .sidebar-bottom{display:flex;}
 .gang-dashboard .gang-sidebar .gang-nav{display:flex;flex-direction:column;gap:6px;}
 .gang-dashboard .gang-sidebar .gang-nav-item{flex:none;display:flex;flex-direction:row;justify-content:flex-start;gap:12px;padding:12px;font-size:14px;}
 .gang-dashboard .gang-sidebar .gang-nav-item .nav-arrow{display:block;}
 .gang-dashboard .gang-content{margin:0!important;padding:78px 16px 28px!important;}
 .gang-dashboard .gang-content-top{padding-right:0;align-items:flex-start;}
}

/* قسم التوب المستقل */
.gang-dashboard .entropy-top-page{position:relative;isolation:isolate;min-height:calc(100vh - 180px);}
.gang-dashboard .entropy-top-aura{position:absolute;z-index:-1;inset:-80px -4vw auto;height:520px;pointer-events:none;background:radial-gradient(ellipse at 50% 0%,rgba(224,169,31,.12),transparent 66%);}
.gang-dashboard .entropy-top-heading{align-items:center;margin-bottom:26px;}
.gang-dashboard .entropy-top-heading h1{margin:5px 0 8px;color:#f4f0e7;font-size:clamp(30px,4vw,46px);font-weight:900;}
.gang-dashboard .entropy-top-heading>div>p:last-child{margin:0;color:#8e9ab8;}
.gang-dashboard .entropy-top-heading-mark{width:58px;height:58px;display:grid;place-items:center;border:1px solid rgba(255,212,103,.32);border-radius:16px;background:rgba(224,169,31,.08);color:#ffd467;}
`;

export default function App() {
  const [page, setPage] = useState('home');
  const [menuOpen, setMenuOpen] = useState(false);
  const [gang, setGang] = useState({ id: 'entropy-gang', name: 'GANG ENTROPY' });
  const [gangs, setGangs] = useState([]);
  const [entries, setEntries] = useState([]);
  const [pointTransactions, setPointTransactions] = useState([]);
  const [points, setPoints] = useState(0);

  useEffect(() => {
    if (!isConfigured || !supabase) return;
    let active = true;

    async function loadData() {
      try {
        const [{ data: gangsData }, { data: txData }, { data: entriesData }] = await Promise.all([
          supabase.from('gangs').select('*'),
          supabase.from('point_transactions').select('*'),
          supabase.from('activities').select('*').order('created_at', { ascending: false }).limit(25)
        ]);
        if (!active) return;
        if (Array.isArray(gangsData) && gangsData.length) {
          setGangs(gangsData);
          const primaryGang = gangsData.find(item => item.id === gang.id) || gangsData[0];
          setGang(primaryGang);
        }
        if (Array.isArray(txData)) {
          setPointTransactions(txData);
          const targetId = (gangsData && gangsData[0]?.id) || gang.id;
          setPoints(getGangPoints(txData, targetId));
        }
        if (Array.isArray(entriesData)) {
          setEntries(entriesData);
        }
      } catch (err) {
        console.error(err);
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, []);

  const currentRank = getRankTier(points);

  return (
    <div className="gang-dashboard" dir="rtl">
      <style>{innerDashboardStyles}</style>
      <EntropyEffects />

      <div className={`gang-menu-dock ${menuOpen ? 'menu-open' : ''}`}>
        <button
          type="button"
          className="gang-menu-trigger"
          aria-label="القائمة"
          onClick={() => setMenuOpen(prev => !prev)}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>

        <aside className="gang-sidebar">
          <div className="sidebar-brand">
            <EntropyLogo />
            <span className="sidebar-label">ENTROPY</span>
          </div>

          <nav className="gang-nav">
            {menuItems.map(item => {
              const Icon = item.icon;
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`gang-nav-item ${active ? 'active' : ''}`}
                  onClick={() => {
                    setPage(item.id);
                    setMenuOpen(false);
                  }}
                >
                  <Icon size={18} />
                  <span className="sidebar-label">{item.label}</span>
                  <ChevronLeft size={16} className="nav-arrow" />
                </button>
              );
            })}
          </nav>

          <div className="sidebar-bottom">
            <button
              type="button"
              className="gang-nav-item"
              onClick={async () => {
                if (isConfigured && supabase?.auth?.signOut) {
                  await supabase.auth.signOut();
                }
              }}
            >
              <LogOut size={18} />
              <span className="sidebar-label">تسجيل الخروج</span>
            </button>
          </div>
        </aside>
      </div>

      <main className="gang-content">
        <div className="gang-content-top">
          <div className="entropy-corner-brand">
            <EntropyLogo className="entropy-corner-logo" />
          </div>
          <h2>{pageTitles[page] || 'الرئيسية'}</h2>
        </div>

        <GangRankPage
          page={page}
          gang={gang}
          gangs={gangs}
          entries={entries}
          points={points}
          rank={currentRank}
          pointTransactions={pointTransactions}
          onNavigate={setPage}
        />
      </main>
    </div>
  );
}
