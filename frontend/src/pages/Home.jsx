import { Link } from 'react-router-dom'
import './Home.css'

const STEPS = [
  {
    num: '01',
    title: '填写信息',
    desc: '回答关于您的职业、收入、行程的几个问题，约5分钟完成。',
    icon: '📝',
  },
  {
    num: '02',
    title: 'AI 生成',
    desc: '系统自动生成专业英文申请信、风险分析和材料清单。',
    icon: '✨',
  },
  {
    num: '03',
    title: '审核提交',
    desc: '在线编辑微调，下载 PDF，直接提交给使领馆。',
    icon: '📄',
  },
]

const FEATURES = [
  { icon: '🛡️', title: '拒签风险分析', desc: '自动识别申请弱点，给出具体改进建议，降低被拒风险。' },
  { icon: '📋', title: '材料清单', desc: '根据您的签证类型和目的地，生成个性化的材料准备清单。' },
  { icon: '✏️', title: '在线编辑', desc: '生成的文书可直接在网页编辑，所见即所得，随时调整。' },
  { icon: '🌐', title: '中英双语', desc: '同时提供英文正式版和中文参考版，方便审核内容是否准确。' },
  { icon: '📥', title: 'PDF 导出', desc: '专业版支持无水印 PDF 导出，格式标准，可直接打印提交。' },
  { icon: '🗂️', title: '历史存档', desc: '所有文书自动保存，随时查看和重用之前生成的申请信。' },
]

const COUNTRIES = [
  { flag: '🇨🇦', name: '加拿大', types: ['访客签', 'Express Entry', '学签'] },
  { flag: '🇺🇸', name: '美国', types: ['B1/B2', 'F1 学签', 'H1B'] },
  { flag: '🇬🇧', name: '英国', types: ['访客签', '学生签', '工作签'] },
  { flag: '🇦🇺', name: '澳大利亚', types: ['游客签', '学生签'] },
  { flag: '🇪🇺', name: '申根区', types: ['旅游签', '商务签'] },
]

const TESTIMONIALS = [
  {
    name: '王女士',
    location: '北京 → 加拿大温哥华',
    text: '第一次申请加拿大访客签，不知道申请信怎么写。用 VisaCopilot 10分钟就生成了一份很专业的信，连材料清单都帮我列好了，最后顺利拿签！',
    visa: '✓ 加拿大访客签',
  },
  {
    name: '李先生',
    location: '上海 → 美国纽约',
    text: '风险分析这个功能太实用了，它发现我的银行流水偏少，提醒我补充了存款证明，感觉这个细节很可能帮我避免了被拒。',
    visa: '✓ 美国 B2 签证',
  },
  {
    name: '张同学',
    location: '成都 → 英国伦敦',
    text: '英文申请信写起来很头疼，AI 写的比我自己写的专业多了，而且中文版可以帮我确认内容没有偏差。推荐给了好几个朋友。',
    visa: '✓ 英国访客签',
  },
]

export default function Home() {
  return (
    <div className="home">
      {/* Hero */}
      <section className="hero">
        <div className="container">
          <div className="hero-inner">
            <div className="hero-badge">
              <span className="hero-badge-dot" />
              已帮助 5,000+ 用户成功申请签证
            </div>
            <h1 className="hero-h1">
              签证申请信<br />
              <span className="hero-gradient">10分钟生成</span>
            </h1>
            <p className="hero-sub">
              AI 精准生成符合签证官期望的专业英文申请信<br />
              内置<strong>拒签风险分析</strong>·<strong>材料清单</strong>·<strong>中英双语</strong>
            </p>
            <div className="hero-actions">
              <Link to="/generate" className="btn btn-primary btn-lg hero-cta">
                免费开始生成
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </Link>
              <Link to="/pricing" className="btn btn-ghost btn-lg">查看价格</Link>
            </div>
            <div className="hero-countries">
              {COUNTRIES.map((c) => (
                <span key={c.name} className="country-chip">
                  {c.flag} {c.name}
                </span>
              ))}
            </div>
          </div>

          <div className="hero-preview">
            <div className="preview-card">
              <div className="preview-header">
                <div className="preview-dots">
                  <span /><span /><span />
                </div>
                <span className="preview-title">签证申请信已生成</span>
                <span className="badge badge-green">低风险</span>
              </div>
              <div className="preview-body">
                <p className="preview-line" />
                <p className="preview-line short" />
                <p className="preview-line" />
                <p className="preview-line" style={{ width: '85%' }} />
                <p className="preview-line short" style={{ width: '70%' }} />
              </div>
              <div className="preview-checklist">
                {['护照（有效期6个月以上）', '银行流水（近3个月）', '在职证明'].map((item) => (
                  <div key={item} className="preview-check">
                    <span className="preview-check-icon">✓</span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="section">
        <div className="container">
          <h2 className="section-title">三步搞定签证申请信</h2>
          <p className="section-sub">整个流程不超过10分钟，告别不知道怎么写的烦恼</p>
          <div className="steps">
            {STEPS.map((step, i) => (
              <div key={step.num} className="step-card">
                <div className="step-num">{step.num}</div>
                <div className="step-icon">{step.icon}</div>
                <h3 className="step-title">{step.title}</h3>
                <p className="step-desc">{step.desc}</p>
                {i < STEPS.length - 1 && <div className="step-arrow">→</div>}
              </div>
            ))}
          </div>
          <div style={{ textAlign: 'center', marginTop: 40 }}>
            <Link to="/generate" className="btn btn-primary btn-lg">立即免费试用</Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="section section-alt">
        <div className="container">
          <h2 className="section-title">专业功能，帮你把签</h2>
          <p className="section-sub">从撰写到材料准备，全流程覆盖</p>
          <div className="features-grid">
            {FEATURES.map((f) => (
              <div key={f.title} className="feature-card">
                <div className="feature-icon">{f.icon}</div>
                <h3 className="feature-title">{f.title}</h3>
                <p className="feature-desc">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="section">
        <div className="container">
          <h2 className="section-title">用户真实反馈</h2>
          <p className="section-sub">来自各国签证申请成功用户的分享</p>
          <div className="testimonials">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="testimonial-card card">
                <p className="testimonial-text">"{t.text}"</p>
                <div className="testimonial-footer">
                  <div>
                    <div className="testimonial-name">{t.name}</div>
                    <div className="testimonial-location">{t.location}</div>
                  </div>
                  <span className="badge badge-green" style={{ fontSize: 11 }}>{t.visa}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="section cta-section">
        <div className="container">
          <div className="cta-box">
            <h2 className="cta-title">免费试用，3次无需注册</h2>
            <p className="cta-sub">立即生成您的第一份专业签证申请信</p>
            <Link to="/generate" className="btn btn-primary btn-lg">
              开始生成申请信 →
            </Link>
            <p style={{ marginTop: 16, fontSize: 13, color: 'rgba(255,255,255,0.7)' }}>
              无需信用卡 · 注册后免费使用3次
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
