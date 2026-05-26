import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { paymentApi } from '../api'
import { useAuthStore } from '../context/authStore'
import toast from 'react-hot-toast'
import './Pricing.css'

const PLANS = [
  {
    id: 'free',
    name: '免费版',
    price: '$0',
    per: '',
    desc: '先体验，满意再升级',
    features: [
      { text: '每月 3 次生成', ok: true },
      { text: '在线编辑', ok: true },
      { text: '材料清单', ok: true },
      { text: '无水印 PDF 导出', ok: false },
      { text: '历史文书存档', ok: false },
      { text: '拒签风险分析', ok: false },
    ],
    cta: '当前使用',
    ctaDisabled: true,
  },
  {
    id: 'monthly',
    name: '专业版',
    price: '$19',
    per: 'CAD / 月',
    desc: '最受欢迎，按月灵活付费',
    featured: true,
    badge: '最受欢迎',
    features: [
      { text: '无限次生成', ok: true },
      { text: '在线编辑', ok: true },
      { text: '材料清单', ok: true },
      { text: '无水印 PDF 导出', ok: true },
      { text: '历史文书存档（50份）', ok: true },
      { text: '拒签风险分析', ok: true },
    ],
    cta: '立即升级',
  },
  {
    id: 'yearly',
    name: '专业版年付',
    price: '$149',
    per: 'CAD / 年',
    desc: '相当于 $12.4/月，省 $79',
    note: '🎁 省 $79，赠送 2 个月',
    features: [
      { text: '专业版全部功能', ok: true },
      { text: '无限次生成', ok: true },
      { text: '无水印 PDF 导出', ok: true },
      { text: '历史文书存档（100份）', ok: true },
      { text: '拒签风险分析', ok: true },
      { text: '优先邮件客服', ok: true },
    ],
    cta: '选择年付',
  },
]

const FAQ = [
  {
    q: '生成的申请信可以直接提交吗？',
    a: '可以，但建议您仔细审阅内容，确保所有信息准确无误后再提交。AI 生成的是专业格式的草稿，您需要根据实际情况微调。',
  },
  {
    q: '付款后如何取消订阅？',
    a: '您可以随时在"账单管理"中取消订阅，取消后当期已付费用不退还，但可继续使用至账期结束。',
  },
  {
    q: '免费版和专业版的区别是什么？',
    a: '免费版每月限3次生成，无历史存档，PDF 导出有水印。专业版无限生成，完整 PDF 导出，50份历史存档，拒签风险分析。',
  },
  {
    q: '支持哪些支付方式？',
    a: '通过 Stripe 支持 Visa、Mastercard、American Express 等主流信用卡，安全加密处理。',
  },
]

export default function Pricing() {
  const navigate = useNavigate()
  const { isLoggedIn, isPro } = useAuthStore()
  const [loading, setLoading] = useState(null)
  const [openFaq, setOpenFaq] = useState(null)

  const handleSelect = async (planId) => {
    if (planId === 'free') return
    if (!isLoggedIn()) {
      toast('请先登录再订阅', { icon: '🔒' })
      navigate('/login?redirect=/pricing')
      return
    }
    if (isPro()) {
      toast('您已是专业版用户', { icon: '✓' })
      return
    }
    setLoading(planId)
    try {
      const { data } = await paymentApi.createCheckout(planId)
      window.location.href = data.url
    } catch (err) {
      toast.error('跳转失败，请重试')
      setLoading(null)
    }
  }

  return (
    <div className="pricing-page">
      <div className="pricing-hero">
        <div className="container">
          <h1 className="pricing-h1">简单透明的定价</h1>
          <p className="pricing-sub">先免费试用 3 次，满意再升级专业版</p>
        </div>
      </div>

      <div className="container" style={{ paddingBottom: 80 }}>
        <div className="pricing-grid">
          {PLANS.map((plan) => (
            <div key={plan.id} className={`pricing-card ${plan.featured ? 'featured' : ''}`}>
              {plan.badge && <div className="plan-badge">{plan.badge}</div>}
              <div className="plan-name">{plan.name}</div>
              <div className="plan-price-row">
                <span className="plan-price">{plan.price}</span>
                {plan.per && <span className="plan-per">{plan.per}</span>}
              </div>
              {plan.note && <div className="plan-note">{plan.note}</div>}
              <p className="plan-desc">{plan.desc}</p>
              <div className="plan-features">
                {plan.features.map((f, i) => (
                  <div key={i} className={`plan-feat ${f.ok ? '' : 'missing'}`}>
                    <span className={f.ok ? 'feat-yes' : 'feat-no'}>{f.ok ? '✓' : '✕'}</span>
                    {f.text}
                  </div>
                ))}
              </div>
              <button
                className={`btn ${plan.featured ? 'btn-primary' : 'btn-outline'} btn-full plan-btn`}
                onClick={() => handleSelect(plan.id)}
                disabled={plan.ctaDisabled || loading === plan.id || (plan.id !== 'free' && isPro())}
              >
                {loading === plan.id ? (
                  <><span className="spinner spinner-sm" style={{ borderTopColor: plan.featured ? 'white' : 'var(--primary)' }} />跳转中…</>
                ) : (
                  plan.id !== 'free' && isPro() ? '✓ 当前套餐' : plan.cta
                )}
              </button>
            </div>
          ))}
        </div>

        <p className="pricing-guarantee">
          🔒 Stripe 安全加密支付 · 支持 Visa / Mastercard · 随时取消
        </p>

        {/* FAQ */}
        <div className="faq-section">
          <h2 className="section-title" style={{ marginBottom: 32 }}>常见问题</h2>
          <div className="faq-list">
            {FAQ.map((item, i) => (
              <div key={i} className={`faq-item ${openFaq === i ? 'open' : ''}`}>
                <button
                  className="faq-q"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                >
                  {item.q}
                  <span className="faq-chevron">{openFaq === i ? '▲' : '▼'}</span>
                </button>
                {openFaq === i && <div className="faq-a">{item.a}</div>}
              </div>
            ))}
          </div>
        </div>

        <div style={{ textAlign: 'center', marginTop: 48 }}>
          <p style={{ color: 'var(--ink3)', marginBottom: 16 }}>还没试过？先免费体验</p>
          <Link to="/generate" className="btn btn-primary btn-lg">免费生成申请信 →</Link>
        </div>
      </div>
    </div>
  )
}
