import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { authApi } from '../api'
import { useAuthStore } from '../context/authStore'
import toast from 'react-hot-toast'
import './Auth.css'

export default function Login() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { login } = useAuthStore()
  const [form, setForm] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const set = (k, v) => { setForm((f) => ({ ...f, [k]: v })); setError('') }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.email.trim() || !form.password) { setError('请填写邮箱和密码'); return }
    setLoading(true)
    try {
      const { data } = await authApi.login(form)
      login(data.token, data.user)
      toast.success(`欢迎回来，${data.user.name || '用户'}！`)
      const redirect = params.get('redirect') || '/'
      navigate(redirect, { replace: true })
    } catch (err) {
      setError(err.response?.data?.detail || '登录失败，请检查邮箱和密码')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card card">
        <div className="auth-header">
          <Link to="/" className="auth-logo">✈ VisaCopilot</Link>
          <h1 className="auth-title">登录账号</h1>
          <p className="auth-sub">继续您的签证申请之旅</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {error && <div className="alert alert-error">{error}</div>}

          <div className="form-group">
            <label className="form-label">邮箱地址</label>
            <input
              type="email"
              className="input"
              placeholder="your@email.com"
              value={form.email}
              onChange={(e) => set('email', e.target.value)}
              autoComplete="email"
              autoFocus
            />
          </div>

          <div className="form-group">
            <label className="form-label">密码</label>
            <input
              type="password"
              className="input"
              placeholder="输入密码"
              value={form.password}
              onChange={(e) => set('password', e.target.value)}
              autoComplete="current-password"
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? <><span className="spinner spinner-sm" style={{ borderTopColor: '#fff' }} />登录中…</> : '登录'}
          </button>
        </form>

        <div className="auth-footer">
          还没有账号？<Link to="/register">免费注册</Link>
        </div>
      </div>
    </div>
  )
}
