import React, { useState } from 'react';
import { ArrowRight, KeyRound, LockKeyhole, LogIn, Sparkles, User, UserPlus } from 'lucide-react';
import { translate } from '../i18n';
import { apiUrl } from '../utils/api';
import ThemeToggle from './ThemeToggle';

export default function AuthScreen({ onAuthenticated, language = 'en', onLanguageChange, theme = 'light', onToggleTheme }) {
  const t = key => translate(language, key);
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [rememberEmail, setRememberEmail] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [showSuccessFlash, setShowSuccessFlash] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setIsSigningIn(true);
    const normalizedEmail = email.trim().toLowerCase();

    if (mode === 'forgot') {
      if (!normalizedEmail || !newPassword) {
        setError('Enter your email and a new password.');
        setIsSigningIn(false);
        return;
      }
      if (newPassword.length < 6) {
        setError('Your new password must be at least 6 characters.');
        setIsSigningIn(false);
        return;
      }
      const response = await fetch(apiUrl('/api/auth/reset-password'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: normalizedEmail, password: newPassword }) });
      const data = await response.json();
      if (!response.ok) { setError(data.error || 'Password could not be updated.'); setIsSigningIn(false); return; }
      setPassword('');
      setNewPassword('');
      setMode('login');
      setError('Password updated. You can sign in now.');
      setIsSigningIn(false);
      return;
    }

    if (mode === 'register') {
      if (!name.trim() || !normalizedEmail || !password) {
        setError('Enter your name, email, and password.');
        setIsSigningIn(false);
        return;
      }
      const response = await fetch(apiUrl('/api/auth/register'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: normalizedEmail, password, name: name.trim() }) });
      const data = await response.json();
      if (!response.ok) { setError(data.error || 'The account could not be created.'); setIsSigningIn(false); return; }
      setShowSuccessFlash(true);
      window.setTimeout(() => onAuthenticated(data.account), 450);
      return;
    }

    const response = await fetch(apiUrl('/api/auth/login'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: normalizedEmail, password }) });
    const data = await response.json();
    if (!response.ok) { setError(data.error || 'Email or password is incorrect.'); setIsSigningIn(false); return; }
    setShowSuccessFlash(true);
    window.setTimeout(() => onAuthenticated(data.account), 450);
  };

  const isRegistering = mode === 'register';
  const isForgotten = mode === 'forgot';

  return (
    <div className={`auth-page animate-page-enter ${showSuccessFlash ? 'login-success-flash' : ''}`}>
      <div className="auth-toolbar">
        <div className="login-language flex"><button type="button" onClick={() => onLanguageChange?.('en')} className={`rounded-l-lg border px-2 py-1 text-[10px] font-bold ${language === 'en' ? 'active' : ''}`}>EN</button><button type="button" onClick={() => onLanguageChange?.('ta')} className={`-ml-px rounded-r-lg border px-2 py-1 text-[10px] font-bold ${language === 'ta' ? 'active' : ''}`}>தமிழ்</button></div>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
      <main className="auth-frame">
        <section className="auth-story">
          <div className="auth-story-top auth-reveal auth-delay-1"><div className="auth-logo">A</div><span>APPCRAFT</span></div>
          <div className="auth-story-copy"><p className="auth-eyebrow auth-reveal auth-delay-2"><Sparkles className="h-3.5 w-3.5" /> BUILT FOR YOUR NEXT IDEA</p><h1 className="auth-reveal auth-delay-3">Turn your<br /><em>vision</em> into<br />something real.</h1><p className="auth-story-note auth-reveal auth-delay-4">Everything your business needs to look sharper, sell smarter, and grow beautifully.</p></div>
          <div className="auth-story-footer"><span>01</span><span className="auth-story-rule" /><span>CREATE · CURATE · GROW</span></div>
        </section>
        <section className="auth-form-panel"><div className="auth-form-inner auth-reveal auth-delay-2">
          <div className="auth-form-heading"><p className="auth-kicker">{isForgotten ? 'ACCOUNT RECOVERY' : isRegistering ? 'WELCOME TO APPCRAFT' : 'WELCOME BACK'}</p><h2 key={mode} className="auth-heading-switch">{isForgotten ? t('resetPassword') : isRegistering ? 'Create your account' : 'Sign in to continue'}</h2><p>{isForgotten ? t('resetHint') : isRegistering ? t('createHint') : t('signInHint')}</p></div>
          <div className="auth-mode-switch" role="tablist" aria-label="Authentication mode"><button type="button" onClick={() => { setMode('login'); setError(''); setNewPassword(''); }} className={!isRegistering && !isForgotten ? 'is-active' : ''}>Sign in</button><button type="button" onClick={() => { setMode('register'); setError(''); setNewPassword(''); }} className={isRegistering ? 'is-active' : ''}>Create account</button></div>
          <form onSubmit={submit} autoComplete="on" className="auth-form stagger-children">
            {isRegistering && <label className="auth-field"><span>Full name</span><div><User className="h-4 w-4" /><input required autoComplete="name" value={name} onChange={event => setName(event.target.value)} placeholder={t('fullName')} /></div></label>}
            <label className="auth-field"><span>Email address</span><div><User className="h-4 w-4" /><input type="email" required autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} placeholder={t('emailAddress')} /></div></label>
            {mode !== 'forgot' && <label className="auth-field"><span>{isRegistering ? 'Create password' : 'Password'}</span><div><LockKeyhole className="h-4 w-4" /><input type="password" required autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={event => setPassword(event.target.value)} placeholder={t('password')} /></div></label>}
            {isForgotten && <label className="auth-field"><span>New password</span><div><LockKeyhole className="h-4 w-4" /><input type="password" required autoComplete="new-password" value={newPassword} onChange={event => setNewPassword(event.target.value)} placeholder={t('newPassword')} /></div></label>}
            {mode === 'login' && <div className="auth-options"><label><input type="checkbox" checked={rememberEmail} onChange={event => setRememberEmail(event.target.checked)} className="login-checkbox" /> {t('rememberEmail')}</label><button type="button" onClick={() => { setMode('forgot'); setError(''); setPassword(''); }}>Forgot password?</button></div>}
            {error && <p className="auth-error animate-shake">{error}</p>}
            <button disabled={isSigningIn} className="auth-submit motion-button flex w-full items-center justify-center gap-2 py-3 text-sm font-bold disabled:cursor-wait disabled:opacity-80">{isSigningIn && !showSuccessFlash ? <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" /> : <>{isForgotten ? <KeyRound className="h-4 w-4" /> : isRegistering ? <UserPlus className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}<span>{language === 'ta' ? (mode === 'login' ? 'உள்நுழையவும்' : mode === 'forgot' ? 'கடவுச்சொல்லை மாற்றவும்' : 'கணக்கை உருவாக்கவும்') : (mode === 'login' ? 'Sign in' : mode === 'forgot' ? 'Update password' : 'Create account')}</span><ArrowRight className="h-4 w-4" /></>}</button>
          </form>
          {isForgotten ? <button type="button" onClick={() => { setMode('login'); setError(''); setNewPassword(''); }} className="auth-back">Back to sign in</button> : <p className="auth-switch">{isRegistering ? t('alreadyRegistered') : "Don't have an account?"} <button type="button" onClick={() => { setMode(isRegistering ? 'login' : 'register'); setError(''); setNewPassword(''); }}>{isRegistering ? 'Sign in' : 'Create one'}</button></p>}
          <p className="auth-legal">By continuing, you agree to our <u>Terms of Service</u> and <u>Privacy Policy</u>.</p>
        </div></section>
      </main>
    </div>
  );
}
