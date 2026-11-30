import { useEffect, useState, type FormEvent } from 'react'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import './App.css'

const features = [
  { icon: '✦', title: 'Your people, together', text: 'Keep up with friends and family in one welcoming place.' },
  { icon: '▣', title: 'Share the moments', text: 'Post photos, thoughts, and little updates from your day.' },
  { icon: '♡', title: 'Make it personal', text: 'Choose what you share and who gets to see it.' },
]

function App() {
  const [screen, setScreen] = useState<'home' | 'signup' | 'people' | 'verify'>('home')
  const [formMode, setFormMode] = useState<'signup' | 'signin'>('signup')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [connected, setConnected] = useState<string[]>([])

  useEffect(() => {
    if (!supabase) return

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        const fullName = session.user.user_metadata.full_name
        if (typeof fullName === 'string') setName(fullName)
        setScreen('people')
      }
    })

    void supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        const fullName = session.user.user_metadata.full_name
        if (typeof fullName === 'string') setName(fullName)
        setScreen('people')
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  async function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAuthError('')

    if (!supabase) {
      setAuthError('Authentication is not connected yet. Set up your Supabase project and add its URL and publishable key to .env.local.')
      return
    }
    if (formMode === 'signup' && password !== confirmPassword) {
      setAuthError('The passwords do not match.')
      return
    }
    if (formMode === 'signup' && (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password) || password.length < 12)) {
      setAuthError('Use at least 12 characters, including an uppercase letter, a lowercase letter, and a number.')
      return
    }

    setIsSubmitting(true)
    try {
      if (formMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: name.trim() }, emailRedirectTo: window.location.origin },
        })
        if (error) throw error
        setPassword('')
        setConfirmPassword('')
        if (data.session) setScreen('people')
        else setScreen('verify')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (error) throw error
      }
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Could not complete sign in. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (screen === 'signup') {
    return <main className="flow-page"><header className="topbar"><a className="brand" href="#home" onClick={() => setScreen('home')}><span className="brand-mark">m</span><span>mordecai</span></a><button className="plain-button" onClick={() => setScreen('home')}>Back to home</button></header><section className="signup-layout"><div className="signup-intro"><span className="eyebrow">A PLACE FOR YOUR PEOPLE</span><h1>{formMode === 'signup' ? <>Let’s get to know <em>you.</em></> : <>Good to see <em>you again.</em></>}</h1><p>{formMode === 'signup' ? 'Create a secure account, then find people to connect with.' : 'Sign in to continue to your community.'}</p><div className="demo-notice"><b>{isSupabaseConfigured ? 'Secure account access' : 'Setup needed'}</b><span>{isSupabaseConfigured ? 'Passwords are handled by Supabase Auth and are never stored by this app.' : 'Create a Supabase project and add its URL and publishable key to .env.local to enable real accounts.'}</span></div></div><form className="signup-card" onSubmit={submitAuth}><div className="form-step">{formMode === 'signup' ? 'CREATE AN ACCOUNT' : 'WELCOME BACK'}</div><h2>{formMode === 'signup' ? 'Create your account' : 'Sign in'}</h2><p className="form-caption">Use your email address and a strong password.</p>{formMode === 'signup' && <><label htmlFor="display-name">Your name</label><input id="display-name" autoComplete="name" required minLength={2} placeholder="e.g. Alex Morgan" value={name} onChange={(event) => setName(event.target.value)} /> </>}<label htmlFor="email-address">Email address</label><input id="email-address" type="email" autoComplete="email" required placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} /><label htmlFor="password">Password</label><input id="password" type="password" autoComplete={formMode === 'signup' ? 'new-password' : 'current-password'} required minLength={formMode === 'signup' ? 12 : 1} placeholder={formMode === 'signup' ? 'At least 12 characters' : 'Your password'} value={password} onChange={(event) => setPassword(event.target.value)} />{formMode === 'signup' && <><small className="password-help">Use 12+ characters, with uppercase, lowercase, and a number.</small><label htmlFor="confirm-password">Confirm password</label><input id="confirm-password" type="password" autoComplete="new-password" required minLength={12} placeholder="Enter your password again" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></>}{authError && <p className="auth-error" role="alert">{authError}</p>}<button className="button button-primary form-submit" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Please wait…' : formMode === 'signup' ? 'Create account' : 'Sign in'} <span aria-hidden="true">→</span></button><small className="privacy-note">Passwords are sent directly to Supabase Auth over HTTPS and are not saved in app storage.</small><p className="mode-switch">{formMode === 'signup' ? 'Already have an account?' : 'New to Mordecai?'} <button type="button" onClick={() => { setFormMode(formMode === 'signup' ? 'signin' : 'signup'); setAuthError('') }}>{formMode === 'signup' ? 'Sign in' : 'Create an account'}</button></p></form></section></main>
  }

  if (screen === 'verify') return <main className="flow-page"><header className="topbar"><a className="brand" href="#home" onClick={() => setScreen('home')}><span className="brand-mark">m</span><span>mordecai</span></a></header><section className="people-page"><span className="eyebrow">ONE LAST STEP</span><h1>Check your <em>inbox.</em></h1><p className="people-lede">We sent a confirmation link to <strong>{email}</strong>. Confirm your email, then return here. You’ll continue to find people once your account is verified.</p><button className="button button-primary finish-button" onClick={() => setScreen('signup')}>Back to sign in <span aria-hidden="true">→</span></button><p className="privacy-note">Email confirmation behavior is managed in your Supabase project settings.</p></section></main>

  if (screen === 'people') {
    const suggestions = [{ name: 'Jordan Lee', detail: '2 friends in common', initials: 'JL', color: 'sage' }, { name: 'Amara Okafor', detail: 'From your community', initials: 'AO', color: 'clay' }, { name: 'Maya Chen', detail: 'You may know each other', initials: 'MC', color: 'gold' }]
    return <main className="flow-page"><header className="topbar"><a className="brand" href="#home" onClick={() => setScreen('home')}><span className="brand-mark">m</span><span>mordecai</span></a><button className="plain-button" onClick={() => { void supabase?.auth.signOut(); setScreen('home') }}>Sign out</button></header><section className="people-page"><span className="eyebrow">STEP 2 OF 2 · FIND YOUR PEOPLE</span><h1>Welcome, <em>{name.split(' ')[0] || 'friend'}.</em></h1><p className="people-lede">Here are a few people to get your community started. You can skip this and explore later.</p><div className="people-list">{suggestions.map((person) => <article className="person-card" key={person.name}><span className={`person-avatar ${person.color}`}>{person.initials}</span><span className="person-details"><b>{person.name}</b><small>{person.detail}</small></span><button className={`connect-button ${connected.includes(person.name) ? 'is-connected' : ''}`} onClick={() => setConnected((current) => current.includes(person.name) ? current.filter((item) => item !== person.name) : [...current, person.name])}>{connected.includes(person.name) ? 'Connected ✓' : 'Connect +'}</button></article>)}</div><div className="preview-warning">Suggested profiles are sample data; real connections will be saved after we build the community database.</div><button className="button button-primary finish-button" onClick={() => setScreen('home')}>Finish <span aria-hidden="true">→</span></button></section></main>
  }

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#home" aria-label="Mordecai home">
          <span className="brand-mark">m</span>
          <span>mordecai</span>
        </a>
        <nav aria-label="Main navigation">
          <a href="#why">Why Mordecai</a>
          <a href="#community">Community</a>
          <button className="nav-cta" onClick={() => setScreen('signup')}>Get started <span aria-hidden="true">↗</span></button>
        </nav>
      </header>

      <section className="hero" id="home">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> A little closer, every day</div>
          <h1>Good things happen when we <em>stay connected.</em></h1>
          <p className="hero-description">A home for your people, your stories, and the moments worth remembering. Share life at your own pace.</p>
          <div className="hero-actions">
            <button className="button button-primary" onClick={() => setScreen('signup')}>Find your people <span aria-hidden="true">→</span></button>
            <a className="text-link" href="#why">Take a look around <span aria-hidden="true">↓</span></a>
          </div>
          <div className="friendly-note"><span className="avatar-stack" aria-hidden="true"><i>J</i><i>A</i><i>M</i></span><span>Made for the people who matter.</span></div>
        </div>

        <div className="hero-art" id="community" aria-label="Preview of a friendly social community">
          <div className="sun-shape" />
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="spark spark-one">✳</div><div className="spark spark-two">✦</div>
          <div className="note-card note-top"><span className="note-icon">♡</span><span><b>A good day</b><small>is better shared</small></span></div>
          <div className="portrait portrait-one"><span>J</span><small>your people</small></div>
          <div className="portrait portrait-two"><span>A</span></div>
          <div className="portrait portrait-three"><span>M</span></div>
          <div className="post-card"><div className="post-head"><span className="mini-avatar">S</span><span><b>Sofia Williams</b><small>Today · just now</small></span><span className="dots">•••</span></div><p>Slow mornings and good company ☀️</p><div className="post-photo"><span>☼</span><i>little moments</i></div><div className="post-reactions"><span>💙</span><span>💛</span><span> 24 friends smiled at this</span></div></div>
          <div className="message-bubble"><span>✦</span> you make my day</div>
        </div>
      </section>

      <section className="features" id="why">
        <div className="section-heading"><span className="eyebrow">THE GOOD STUFF</span><h2>Made for your everyday.</h2><p>All the little ways we stay close, brought together in one simple place.</p></div>
        <div className="feature-grid">{features.map((feature) => <article className="feature-card" key={feature.title}><span className="feature-icon">{feature.icon}</span><h3>{feature.title}</h3><p>{feature.text}</p></article>)}</div>
      </section>

      <section className="join-banner" id="join"><div><span className="eyebrow">YOUR STORY STARTS HERE</span><h2>Make room for more good moments.</h2><p>Mordecai is a social app concept currently in development.</p></div><a className="button button-light" href="#home">Back to the top <span aria-hidden="true">↑</span></a></section>

      <footer><a className="brand footer-brand" href="#home"><span className="brand-mark">m</span><span>mordecai</span></a><span>A place to keep in touch.</span><span>© 2026 Mordecai</span></footer>
    </main>
  )
}

export default App
