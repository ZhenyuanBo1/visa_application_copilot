import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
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
    features: ['每月 3 次生成', '在线编辑', 'PDF 导出（有水印）'],
    missing: ['历史存档', '无水印 PDF', '拒签风险分析'],
    cta: '当前使用中',
    ctaDisabled: true,
  },
  {
    id: 'monthly',
    name: '专业版',
    price: '$19',
    per: 'CAD / 月',
    featured: true,
    features: ['无限次生成', 'PDF 无水印导出', '历史文书存档', '拒签风险分析', '优先客服'],
    missing: [],
    cta: '立即升级',
  },
  {
    id: 'yearly',
    name: '专业版年付',
    price: '$149',
    per: 'CAD / 年',
    note: '省 $79，相当于 $12.4/月',
    features: ['专业版全部功能', '赠送 2 个月', '年度账单更省心'],
    missing: [],
    cta: '选择年付',
  },
]

export default function Pricing() {
  const navigate = useNavigate()
  const { isLoggedIn } = useAuthStore()
  const [loading, setLoading] = useState(null)

  const handleSelect = async (planId) => {
    if (planId === 'free') return
    if (!isLoggedIn()) {
      toast('请先登录再订阅', { icon: '🔒' })
      navigate('/login?redirect=/pricing')
      return
    }
    setLoading(planId)
    try {
      const { data } = await paymentApi.createCheckout(planId)
      // Real redirect to Stripe Checkout
      window.location.href = data.url
    } catch (err) {
      toast.error('跳转失败，请重试')
      setLoading(null)
    }
  }

  return (
    <div className="page" style={{ paddingTop: 48 }}>
      <div style={{ textAlign: 'center', marginBottom: 36 }}>
        <h1 style={{ fontSize: 36, marginBottom: 10 }}>简单透明的定价</h1>
        <p style={{ color: 'var(--ink3)', fontSize: 15 }}>先免费试用，满意再付费</p>
      </div>

      <div className="pricing-grid">
        {PLANS.map(plan => (
          <div key={plan.id} className={`pricing-card ${plan.featured ? 'featured' : ''}`}>
            {plan.featured && <div className="featured-badge">最受欢迎</div>}
            <div className="plan-name">{plan.name}</div>
            <div className="plan-price">
              {plan.price}
              {plan.per && <span className="plan-per">{plan.per}</span>}
            </div>
            {plan.note && <div className="plan-note">{plan.note}</div>}
            <div className="plan-features">
              {plan.features.map(f => (
                <div key={f} className="plan-feat"><span className="feat-yes">✓</span>{f}</div>
              ))}
              {plan.missing.map(f => (
                <div key={f} className="plan-feat missing"><span className="feat-no">✕</span>{f}</div>
              ))}
            </div>
            <button
              className={`btn ${plan.featured ? 'btn-primary' : 'btn-outline'} plan-btn`}
              onClick={() => handleSelect(plan.id)}
              disabled={plan.ctaDisabled || loading === plan.id}
            >
              {loading === plan.id ? '跳转中...' : plan.cta}
            </button>
          </div>
        ))}
      </div>

      <div style={{ textAlign: 'center', marginTop: 32, fontSize: 13, color: 'var(--ink3)' }}>
        支持随时取消 · Stripe 安全支付 · 支持信用卡 / Visa / Mastercard
      </div>
    </div>
  )
}
