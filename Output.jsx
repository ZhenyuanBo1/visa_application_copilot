import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { paymentApi } from '../api'
import { useAuthStore } from '../context/authStore'
import toast from 'react-hot-toast'
import './Output.css'

const RISK_CONFIG = {
  low: { label: '低', icon: '✓', cls: 'risk-low', color: 'var(--green)' },
  medium: { label: '中等', icon: '⚠', cls: 'risk-medium', color: 'var(--amber)' },
  high: { label: '高', icon: '✕', cls: 'risk-high', color: 'var(--red)' },
}

export default function Output() {
  const { docId } = useParams()
  const navigate = useNavigate()
  const { isLoggedIn, isPro } = useAuthStore()
  const [doc, setDoc] = useState(null)
  const [lang, setLang] = useState('en')
  const [checked, setChecked] = useState({})
  const [upgradingPlan, setUpgradingPlan] = useState(null)

  useEffect(() => {
    const raw = sessionStorage.getItem(`doc_${docId}`)
    if (raw) { setDoc(JSON.parse(raw)); return }
    // If not in session, redirect
    toast.error('文书未找到，请重新生成')
    navigate('/generate')
  }, [docId])

  const handleCopy = () => {
    const text = lang === 'en' ? doc.letter_en : doc.letter_zh
    navigator.clipboard.writeText(text).catch(() => {})
    toast.success('已复制到剪贴板')
  }

  const handleExportPDF = async () => {
    if (!isPro()) {
      handleUpgrade('monthly')
      return
    }
    // In production: call backend to generate PDF, download blob
    toast('PDF 导出功能连接后端后可用', { icon: 'ℹ️' })
  }

  const handleUpgrade = async (plan) => {
    if (!isLoggedIn()) {
      toast('请先登录再升级', { icon: '🔒' })
      navigate('/login?redirect=/pricing')
      return
    }
    setUpgradingPlan(plan)
    try {
      const { data } = await paymentApi.createCheckout(plan)
      // REAL Stripe redirect
      window.location.href = data.url
    } catch (err) {
      toast.error('跳转支付失败，请重试')
      setUpgradingPlan(null)
    }
  }

  const toggleCheck = (i) => setChecked(c => ({ ...c, [i]: !c[i] }))

  if (!doc) return <div className="page" style={{ textAlign: 'center', paddingTop: 60 }}><div className="spinner" /></div>

  const risk = RISK_CONFIG[doc.risk_level] || RISK_CONFIG.low

  return (
    <div className="page" style={{ paddingTop: 24 }}>
      <div className="output-header">
        <div>
          <h2>签证申请信已生成</h2>
          <p className="output-meta">生成于 {new Date().toLocaleTimeString('zh-CN')}</p>
        </div>
        <div className="output-actions">
          <button className="btn btn-ghost" onClick={handleCopy}>复制</button>
          <button className="btn btn-outline" onClick={() => navigate('/generate')}>重新生成</button>
          <button className="btn btn-primary" onClick={handleExportPDF}>
            {isPro() ? '导出 PDF' : '🔒 导出 PDF'}
          </button>
        </div>
      </div>

      <div className={`risk-banner ${risk.cls}`}>
        <div className="risk-icon" style={{ color: risk.color }}>{risk.icon}</div>
        <div>
          <div className="risk-title">拒签风险：{risk.label}</div>
          <div className="risk-body">
            {doc.risk_reasons?.join(' · ')}
            {doc.risk_suggestions?.length > 0 && (
              <> — <em>建议：{doc.risk_suggestions[0]}</em></>
            )}
          </div>
        </div>
      </div>

      <div className="tabs">
        <button className={`tab ${lang === 'en' ? 'active' : ''}`} onClick={() => setLang('en')}>英文版（提交用）</button>
        <button className={`tab ${lang === 'zh' ? 'active' : ''}`} onClick={() => setLang('zh')}>中文版（参考用）</button>
      </div>

      <div
        className="doc-box"
        contentEditable
        suppressContentEditableWarning
        dangerouslySetInnerHTML={{ __html: (lang === 'en' ? doc.letter_en : doc.letter_zh)?.replace(/\n/g, '<br/>') }}
      />
      <div className="edit-hint">✎ 点击文书内容即可直接编辑</div>

      {doc.checklist?.length > 0 && (
        <div className="checklist">
          <div className="checklist-title">📋 材料清单</div>
          {doc.checklist.map((item, i) => (
            <div key={i} className="check-item" onClick={() => toggleCheck(i)}>
              <div className={`check-box ${checked[i] ? 'checked' : ''}`}>{checked[i] ? '✓' : ''}</div>
              <div>
                <div className="check-label">{item.item}</div>
                <div className="check-note" style={{ color: item.required ? 'var(--red)' : 'var(--ink3)' }}>
                  {item.required ? '必须 · ' : '建议 · '}{item.note}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {!isPro() && (
        <div className="upgrade-banner">
          <div className="upgrade-left">
            <div className="upgrade-title">升级专业版，解锁无限生成</div>
            <div className="upgrade-sub">无限文书 · PDF 无水印导出 · 历史存档 · 拒签风险分析</div>
          </div>
          <div className="upgrade-plans">
            <button
              className="btn btn-outline"
              onClick={() => handleUpgrade('monthly')}
              disabled={upgradingPlan === 'monthly'}
            >
              {upgradingPlan === 'monthly' ? '跳转中...' : '$19 CAD/月'}
            </button>
            <button
              className="btn btn-primary"
              onClick={() => handleUpgrade('yearly')}
              disabled={upgradingPlan === 'yearly'}
            >
              {upgradingPlan === 'yearly' ? '跳转中...' : '$149 CAD/年 省20%'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
