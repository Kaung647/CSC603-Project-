import { useState } from 'react';
import './Auth.css';
import { login, register } from '../utils/api';

function Shell({ title, description, children, onNavigate }) {
  return <main className="auth-screen"><div className="auth-container"><section className="auth-card">
    <h1>Story<span>Forge AI</span></h1><p className="subtitle">Where every story begins</p>
    <h2>{title}</h2><p className="description">{description}</p>{children}
    <p className="footer-text"><button type="button" className="auth-back" onClick={() => onNavigate('home')}>← Back to Home</button></p>
  </section></div></main>;
}
function Message({ message, error = false }) { return <p className={'message ' + (error ? 'error' : 'info')} role="status" aria-live="polite">{message}</p>; }

export function Login({ onNavigate, onAuthenticated }) {
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);
  async function submit(event) {
    event.preventDefault(); setError(false); setMessage('Signing you in…');
    const form = event.currentTarget;
    try { const data = await login({ username: form.elements.username.value, password: form.elements.password.value }); onAuthenticated(data); }
    catch (err) { setError(true); setMessage(err.message); }
  }
  return <Shell title="Welcome Back!" description="Login to continue your storytelling journey." onNavigate={onNavigate}>
    <form onSubmit={submit}><label htmlFor="login-username">Username or Email</label><input id="login-username" name="username" placeholder="Enter your username or email" autoComplete="username" required />
      <label htmlFor="login-password">Password</label><input id="login-password" type="password" name="password" placeholder="Enter your password" autoComplete="current-password" required />
      <div className="forgot-password"><button className="auth-link" type="button" onClick={() => onNavigate('forgot')}>Forgot Password?</button></div>
      <button type="submit" className="btn">Login</button></form>
    <Message message={message} error={error}/><p className="footer-text">Don't have an account? <button type="button" className="auth-link" onClick={() => onNavigate('register')}>Register</button></p>
  </Shell>;
}
export function Register({ onNavigate, onAuthenticated }) {
  const [message, setMessage] = useState(''); const [error, setError] = useState(false);
  function submit(event) { event.preventDefault(); const form = event.currentTarget; const pass = form.elements.password.value; const confirm = form.elements.confirmPassword.value;
    if (pass !== confirm) { setError(true); setMessage('Passwords do not match!'); return; }
    setError(false); setMessage('Creating your account…');
    register({ username: form.elements.username.value, email: form.elements.email.value, password: pass })
      .then(onAuthenticated).catch(err => { setError(true); setMessage(err.message); }); }
  return <Shell title="Create Account" description="Join us and start creating amazing stories." onNavigate={onNavigate}>
    <form onSubmit={submit}><label htmlFor="reg-username">Username</label><input id="reg-username" name="username" minLength={3} required autoComplete="username" placeholder="Choose a username" />
      <label htmlFor="reg-email">Email Address</label><input id="reg-email" type="email" name="email" autoComplete="email" required placeholder="Enter your email" />
      <label htmlFor="reg-password">Password</label><input id="reg-password" type="password" name="password" minLength={8} required autoComplete="new-password" placeholder="Create a password" />
      <label htmlFor="reg-confirm">Confirm Password</label><input id="reg-confirm" type="password" name="confirmPassword" minLength={8} required autoComplete="new-password" placeholder="Confirm your password" />
      <button type="submit" className="btn">Create Account</button></form>
    <Message message={message} error={error}/><p className="footer-text">Already have an account? <button type="button" className="auth-link" onClick={() => onNavigate('login')}>Login</button></p>
  </Shell>;
}
export function ForgotPassword({ onNavigate }) {
  const [message, setMessage] = useState('');
  function submit(event) { event.preventDefault(); setMessage('Reset request form validated. No email has been sent because the backend is not connected yet.'); }
  return <Shell title="Forgot Password?" description="Enter your email address below. Once the backend is connected, you can request a secure password reset link." onNavigate={onNavigate}>
    <div className="reset-icon">✉</div><form onSubmit={submit}><label htmlFor="reset-email">Email Address</label><input id="reset-email" type="email" name="email" placeholder="Enter your registered email" autoComplete="email" required />
      <button type="submit" className="btn">Send Reset Link</button></form><Message message={message}/>
    <p className="footer-text">Remember your password? <button type="button" className="auth-link" onClick={() => onNavigate('login')}>Back to Login</button></p>
  </Shell>;
}
