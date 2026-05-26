import { Link } from 'react-router-dom'
import './PaymentResult.css'

export default function PaymentCancel() {
  return (
    <div className="payment-result-page">
      <div className="payment-result-card card">
        <div className="result-icon cancel">×</div>
        <h1 className="result-title">支付已取消</h1>
        <p className="result-sub">
          您的支付已取消，账户未被收费。<br />
          随时可以回来升级专业版。
        </p>
        <div className="result-actions">
          <Link to="/pricing" className="btn btn-primary btn-lg">重新查看套餐</Link>
          <Link to="/generate" className="btn btn-ghost">继续免费使用</Link>
        </div>
      </div>
    </div>
  )
}
