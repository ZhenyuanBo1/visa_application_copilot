import { useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { authApi } from '../api'
import { useAuthStore } from '../context/authStore'
import './PaymentResult.css'

export default function PaymentSuccess() {
  const [params] = useSearchParams()
  const { updateUser } = useAuthStore()

  useEffect(() => {
    // Refresh user profile to pick up is_pro flag set by webhook
    const timer = setTimeout(() => {
      authApi.me()
        .then(({ data }) => updateUser(data))
        .catch(() => {})
    }, 2000)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="payment-result-page">
      <div className="payment-result-card card">
        <div className="result-icon success">✓</div>
        <h1 className="result-title">支付成功！</h1>
        <p className="result-sub">
          欢迎加入 VisaCopilot 专业版！<br />
          您现在可以无限生成签证申请信，导出无水印 PDF。
        </p>
        {params.get('plan') === 'dev_mock' && (
          <div className="alert alert-info" style={{ marginBottom: 24, textAlign: 'left', fontSize: 13 }}>
            演示模式：未配置 Stripe。在生产环境中，真实付款完成后账户会自动升级。
          </div>
        )}
        <div className="result-actions">
          <Link to="/generate" className="btn btn-primary btn-lg">开始生成文书 →</Link>
          <Link to="/dashboard" className="btn btn-ghost">查看我的文书</Link>
        </div>
      </div>
    </div>
  )
}
