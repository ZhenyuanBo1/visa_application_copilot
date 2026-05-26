import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { documentsApi, paymentApi } from '../api'
import { useAuthStore } from '../context/authStore'
import toast from 'react-hot-toast'
import './Dashboard.css'

const COUNTRY_FLAGS = {
  '加拿大': '🇨🇦', '美国': '🇺🇸', '英国': '🇬🇧',
  '澳大利亚': '🇦🇺', '申根区（欧洲）': '🇪🇺',
}

export default function Dashboard() {
  const { user, isPro } = useAuthStore()
  const navigate = useNavigate()
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [portalLoading, setPortalLoading] = useState(false)

  useEffect(() => {
    documentsApi.list()
      .then(({ data }) => setDocs(data.documents || []))
      .catch(() => toast.error('加载文书列表失败'))
      .finally(() => setLoading(false))
  }, [])

  const openDoc = (doc) => {
    sessionStorage.setItem(`doc_${doc.id}`, JSON.stringify(doc))
    navigate(`/output/${doc.id}`)
  }

  const handlePortal = async () => {
    setPortalLoading(true)
    try {
      const { data } = await paymentApi.createPortal()
      window.location.href = data.url
    } catch {
      toast.error('无法打开账单管理，请联系客服')
    } finally {
      setPortalLoading(false)
    }
  }

  const riskColor = (r) => r === 'low' ? 'var(--green)' : r === 'medium' ? 'var(--amber)' : 'var(--red)'
  const riskText = (r) => r === 'low' ? '低风险' : r === 'medium' ? '中等' : '高风险'
  const usageLeft = isPro() ? '∞' : Math.max(0, 3 - (user?.generations_this_month || 0))

  return (
    <div className="dash-page">
      <div className="dash-header">
        <div>
          <h1 className="dash-title">我的文书</h1>
          <p className="dash-sub">管理您生成的签证申请信</p>
        </div>
        <Link to="/generate" className="btn btn-primary">+ 新建文书</Link>
      </div>

      {/* Stats row */}
      <div className="dash-stats">
        <div className="stat-card">
          <div className="stat-value">{docs.length}</div>
          <div className="stat-label">历史文书</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: isPro() ? 'var(--primary)' : undefined }}>
            {usageLeft}
          </div>
          <div className="stat-label">本月剩余次数</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            {isPro() ? (
              <span className="badge badge-blue" style={{ fontSize: 14 }}>Pro</span>
            ) : (
              <span className="badge badge-gray" style={{ fontSize: 14 }}>免费版</span>
            )}
          </div>
          <div className="stat-label">当前套餐</div>
        </div>
      </div>

      {/* Plan management */}
      {!isPro() && (
        <div className="dash-upgrade-banner">
          <div>
            <strong>升级专业版</strong>，解锁无限生成、PDF 无水印导出、历史存档
          </div>
          <Link to="/pricing" className="btn btn-primary btn-sm">查看套餐 →</Link>
        </div>
      )}

      {isPro() && (
        <div className="dash-pro-banner">
          <div>
            <strong>专业版用户</strong> · 无限生成 · PDF 导出 · 优先支持
          </div>
          <button
            className="btn btn-ghost btn-sm"
            onClick={handlePortal}
            disabled={portalLoading}
          >
            {portalLoading ? '加载中…' : '管理账单'}
          </button>
        </div>
      )}

      {/* Document list */}
      {loading ? (
        <div className="dash-loading">
          <div className="spinner" />
          <p>加载中…</p>
        </div>
      ) : docs.length === 0 ? (
        <div className="dash-empty">
          <div className="dash-empty-icon">📄</div>
          <h3>还没有文书</h3>
          <p>生成第一份签证申请信，自动保存到这里</p>
          <Link to="/generate" className="btn btn-primary" style={{ marginTop: 16 }}>立即生成 →</Link>
        </div>
      ) : (
        <div className="doc-list">
          {docs.map((doc) => (
            <div key={doc.id} className="doc-item" onClick={() => openDoc(doc)}>
              <div className="doc-flag">
                {COUNTRY_FLAGS[doc.destination_country] || '🌍'}
              </div>
              <div className="doc-info">
                <div className="doc-name">
                  {doc.destination_country} · {doc.visa_type}
                  {doc.applicant_name && <span className="doc-applicant"> — {doc.applicant_name}</span>}
                </div>
                <div className="doc-meta">
                  {new Date(doc.created_at).toLocaleDateString('zh-CN')}
                </div>
              </div>
              <div className="doc-risk" style={{ color: riskColor(doc.risk_level) }}>
                {riskText(doc.risk_level)}
              </div>
              <div className="doc-arrow">→</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
