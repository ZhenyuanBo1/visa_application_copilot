import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authApi } from '../api'
import { useAuthStore } from '../context/authStore'
import toast from 'react-hot-toast'
import './Auth.css'

export default function Register() {
  const navigate = useNavigate()
  const { login } = useAuthStore()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const set = (k, v) => { setForm((f) => ({ ...f, [k]: v })); setError('') }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) { setError('请输入您的姓名'); return }
    if (!form.email.trim()) { setError('请输入邮箱'); return }
    if (form.password.length < 8) { setError('密码至少8位'); return }
    setLoading(true)
    try {
      const { data } = await authApi.register(form)
      login(data.token, data.user)
      toast.success('注册成功！欢迎使用 VisaCopilot')
      navigate('/generate', { replace: true })
    } catch (err) {
      setError(err.response?.data?.detail || '注册失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card card">
        <div className="auth-header">
          <Link to="/" className="auth-logo">✈ VisaCopilot</Link>
          <h1 className="auth-title">创建免费账号</h1>
          <p className="auth-sub">注册后每月免费生成 3 份签证申请信</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {error && <div className="alert alert-error">{error}</div>}

          <div className="form-group">
            <label className="form-label">您的姓名</label>
            <input
              className="input"
              placeholder="张三"
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              autoFocus
            />
          </div>

          <div className="form-group">
            <label className="form-label">邮箱地址</label>
            <input
              type="email"
              className="input"
              placeholder="your@email.com"
              value={form.email}
              onChange={(e) => set('email', e.target.value)}
              autoComplete="email"
            />
          </div>

          <div className="form-group">
            <label className="form-label">密码</label>
            <input
              type="password"
              className="input"
              placeholder="至少8位"
              value={form.password}
              onChange={(e) => set('password', e.target.value)}
              autoComplete="new-password"
            />
            <p className="form-hint">密码至少8位，请妥善保管</p>
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? <><span className="spinner spinner-sm" style={{ borderTopColor: '#fff' }} />注册中…</> : '免费注册'}
          </button>
        </form>

        <div className="auth-footer">
          已有账号？<Link to="/login">登录</Link>
        </div>
      </div>
    </div>
  )
}
