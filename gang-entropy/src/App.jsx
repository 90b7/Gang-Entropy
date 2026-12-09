
  if (!session) {
    return (
      <main
        className="setup entropy-theme"
        style={{
          position: 'relative',
          minHeight: '100vh',
          overflow: 'hidden',
          isolation: 'isolate'
        }}
      >
        <video
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            zIndex: -2
          }}
        >
          <source src="/videos/login-bg.mp4" type="video/mp4" />
        </video>

        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(90deg, rgba(0,0,0,.82), rgba(0,0,0,.48), rgba(0,0,0,.78))',
            zIndex: -1,
            pointerEvents: 'none'
          }}
        />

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
