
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
  { id: 'diamond', name: 'Diamond', min: 8500, colors: ['#e6ddff', '#9a86ff', '#5a43c9'], note: 'مرتبة نخبة' },
  { id: 'master', name: 'Master', min: 10000, colors: ['#ffd0d0', '#ff5a6a', '#a3182b'], note: 'قمة التصنيف' }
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
              <b>{rank?.id === 'master' ? 'MAX' : `${Math.max(0, points - (rank?.min || 0)).toLocaleString('en-US')} نقطة`}</b>
            </div>
            <div className="entropy-progress-track">
              <i style={{ width: `${Math.min(100, rank ? (rank.id === 'master' ? 100 : ((points - rank.min) / ((rankTiers[rankTiers.indexOf(rank) + 1]?.min || rank.min + 1) - rank.min)) * 100) : (points / 500) * 100)}%` }} />
            </div>
            <small>{rank?.id === 'master' ? 'وصلت إلى أعلى رتبة' : `الرتبة التالية: ${rankTiers[rank ? rankTiers.indexOf(rank) + 1 : 0]?.name || 'Bronze'}`}</small>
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
.gang-dashboard .entropy-top-heading-mark{width:58px;height:58px;display:grid;place-items:center;border:1px solid rgba(255,212,103,.3);border-radius:17px;background:linear-gradient(145deg,rgba(255,212,103,.15),rgba(224,169,31,.035));color:#ffd467;box-shadow:0 0 35px rgba(224,169,31,.08);}
.gang-dashboard .entropy-top-summary{display:flex;align-items:center;gap:15px;margin:0 0 20px;padding:17px 20px;border:1px solid rgba(255,212,103,.16);border-radius:16px;background:linear-gradient(110deg,rgba(224,169,31,.09),rgba(9,20,48,.68) 50%,rgba(8,13,29,.85));}
.gang-dashboard .entropy-top-summary-icon{width:44px;height:44px;flex:none;display:grid;place-items:center;border-radius:13px;background:rgba(255,212,103,.1);color:#ffd467;}
.gang-dashboard .entropy-top-summary b{color:#f4e7c8;font-size:15px;}
.gang-dashboard .entropy-top-summary p{margin:5px 0 0;color:#8e9ab8;font-size:12px;line-height:1.8;}
.gang-dashboard .entropy-top-count{margin-right:auto;white-space:nowrap;color:#d8bd7b;font-size:12px;}
.gang-dashboard .entropy-top-board{position:relative;overflow:hidden;padding:24px;border:1px solid rgba(255,255,255,.09);border-radius:20px;background:linear-gradient(155deg,rgba(15,29,65,.84),rgba(5,9,21,.96) 72%);box-shadow:0 22px 70px rgba(0,0,0,.22);}
.gang-dashboard .entropy-top-board:before{content:'';position:absolute;top:0;right:8%;left:8%;height:1px;background:linear-gradient(90deg,transparent,rgba(255,212,103,.55),transparent);}
.gang-dashboard .entropy-top-board-head{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:24px;}
.gang-dashboard .entropy-top-board-head h2{margin:5px 0 0;color:#f4f0e7;font-size:23px;}
.gang-dashboard .entropy-top-live{display:flex;align-items:center;gap:8px;padding:8px 11px;border:1px solid rgba(255,212,103,.16);border-radius:30px;color:#b6a477;font-size:11px;white-space:nowrap;}
.gang-dashboard .entropy-top-live i,.gang-dashboard .entropy-top-footnote i{width:7px;height:7px;border-radius:50%;background:#d4a83e;box-shadow:0 0 10px rgba(212,168,62,.55);}
.gang-dashboard .entropy-top-columns,.gang-dashboard .entropy-top-row{display:grid;grid-template-columns:90px minmax(180px,1.8fr) minmax(100px,.8fr) minmax(90px,.65fr) 28px;align-items:center;gap:14px;}
.gang-dashboard .entropy-top-columns{padding:0 17px 12px;color:#657392;font-size:11px;}
.gang-dashboard .entropy-top-list{display:grid;gap:9px;}
.gang-dashboard .entropy-top-row{width:100%;min-height:76px;padding:12px 17px;border:1px solid rgba(255,255,255,.065);border-radius:14px;background:linear-gradient(100deg,rgba(255,255,255,.035),rgba(7,13,29,.55));color:inherit;text-align:right;cursor:pointer;transition:transform .22s,border-color .22s,background .22s,box-shadow .22s;}
.gang-dashboard .entropy-top-row:hover{transform:translateY(-2px);border-color:rgba(255,212,103,.35);background:linear-gradient(100deg,rgba(224,169,31,.09),rgba(7,13,29,.75));box-shadow:0 12px 30px rgba(0,0,0,.18);}
.gang-dashboard .entropy-top-row.is-current{border-color:rgba(255,212,103,.27);background:linear-gradient(100deg,rgba(224,169,31,.1),rgba(7,13,29,.68));}
.gang-dashboard .entropy-top-position{color:#a9b4cc;font-family:'Oxanium',sans-serif;font-size:20px;font-weight:800;text-align:center;}
.gang-dashboard .entropy-top-gang{display:flex;align-items:center;gap:12px;min-width:0;}
.gang-dashboard .entropy-top-gang-emblem{width:40px;height:40px;flex:none;display:grid;place-items:center;border:1px solid rgba(255,212,103,.22);border-radius:12px;background:rgba(255,212,103,.07);color:#d9b75f;}
.gang-dashboard .entropy-top-gang b{display:block;overflow:hidden;color:#f0eadb;font-size:14px;text-overflow:ellipsis;white-space:nowrap;}
.gang-dashboard .entropy-top-gang small{display:block;margin-top:4px;color:#d5b15f;font-size:10px;}
.gang-dashboard .entropy-top-tier{color:#8794b1;font-size:12px;}
.gang-dashboard .entropy-top-points{color:#d7bd7c;font-family:'Oxanium',sans-serif;font-size:17px;text-align:center;}
.gang-dashboard .entropy-top-open{color:#7483a2;}
.gang-dashboard .entropy-top-empty{display:flex;min-height:250px;flex-direction:column;align-items:center;justify-content:center;text-align:center;}
.gang-dashboard .entropy-top-empty>div{width:66px;height:66px;display:grid;place-items:center;border:1px solid rgba(255,212,103,.2);border-radius:20px;background:rgba(255,212,103,.06);color:#d9b75f;}
.gang-dashboard .entropy-top-empty h3{margin:18px 0 7px;color:#eee6d5;font-size:18px;}
.gang-dashboard .entropy-top-empty p{margin:0;color:#8290ad;font-size:13px;}
.gang-dashboard .entropy-top-footnote{display:flex;justify-content:space-between;gap:12px;margin-top:18px;padding-top:15px;border-top:1px solid rgba(255,255,255,.06);color:#71809e;font-size:10px;}
.gang-dashboard .entropy-top-footnote span:first-child{display:flex;align-items:center;gap:8px;}
.gang-dashboard .entropy-top-modal-backdrop{position:fixed;z-index:100;inset:0;display:grid;place-items:center;padding:20px;background:rgba(0,3,12,.78);backdrop-filter:blur(9px);animation:entropyTopFade .2s ease;}
.gang-dashboard .entropy-top-modal{position:relative;width:min(470px,100%);padding:34px 28px 26px;border:1px solid rgba(255,212,103,.27);border-radius:22px;background:radial-gradient(90% 55% at 50% 0%,rgba(224,169,31,.13),transparent 75%),linear-gradient(155deg,#101d3c,#060a16 78%);box-shadow:0 30px 100px rgba(0,0,0,.65);text-align:center;animation:entropyTopPop .25s ease;}
.gang-dashboard .entropy-top-modal-close{position:absolute;top:14px;left:14px;width:36px;height:36px;display:grid;place-items:center;border:1px solid rgba(255,255,255,.1);border-radius:10px;background:rgba(255,255,255,.04);color:#b9c4dc;cursor:pointer;}
.gang-dashboard .entropy-top-modal-emblem{width:76px;height:76px;display:grid;place-items:center;margin:0 auto 18px;border:1px solid rgba(255,212,103,.3);border-radius:22px;background:linear-gradient(145deg,rgba(255,212,103,.16),rgba(224,169,31,.04));color:#f0cc72;box-shadow:0 0 35px rgba(224,169,31,.1);}
.gang-dashboard .entropy-top-modal h2{margin:8px 0;color:#f5eddb;font-size:27px;}
.gang-dashboard .entropy-top-modal-subtitle{margin:0;color:#8794b1;font-size:12px;}
.gang-dashboard .entropy-top-modal-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;margin:25px 0 17px;}
.gang-dashboard .entropy-top-modal-stats div{padding:14px 8px;border:1px solid rgba(255,255,255,.08);border-radius:13px;background:rgba(255,255,255,.035);}
.gang-dashboard .entropy-top-modal-stats small{display:block;color:#8190ad;font-size:10px;}
.gang-dashboard .entropy-top-modal-stats b{display:block;margin-top:8px;color:#e8d19a;font-size:16px;}
.gang-dashboard .entropy-top-modal-note{margin:0 0 20px;color:#8190ad;font-size:11px;line-height:1.9;}
.gang-dashboard .entropy-top-modal-action{width:100%;padding:12px;border:1px solid rgba(255,212,103,.4);border-radius:11px;background:linear-gradient(110deg,rgba(224,169,31,.2),rgba(224,169,31,.07));color:#f2d68f;font-weight:800;cursor:pointer;}
@keyframes entropyTopFade{from{opacity:0}to{opacity:1}}
@keyframes entropyTopPop{from{opacity:0;transform:translateY(12px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}
@media(max-width:850px){.gang-dashboard .entropy-top-columns,.gang-dashboard .entropy-top-row{grid-template-columns:54px minmax(0,1fr) 78px 24px;gap:9px;}.gang-dashboard .entropy-top-columns span:nth-child(3){display:none;}.gang-dashboard .entropy-top-tier{display:none;}}
@media(max-width:700px){.gang-dashboard .entropy-top-page{min-height:auto;}.gang-dashboard .entropy-top-summary{align-items:flex-start;padding:14px;}.gang-dashboard .entropy-top-count{font-size:10px;}.gang-dashboard .entropy-top-board{padding:16px 12px;}.gang-dashboard .entropy-top-columns{display:none;}.gang-dashboard .entropy-top-row{grid-template-columns:42px minmax(0,1fr) 62px 22px;gap:9px;padding:11px 9px;}.gang-dashboard .entropy-top-points{font-size:14px;}.gang-dashboard .entropy-top-footnote{flex-direction:column;}.gang-dashboard .entropy-top-heading-mark{width:46px;height:46px;}.gang-dashboard .entropy-top-board-head h2{font-size:19px;}}
@media(prefers-reduced-motion:reduce){.gang-dashboard .entropy-top-modal-backdrop,.gang-dashboard .entropy-top-modal{animation:none!important;}}
/* إضاءة مؤشر هادئة على مساحة المحتوى فقط، دون تلوين النصوص. */
.gang-dashboard .gang-content:after{content:'';position:absolute;inset:0;z-index:0;pointer-events:none;background:radial-gradient(260px circle at var(--pointer-x,50%) var(--pointer-y,35%),rgba(105,151,255,.075),transparent 72%);transition:background .12s ease;}
.entropy-rank-image{display:block;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 8px 18px rgba(0,0,0,.28));}
.entropy-tier-gem .entropy-rank-image{width:100%;height:100%;}

`;

export default function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [gang, setGang] = useState(null);
  const [entries, setEntries] = useState([]);
  const [gangs, setGangs] = useState([]);
  const [pointTransactions, setPointTransactions] = useState([]);
  const [pointGangId, setPointGangId] = useState('');
  const [pointAmount, setPointAmount] = useState('');
  const [pointReason, setPointReason] = useState('');
  const [pointAction, setPointAction] = useState('add');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [gangName, setGangName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [activePage, setActivePage] = useState('home');
  const [menuOpen, setMenuOpen] = useState(false);
  const [previewRank, setPreviewRank] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [landingNotice, setLandingNotice] = useState('');

  useEffect(() => {
    const content = document.querySelector('.gang-dashboard .gang-content');
    if (!content) return undefined;

    const moveLight = event => {
      const rect = content.getBoundingClientRect();
      content.style.setProperty('--pointer-x', `${event.clientX - rect.left}px`);
      content.style.setProperty('--pointer-y', `${event.clientY - rect.top}px`);
    };
    const clearLight = () => {
      content.style.setProperty('--pointer-x', '50%');
      content.style.setProperty('--pointer-y', '35%');
    };

    content.addEventListener('pointermove', moveLight);
    content.addEventListener('pointerleave', clearLight);
    return () => {
      content.removeEventListener('pointermove', moveLight);
      content.removeEventListener('pointerleave', clearLight);
    };
  }, []);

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
      setPointTransactions([]);
      setActivePage('home');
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
        { data: es, error: ee },
        { data: ps, error: pte }
      ] = await Promise.all([
        supabase
          .from('gangs')
          .select('id,name,created_at')
          .order('created_at', { ascending: false }),

        supabase
          .from('gang_entries')
          .select('id,title,details,status,created_at,gangs(name)')
          .order('created_at', { ascending: false }),

        supabase
          .from('gang_point_transactions')
          .select('id,gang_id,points_delta,action_type,reason,created_at,created_by,gangs(name)')
          .order('created_at', { ascending: false })
      ]);

      if (ge || ee || pte) {
        setError(`تعذر تحميل بيانات الإدارة: ${(ge || ee || pte).message}`);
      }

      setGangs(gs || []);
      setEntries(es || []);
      setPointTransactions(ps || []);
      if (!pointGangId && gs?.length) setPointGangId(gs[0].id);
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
      const { data: ps, error: pte } = await supabase
        .from('gang_point_transactions')
        .select('id,gang_id,points_delta,action_type,reason,created_at')
        .eq('gang_id', p.gang_id)
        .order('created_at', { ascending: false });
      if (pte) setError(`تعذر تحميل نقاط العصابة: ${pte.message}`);
      setPointTransactions(ps || []);

      // Shared leaderboard: returns only gang names and total points for signed-in users.
      const { data: leaderboard, error: leaderboardError } = await supabase.rpc('get_gang_leaderboard');
      if (leaderboardError) {
        setError(`تعذر تحميل التوب العام: ${leaderboardError.message}`);
        setGangs([]);
      } else {
        setGangs(Array.isArray(leaderboard) ? leaderboard : []);
      }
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
        // Successful login is confirmed by the authenticated dashboard; no persistent banner.
        setNotice('');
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

  async function addPointTransaction(e) {
    e.preventDefault();
    const amount = Math.floor(Number(pointAmount));
    if (!pointGangId || !Number.isFinite(amount) || amount <= 0 || !pointReason.trim()) {
      setError('اختر العصابة وأدخل عدد نقاط صحيحًا وسبب العملية.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    const delta = pointAction === 'add' ? amount : -amount;
    const currentPoints = getGangPoints(pointTransactions, pointGangId);
    if (delta < 0 && Math.abs(delta) > currentPoints) {
      setError(`رصيد العصابة الحالي ${currentPoints.toLocaleString('en-US')} نقطة، لا يمكن خصم مبلغ أكبر منه.`);
      setBusy(false);
      return;
    }
    const { error: pointError } = await supabase
      .from('gang_point_transactions')
      .insert({
        gang_id: pointGangId,
        points_delta: delta,
        action_type: pointAction,
        reason: pointReason.trim(),
        created_by: session.user.id
      });
    if (pointError) {
      setError(`تعذرت عملية النقاط: ${pointError.message}`);
    } else {
      setPointAmount('');
      setPointReason('');
      setNotice(pointAction === 'add' ? 'تمت إضافة النقاط بنجاح.' : pointAction === 'penalty' ? 'تم تسجيل العقوبة وخصم النقاط.' : 'تم خصم النقاط بنجاح.');
      await loadDashboard();
    }
    setBusy(false);
  }

  const currentGangPoints = getGangPoints(pointTransactions, gang?.id);
  const currentGangRank = getRankTier(currentGangPoints);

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
        <style>{innerDashboardStyles}</style>
        <EntropyEffects />

        <div
          className={`gang-menu-dock ${menuOpen ? 'menu-open' : ''}`}
          onMouseEnter={() => setMenuOpen(true)}
          onMouseLeave={() => setMenuOpen(false)}
        >
          <button
            type="button"
            className="gang-menu-trigger"
            aria-label={menuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(value => !value)}
          >
            {menuOpen ? <X size={25} /> : <Menu size={25} />}
          </button>

          <aside className="gang-sidebar" aria-label="قائمة التنقل">
            <div className="sidebar-brand">
              <EntropyLogo />
              <div>
                <b>GANG ENTROPY</b>
                <small>RANKED SYSTEM</small>
              </div>
            </div>

            <div className="sidebar-label">القوائم</div>

            <nav className="gang-nav">
              {menuItems.map(item => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`gang-nav-item ${activePage === item.id ? 'active' : ''}`}
                    onClick={() => { setActivePage(item.id); setMenuOpen(false); }}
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
                <div className="sidebar-gang-mark"><Shield size={20} /></div>
                <div>
                  <small>{profile?.role === 'admin' ? 'وضع المعاينة' : 'العصابة الحالية'}</small>
                  <b>{gang?.name || (profile?.role === 'admin' ? 'معاينة الإدارة' : 'حساب عصابة')}</b>
                </div>
              </div>

              {profile?.role === 'admin' ? (
                <button
                  className="sidebar-logout"
                  onClick={() => { setPreviewRank(false); setActivePage('home'); setMenuOpen(false); }}
                >
                  <ArrowRight size={17} /> العودة للإدارة
                </button>
              ) : (
                <button className="sidebar-logout" onClick={signOut}>
                  <LogOut size={17} /> تسجيل الخروج
                </button>
              )}
            </div>
          </aside>
        </div>

        <section className="gang-content">
          <div className="entropy-corner-brand" aria-label="Entropy">
            <EntropyLogo className="entropy-corner-logo" />
          </div>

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
                    setActivePage('home');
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
            gangs={gangs}
            entries={entries}
            points={currentGangPoints}
            rank={currentGangRank}
            pointTransactions={pointTransactions}
            onNavigate={setActivePage}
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
          setActivePage('home');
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
              <span>{getGangPoints(pointTransactions, g.id).toLocaleString('en-US')} نقطة</span>
              <small>{getRankTier(getGangPoints(pointTransactions, g.id))?.name || 'بدون رتبة'}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="panel section points-management">
        <div className="section-title">
          <Trophy />
          <div>
            <h2>إدارة نقاط العصابات</h2>
            <p>إضافة نقاط أو خصمها أو تسجيل عقوبة، مع حفظ سبب كل عملية في السجل.</p>
          </div>
        </div>

        <form className="entry-form" onSubmit={addPointTransaction}>
          <select value={pointGangId} onChange={e => setPointGangId(e.target.value)} required>
            <option value="">اختر العصابة</option>
            {gangs.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
          <select value={pointAction} onChange={e => setPointAction(e.target.value)}>
            <option value="add">إضافة نقاط</option>
            <option value="deduct">خصم نقاط</option>
            <option value="penalty">عقوبة وخصم نقاط</option>
          </select>
          <input type="number" min="1" step="1" value={pointAmount} onChange={e => setPointAmount(e.target.value)} placeholder="عدد النقاط" required />
          <textarea value={pointReason} onChange={e => setPointReason(e.target.value)} placeholder="سبب الإضافة أو الخصم أو تفاصيل العقوبة" rows="2" required />
          <button className="gold-button" disabled={busy || !gangs.length}>
            <Plus size={17} /> تنفيذ العملية
          </button>
        </form>

        <div className="entries">
          {pointTransactions.slice(0, 30).map(item => (
            <article className="entry entropy-interactive" key={item.id}>
              <div>
                <b>{item.gangs?.name || gangs.find(g => g.id === item.gang_id)?.name || 'العصابة'}</b>
                <span className="tag">{item.action_type === 'add' ? 'إضافة' : item.action_type === 'penalty' ? 'عقوبة' : 'خصم'}</span>
              </div>
              <p>{item.reason}</p>
              <small>{item.points_delta > 0 ? '+' : ''}{Number(item.points_delta).toLocaleString('en-US')} نقطة · {new Date(item.created_at).toLocaleString('ar-SA')}</small>
            </article>
          ))}
          {!pointTransactions.length && <p className="empty">لا توجد حركات نقاط حتى الآن.</p>}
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

          {!entries.length && <p className="empty">لا توجد سجلات حتى الآن.</p>}
        </div>
      </section>

      <footer>
        GANG ENTROPY <span>نظام إدارة العصابات</span>
      </footer>
    </main>
  );
}
