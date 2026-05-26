import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { paymentApi } from '../api'
import { useAuthStore } from '../context/authStore'
import toast from 'react-hot-toast'
import './Output.css'

const RISK = {
  low:    { label: '低风险', icon: '✓', cls: 'risk-low',    color: 'var(--green)' },
  medium: { label: '中等风险', icon: '⚠', cls: 'risk-medium', color: 'var(--amber)' },
  high:   { label: '高风险', icon: '✕', cls: 'risk-high',   color: 'var(--red)' },
}

export default function Output() {
  const { docId } = useParams()
  const navigate = useNavigate()
  const { isLoggedIn, isPro } = useAuthStore()
  const [doc, setDoc] = useState(null)
  const [lang, setLang] = useState('en')
  const [checked, setChecked] = useState({})
  const [upgrading, setUpgrading] = useState(null)
  const [copied, setCopied] = useState(false)
  const editorRef = useRef(null)

  useEffect(() => {
    const raw = sessionStorage.getItem(`doc_${docId}`)
    if (raw) {
      setDoc(JSON.parse(raw))
    } else {
      toast.error('文书未找到，请重新生成')
      navigate('/generate')
    }
  }, [docId])

  const handleCopy = async () => {
    const text = lang === 'en' ? doc.letter_en : doc.letter_zh
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      toast.success('已复制到剪贴板')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('复制失败，请手动选择文字')
    }
  }

  const handleExportPDF = async () => {
    if (!isPro()) {
      handleUpgrade('monthly')
      return
    }
    // Print the letter content as a simple print dialog
    const content = editorRef.current?.innerText || (lang === 'en' ? doc.letter_en : doc.letter_zh)
    const win = window.open('', '_blank')
    win.document.write(`
      <html><head><title>Visa Application Letter</title>
      <style>
        body { font-family: 'Times New Roman', serif; font-size: 12pt; line-height: 1.8; margin: 2.5cm; color: #000; }
        p { margin: 0 0 12pt 0; }
        @media print { @page { margin: 2.5cm; } }
      </style></head><body>
      ${content.split('\n').map(l => `<p>${l || '&nbsp;'}</p>`).join('')}
      </body></html>`)
    win.document.close()
    win.focus()
    win.print()
    win.close()
  }

  const handleUpgrade = async (plan) => {
    if (!isLoggedIn()) {
      toast('请先登录再升级', { icon: '🔒' })
      navigate('/login?redirect=/pricing')
      return
    }
    setUpgrading(plan)
    try {
      const { data } = await paymentApi.createCheckout(plan)
      window.location.href = data.url
    } catch {
      toast.error('跳转支付失败，请重试')
      setUpgrading(null)
    }
  }

  const toggleCheck = (i) => setChecked((c) => ({ ...c, [i]: !c[i] }))

  if (!doc) {
    return (
      <div className="page" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <div className="spinner" />
      </div>
    )
  }

  const risk = RISK[doc.risk_level] || RISK.low
  const letter = lang === 'en' ? doc.letter_en : doc.letter_zh

  return (
    <div className="output-page">
      {/* Top bar */}
      <div className="output-topbar">
        <div className="output-topbar-inner">
          <div>
            <h1 className="output-title">签证申请信已生成</h1>
            <p className="output-meta">
              {doc.destination_country} · {doc.visa_type}
              {doc.applicant_name && ` · ${doc.applicant_name}`}
            </p>
          </div>
          <div className="output-actions">
            <button className="btn btn-ghost btn-sm" onClick={handleCopy}>
              {copied ? '✓ 已复制' : '复制文字'}
            </button>
            <button className="btn btn-outline btn-sm" onClick={() => navigate('/generate')}>
              重新生成
            </button>
            <button
              className="btn btn-primary btn-sm"
              onClick={handleExportPDF}
            >
              {isPro() ? '导出 PDF' : '🔒 导出 PDF'}
            </button>
          </div>
        </div>
      </div>

      <div className="output-body">
        {/* Risk assessment */}
        <div className={`risk-card ${risk.cls}`}>
          <div className="risk-icon-wrap">
            <span className="risk-main-icon" style={{ color: risk.color }}>{risk.icon}</span>
          </div>
          <div className="risk-content">
            <div className="risk-label">拒签风险评估：<strong style={{ color: risk.color }}>{risk.label}</strong></div>
            {doc.risk_reasons?.length > 0 && (
              <div className="risk-reasons">
                {doc.risk_reasons.map((r, i) => (
                  <span key={i} className="risk-tag">{r}</span>
                ))}
              </div>
            )}
            {doc.risk_suggestions?.length > 0 && (
              <div className="risk-suggestions">
                <span className="risk-suggest-label">改进建议：</span>
                {doc.risk_suggestions.map((s, i) => (
                  <span key={i}>{s}{i < doc.risk_suggestions.length - 1 ? ' · ' : ''}</span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Strengths */}
        {doc.key_strengths?.length > 0 && (
          <div className="strengths">
            <span className="strengths-label">申请优势：</span>
            {doc.key_strengths.map((s, i) => (
              <span key={i} className="badge badge-green" style={{ fontSize: 12 }}>{s}</span>
            ))}
          </div>
        )}

        {/* Letter */}
        <div className="letter-section">
          <div className="lang-tabs">
            <button
              className={`lang-tab ${lang === 'en' ? 'active' : ''}`}
              onClick={() => setLang('en')}
            >
              英文版（提交用）
            </button>
            <button
              className={`lang-tab ${lang === 'zh' ? 'active' : ''}`}
              onClick={() => setLang('zh')}
            >
              中文版（参考用）
            </button>
          </div>

          <div
            ref={editorRef}
            className="letter-editor"
            contentEditable
            suppressContentEditableWarning
            dangerouslySetInnerHTML={{ __html: letter?.replace(/\n/g, '<br/>') || '' }}
          />
          <p className="edit-hint">✎ 点击文书内容即可直接编辑修改</p>
        </div>

        {/* Checklist */}
        {doc.checklist?.length > 0 && (
          <div className="checklist-section">
            <h3 className="checklist-title">
              📋 材料清单
              <span className="checklist-subtitle">
                {Object.values(checked).filter(Boolean).length} / {doc.checklist.length} 已准备
              </span>
            </h3>
            <div className="checklist-items">
              {doc.checklist.map((item, i) => (
                <div
                  key={i}
                  className={`checklist-item ${checked[i] ? 'checked' : ''}`}
                  onClick={() => toggleCheck(i)}
                >
                  <div className={`check-box ${checked[i] ? 'checked' : ''}`}>
                    {checked[i] ? '✓' : ''}
                  </div>
                  <div className="check-body">
                    <div className="check-name">{item.item}</div>
                    <div className="check-meta">
                      <span className={`badge ${item.required ? 'badge-red' : 'badge-gray'}`} style={{ fontSize: 11 }}>
                        {item.required ? '必须' : '建议'}
                      </span>
                      <span className="check-note">{item.note}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Upgrade CTA */}
        {!isPro() && (
          <div className="upgrade-section">
            <div className="upgrade-content">
              <div className="upgrade-left">
                <div className="upgrade-icon">⚡</div>
                <div>
                  <div className="upgrade-title">升级专业版</div>
                  <div className="upgrade-sub">无限生成 · PDF 无水印导出 · 历史存档 · 优先客服</div>
                </div>
              </div>
              <div className="upgrade-plans">
                <button
                  className="btn btn-outline"
                  onClick={() => handleUpgrade('monthly')}
                  disabled={upgrading === 'monthly'}
                >
                  {upgrading === 'monthly' ? <><span className="spinner spinner-sm" />跳转中</> : '$19 CAD/月'}
                </button>
                <button
                  className="btn btn-primary"
                  onClick={() => handleUpgrade('yearly')}
                  disabled={upgrading === 'yearly'}
                >
                  {upgrading === 'yearly' ? <><span className="spinner spinner-sm" style={{ borderTopColor: '#fff' }} />跳转中</> : '$149 CAD/年 省20%'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
