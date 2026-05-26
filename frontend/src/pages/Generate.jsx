import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { generateApi } from '../api'
import { useAuthStore } from '../context/authStore'
import toast from 'react-hot-toast'
import './Generate.css'

const COUNTRIES = ['加拿大', '美国', '英国', '澳大利亚', '申根区（欧洲）', '其他']
const VISA_TYPES = ['访客/旅游签', '探亲签', '学生签', '工作签', '商务签']

const EMPTY = {
  destination_country: '',
  visa_type: '',
  full_name: '',
  nationality: '中国',
  current_residence: '中国',
  occupation: '',
  employer: '',
  monthly_income: '',
  assets: '',
  previous_refusals: false,
  refusal_details: '',
  purpose: '',
  depart_date: '',
  return_date: '',
  duration_days: '',
  cities: '',
  accommodation: '',
  sponsor: '本人自费',
  home_ties: '',
  extra_notes: '',
}

export default function Generate() {
  const navigate = useNavigate()
  const { isLoggedIn } = useAuthStore()
  const [step, setStep] = useState(1)
  const [form, setForm] = useState(EMPTY)
  const [loading, setLoading] = useState(false)

  const set = (field, val) => setForm((f) => ({ ...f, [field]: val }))

  const validateStep = (s) => {
    if (s === 1) {
      if (!form.destination_country) { toast.error('请选择目的地'); return false }
      if (!form.visa_type) { toast.error('请选择签证类型'); return false }
    }
    if (s === 2) {
      if (!form.full_name.trim()) { toast.error('请输入您的姓名'); return false }
      if (!form.occupation.trim()) { toast.error('请输入职业'); return false }
      if (!form.employer.trim()) { toast.error('请输入工作单位'); return false }
      if (!form.monthly_income.trim()) { toast.error('请输入月收入'); return false }
      if (!form.assets.trim()) { toast.error('请填写资产情况'); return false }
    }
    if (s === 3) {
      if (!form.purpose.trim()) { toast.error('请描述访问目的'); return false }
      if (!form.depart_date) { toast.error('请选择出发日期'); return false }
      if (!form.return_date) { toast.error('请选择返回日期'); return false }
      if (!form.cities.trim()) { toast.error('请输入计划前往的城市'); return false }
      if (!form.home_ties.trim()) { toast.error('请描述在国内的联系'); return false }
    }
    return true
  }

  const nextStep = () => {
    if (validateStep(step)) setStep((s) => s + 1)
  }

  const prevStep = () => setStep((s) => s - 1)

  const computeDays = () => {
    if (!form.depart_date || !form.return_date) return ''
    const d = Math.round((new Date(form.return_date) - new Date(form.depart_date)) / 86400000)
    return d > 0 ? d : ''
  }

  const handleSubmit = async () => {
    if (!validateStep(3)) return
    setLoading(true)
    const days = computeDays()
    const payload = { ...form, duration_days: days || form.duration_days || 0 }

    try {
      const { data } = await generateApi.letter(payload)
      sessionStorage.setItem(`doc_${data.doc_id}`, JSON.stringify(data.document))
      toast.success('申请信已生成！')
      navigate(`/output/${data.doc_id}`)
    } catch (err) {
      const detail = err.response?.data?.detail
      if (detail?.code === 'LIMIT_REACHED') {
        toast(detail.message, { icon: '🔒', duration: 5000 })
        navigate('/pricing')
      } else {
        toast.error(
          typeof detail === 'string' ? detail : '生成失败，请稍后重试'
        )
      }
    } finally {
      setLoading(false)
    }
  }

  const progressPct = ((step - 1) / 2) * 100

  return (
    <div className="gen-page">
      {/* Progress header */}
      <div className="gen-header">
        <div className="gen-header-inner">
          <div className="gen-steps-label">
            <span>步骤 {step} / 3</span>
            <span>{step === 1 ? '选择签证类型' : step === 2 ? '填写个人信息' : '行程详情'}</span>
          </div>
          <div className="gen-progress-bar">
            <div className="gen-progress-fill" style={{ width: `${progressPct + 33}%` }} />
          </div>
          <div className="gen-step-dots">
            {[1, 2, 3].map((n) => (
              <div key={n} className={`gen-dot ${step >= n ? 'done' : ''} ${step === n ? 'active' : ''}`}>
                {step > n ? '✓' : n}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="gen-body">
        {/* Step 1 */}
        {step === 1 && (
          <div className="gen-step">
            <h2 className="gen-title">您要申请哪个国家的签证？</h2>
            <p className="gen-subtitle">选择目的地和签证类型，我们将生成匹配的申请信格式</p>

            <div className="form-group">
              <label className="form-label">目的地国家 <span className="req">*</span></label>
              <div className="country-grid">
                {COUNTRIES.map((c) => (
                  <button
                    key={c}
                    className={`country-btn ${form.destination_country === c ? 'selected' : ''}`}
                    onClick={() => set('destination_country', c)}
                    type="button"
                  >
                    <span className="country-flag">
                      {c === '加拿大' ? '🇨🇦' : c === '美国' ? '🇺🇸' : c === '英国' ? '🇬🇧' : c === '澳大利亚' ? '🇦🇺' : c.includes('申根') ? '🇪🇺' : '🌍'}
                    </span>
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group" style={{ marginTop: 24 }}>
              <label className="form-label">签证类型 <span className="req">*</span></label>
              <div className="visa-type-grid">
                {VISA_TYPES.map((t) => (
                  <button
                    key={t}
                    className={`visa-type-btn ${form.visa_type === t ? 'selected' : ''}`}
                    onClick={() => set('visa_type', t)}
                    type="button"
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {!isLoggedIn() && (
              <div className="alert alert-info" style={{ marginTop: 24 }}>
                <span>ℹ️</span>
                <div>
                  未登录可免费生成 1 次。<Link to="/register">注册免费账号</Link>每月可生成 3 次，并保存历史文书。
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 2 */}
        {step === 2 && (
          <div className="gen-step">
            <h2 className="gen-title">您的个人信息</h2>
            <p className="gen-subtitle">这些信息将用于生成申请信，请如实填写</p>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">英文全名 <span className="req">*</span></label>
                <input
                  className="input"
                  placeholder="如：ZHANG SAN（与护照一致）"
                  value={form.full_name}
                  onChange={(e) => set('full_name', e.target.value)}
                />
                <p className="form-hint">请用英文大写，与护照姓名完全一致</p>
              </div>

              <div className="form-group">
                <label className="form-label">国籍</label>
                <input className="input" value={form.nationality} onChange={(e) => set('nationality', e.target.value)} />
              </div>

              <div className="form-group">
                <label className="form-label">现居国家/地区</label>
                <input className="input" value={form.current_residence} onChange={(e) => set('current_residence', e.target.value)} />
              </div>

              <div className="form-group">
                <label className="form-label">职业/职位 <span className="req">*</span></label>
                <input
                  className="input"
                  placeholder="如：软件工程师、会计、学生"
                  value={form.occupation}
                  onChange={(e) => set('occupation', e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">工作单位/学校 <span className="req">*</span></label>
                <input
                  className="input"
                  placeholder="如：北京XX科技有限公司"
                  value={form.employer}
                  onChange={(e) => set('employer', e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">月收入 <span className="req">*</span></label>
                <input
                  className="input"
                  placeholder="如：人民币20,000元 / CAD 3,000"
                  value={form.monthly_income}
                  onChange={(e) => set('monthly_income', e.target.value)}
                />
                <p className="form-hint">收入越高，财力证明越强，拒签率越低</p>
              </div>

              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label">资产情况 <span className="req">*</span></label>
                <input
                  className="input"
                  placeholder="如：银行存款约20万人民币，名下有一套住房"
                  value={form.assets}
                  onChange={(e) => set('assets', e.target.value)}
                />
                <p className="form-hint">包括存款、房产、股票等，证明您有足够资金且有理由回国</p>
              </div>

              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    checked={form.previous_refusals}
                    onChange={(e) => set('previous_refusals', e.target.checked)}
                    style={{ width: 16, height: 16, accentColor: 'var(--primary)' }}
                  />
                  曾被签证拒绝过
                </label>
              </div>

              {form.previous_refusals && (
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">被拒详情</label>
                  <textarea
                    className="textarea"
                    rows={3}
                    placeholder="请描述被拒的国家、时间和原因（如知道的话），AI 会帮您在申请信中说明改善情况"
                    value={form.refusal_details}
                    onChange={(e) => set('refusal_details', e.target.value)}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 3 */}
        {step === 3 && (
          <div className="gen-step">
            <h2 className="gen-title">行程详情</h2>
            <p className="gen-subtitle">签证官最看重访问目的和回国动力，请尽量详细</p>

            <div className="form-grid">
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label">访问目的 <span className="req">*</span></label>
                <textarea
                  className="textarea"
                  rows={4}
                  placeholder="请详细描述，如：探访在温哥华留学的女儿，参加其毕业典礼，顺便游览当地景点。计划与家人共度约2周时间。"
                  value={form.purpose}
                  onChange={(e) => set('purpose', e.target.value)}
                />
                <p className="form-hint">越具体越好，AI 会将此扩写为正式申请信格式</p>
              </div>

              <div className="form-group">
                <label className="form-label">出发日期 <span className="req">*</span></label>
                <input
                  type="date"
                  className="input"
                  value={form.depart_date}
                  onChange={(e) => set('depart_date', e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">返回日期 <span className="req">*</span></label>
                <input
                  type="date"
                  className="input"
                  value={form.return_date}
                  onChange={(e) => set('return_date', e.target.value)}
                />
              </div>

              {computeDays() > 0 && (
                <div style={{ gridColumn: '1 / -1' }}>
                  <span className="badge badge-blue">逗留 {computeDays()} 天</span>
                </div>
              )}

              <div className="form-group">
                <label className="form-label">计划前往的城市 <span className="req">*</span></label>
                <input
                  className="input"
                  placeholder="如：多伦多、温哥华、尼亚加拉瀑布"
                  value={form.cities}
                  onChange={(e) => set('cities', e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">住宿安排</label>
                <input
                  className="input"
                  placeholder="如：Holiday Inn Toronto / 女儿家 / Airbnb"
                  value={form.accommodation}
                  onChange={(e) => set('accommodation', e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">费用承担</label>
                <select className="select" value={form.sponsor} onChange={(e) => set('sponsor', e.target.value)}>
                  <option>本人自费</option>
                  <option>国内亲属资助</option>
                  <option>当地亲属邀请并资助</option>
                  <option>公司商务出差（公司承担）</option>
                </select>
              </div>

              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label">在国内的联系（回国动力）<span className="req">*</span></label>
                <textarea
                  className="textarea"
                  rows={4}
                  placeholder="这是签证官最关心的一项！例如：在北京有全职工作，还有配偶和两个子女，家中年迈父母需要照顾，名下有一套房产。这些都是您必须回国的理由。"
                  value={form.home_ties}
                  onChange={(e) => set('home_ties', e.target.value)}
                />
                <p className="form-hint">写得越充分，AI 的风险评估越准确，申请信说服力越强</p>
              </div>

              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label">补充说明（选填）</label>
                <textarea
                  className="textarea"
                  rows={3}
                  placeholder="任何您觉得对申请有利的补充信息，如曾多次成功出入境、持有其他国家签证等"
                  value={form.extra_notes}
                  onChange={(e) => set('extra_notes', e.target.value)}
                />
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="gen-nav">
          {step > 1 ? (
            <button className="btn btn-ghost" onClick={prevStep}>← 上一步</button>
          ) : (
            <Link to="/" className="btn btn-ghost">← 返回首页</Link>
          )}

          {step < 3 ? (
            <button className="btn btn-primary" onClick={nextStep}>
              下一步 →
            </button>
          ) : (
            <button
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner spinner-sm" style={{ borderColor: 'rgba(255,255,255,0.3)', borderTopColor: 'white' }} />
                  AI 生成中…
                </>
              ) : (
                '生成申请信 ✨'
              )}
            </button>
          )}
        </div>

        {loading && (
          <div className="gen-loading-banner">
            <div className="spinner" />
            <div>
              <p style={{ fontWeight: 600, color: 'var(--ink)' }}>AI 正在为您生成申请信…</p>
              <p style={{ fontSize: 13, color: 'var(--ink3)', marginTop: 4 }}>
                通常需要 10-20 秒，请稍候
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
