import { useState, useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuthStore } from '../context/authStore'
import './Layout.css'

export default function Layout() {
  const { user, isLoggedIn, logout } = useAuthStore()
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()

  useEffect(() => {
    setMenuOpen(false)
  }, [location])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div className="layout">
      <header className={`nav ${scrolled ? 'nav-scrolled' : ''}`}>
        <div className="nav-inner">
          <Link to="/" className="nav-logo">
            <span className="nav-logo-icon">✈</span>
            <span>VisaCopilot</span>
          </Link>

          <nav className="nav-links">
            <NavLink to="/generate" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
              生成文书
            </NavLink>
            <NavLink to="/pricing" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
              价格
            </NavLink>
            {isLoggedIn() && (
              <NavLink to="/dashboard" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
                我的文书
              </NavLink>
            )}
          </nav>

          <div className="nav-auth">
            {isLoggedIn() ? (
              <div className="nav-user">
                <span className="nav-user-name">{user?.name?.split(' ')[0] || user?.email?.split('@')[0]}</span>
                {user?.is_pro && <span className="badge badge-blue" style={{ fontSize: 11 }}>Pro</span>}
                <button className="btn btn-ghost btn-sm" onClick={logout}>退出</button>
              </div>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm">登录</Link>
                <Link to="/register" className="btn btn-primary btn-sm">免费注册</Link>
              </>
            )}
          </div>

          <button
            className={`nav-hamburger ${menuOpen ? 'open' : ''}`}
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="菜单"
          >
            <span /><span /><span />
          </button>
        </div>
      </header>

      {/* Mobile drawer */}
      <div className={`mobile-drawer ${menuOpen ? 'open' : ''}`}>
        <nav className="mobile-nav">
          <NavLink to="/generate" className="mobile-link">✦ 生成文书</NavLink>
          <NavLink to="/pricing" className="mobile-link">✦ 价格</NavLink>
          {isLoggedIn() && (
            <NavLink to="/dashboard" className="mobile-link">✦ 我的文书</NavLink>
          )}
        </nav>
        <div className="mobile-auth">
          {isLoggedIn() ? (
            <>
              <p className="mobile-user">
                {user?.name}
                {user?.is_pro && <span className="badge badge-blue" style={{ marginLeft: 8 }}>Pro</span>}
              </p>
              <button className="btn btn-ghost btn-full" onClick={logout}>退出登录</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline btn-full">登录</Link>
              <Link to="/register" className="btn btn-primary btn-full">免费注册</Link>
            </>
          )}
        </div>
      </div>
      {menuOpen && <div className="drawer-overlay" onClick={() => setMenuOpen(false)} />}

      <main className="main-content">
        <Outlet />
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <span className="nav-logo-icon">✈</span>
            <strong>VisaCopilot</strong>
            <span style={{ color: 'var(--ink4)', fontSize: 13 }}>AI 签证申请助手</span>
          </div>
          <div className="footer-links">
            <Link to="/generate">生成文书</Link>
            <Link to="/pricing">价格</Link>
            <a href="mailto:support@visacopilot.ca">联系我们</a>
          </div>
          <p className="footer-legal">
            © 2026 VisaCopilot · 仅供参考，不构成法律意见
          </p>
        </div>
      </footer>
    </div>
  )
}
