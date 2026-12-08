
:root {
  --entropy-gold: #c9a34a;
  --entropy-gold-light: #f0d58a;
  --entropy-dark: #080808;
  --entropy-panel: #111111;
  --entropy-border: rgba(201, 163, 74, 0.2);
}

.entropy-theme {
  color: #f5f0e5;
  background:
    radial-gradient(ellipse at 50% 0%, rgba(201,163,74,.09), transparent 45%),
    linear-gradient(145deg, #080808, #101010 55%, #080808);
  min-height: 100vh;
}

.entropy-cursor-glow {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 9999;
  opacity: 0;
  background: radial-gradient(
    420px circle at var(--mouse-x, 50%) var(--mouse-y, 50%),
    rgba(201,163,74,.14),
    transparent 70%
  );
  transition: opacity .3s ease;
}

.entropy-cursor-glow.active {
  opacity: 1;
}

.entropy-theme .panel,
.entropy-theme .stat-card,
.entropy-theme .gang-card {
  background: linear-gradient(145deg, #171717, #0d0d0d);
  border: 1px solid var(--entropy-border);
  border-radius: 16px;
  box-shadow: 0 12px 35px rgba(0,0,0,.25);
}

.entropy-theme .panel {
  padding: 26px;
}

.entropy-theme h1,
.entropy-theme h2,
.entropy-theme b {
  color: #f5e8c8;
}

.entropy-theme .eyebrow {
  color: var(--entropy-gold);
  letter-spacing: 3px;
  font-size: 11px;
  font-weight: 800;
}

.entropy-theme .muted,
.entropy-theme p,
.entropy-theme small {
  color: #a9a9a9;
}

.entropy-theme input,
.entropy-theme textarea,
.entropy-theme select {
  background: #090909;
  color: #fff;
  border: 1px solid #38312a;
  border-radius: 9px;
  padding: 13px;
  outline: none;
  transition: .3s ease;
}

.entropy-theme input:focus,
.entropy-theme textarea:focus,
.entropy-theme select:focus {
  border-color: var(--entropy-gold);
  box-shadow: 0 0 15px rgba(201,163,74,.12);
}

.entropy-theme button {
  cursor: pointer;
  transition: .3s ease;
}

.entropy-theme .gold-button {
  background: linear-gradient(110deg, #a77b2d, #e4c474, #b18a3c);
  color: #090909;
  border: none;
  border-radius: 9px;
  padding: 13px 20px;
  font-weight: 900;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
}

.entropy-theme .gold-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 0 24px rgba(201,163,74,.28);
}

.entropy-theme .ghost {
  color: var(--entropy-gold-light);
  background: #171717;
  border: 1px solid var(--entropy-border);
  border-radius: 9px;
  padding: 10px 15px;
  display: inline-flex;
  gap: 8px;
  align-items: center;
}

.entropy-theme .ghost:hover {
  border-color: var(--entropy-gold);
  background: #242018;
}

.entropy-logo {
  display: flex;
  justify-content: center;
  align-items: center;
}

.entropy-logo img {
  width: min(220px, 70vw);
  height: auto;
  object-fit: contain;
  filter: drop-shadow(0 0 15px rgba(201,163,74,.25));
  transition: .4s ease;
}

.entropy-logo:hover img {
  transform: scale(1.04);
  filter: drop-shadow(0 0 25px rgba(201,163,74,.5));
}

.login-logo {
  margin-bottom: 20px;
}

.login-logo .entropy-logo img {
  width: min(230px, 65vw);
}

.entropy-theme .login {
  width: min(440px, 92vw);
  margin: auto;
  text-align: center;
}

.entropy-theme .login label {
  display: block;
  text-align: right;
  margin: 18px 0;
}

.entropy-theme .login label input {
  width: 100%;
  margin-top: 8px;
  box-sizing: border-box;
}

.entropy-theme .login .gold-button {
  width: 100%;
}

.gold-line {
  height: 1px;
  width: 70%;
  margin: 22px auto;
  background: linear-gradient(90deg, transparent, var(--entropy-gold), transparent);
}

.header-logo img {
  width: 58px;
}

.entropy-theme .brand {
  display: flex;
  align-items: center;
  gap: 14px;
}

.entropy-theme .brand small {
  display: block;
  font-size: 10px;
  letter-spacing: 1px;
}

.entropy-theme .topbar,
.entropy-theme .welcome {
  border-bottom: 1px solid var(--entropy-border);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  margin: 25px 0;
}

.stat-card {
  padding: 22px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.stat-icon,
.gang-card-icon {
  color: var(--entropy-gold);
}

.stat-card strong {
  color: var(--entropy-gold-light);
  font-size: 27px;
}

.gang-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 14px;
  margin-top: 22px;
}

.gang-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px;
}

.gang-card small {
  display: block;
  font-size: 10px;
  letter-spacing: 1px;
}

.entropy-interactive {
  position: relative;
  overflow: hidden;
  transition: transform .3s ease, box-shadow .3s ease, border-color .3s ease;
}

.entropy-interactive:hover {
  transform: translateY(-5px);
  border-color: rgba(201,163,74,.7);
  box-shadow: 0 12px 30px rgba(201,163,74,.1);
}

.entropy-interactive::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(120deg, transparent 20%, rgba(255,255,255,.06) 50%, transparent 80%);
  transform: translateX(-120%);
  transition: transform .7s ease;
}

.entropy-interactive:hover::after {
  transform: translateX(120%);
}

.entropy-theme .section-title {
  display: flex;
  align-items: center;
  gap: 14px;
  color: var(--entropy-gold);
  margin-bottom: 24px;
}

.entropy-theme .section-title h2 {
  margin: 0 0 5px;
}

.entropy-theme .section-title p {
  margin: 0;
}

.entropy-theme .entry {
  background: #121212;
  border: 1px solid #29241d;
  border-radius: 12px;
  padding: 18px;
  margin: 12px 0;
}

.entropy-theme .tag {
  display: inline-block;
  background: rgba(201,163,74,.12);
  color: var(--entropy-gold-light);
  border: 1px solid var(--entropy-border);
  padding: 5px 9px;
  border-radius: 20px;
  margin-inline-start: 8px;
  font-size: 11px;
}

.entropy-theme footer {
  text-align: center;
  padding: 35px 10px;
  color: var(--entropy-gold);
  letter-spacing: 2px;
}

.entropy-theme footer span {
  display: block;
  color: #777;
  font-size: 10px;
  margin-top: 8px;
}

@media (max-width: 650px) {
  .stats-grid {
    grid-template-columns: 1fr;
  }

  .entropy-theme .panel {
    padding: 17px;
  }

  .header-logo img {
    width: 43px;
  }
}

@media (hover: none) {
  .entropy-cursor-glow {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .entropy-interactive,
  .entropy-logo img {
    transition: none;
  }
}
