# VisaCopilot — AI 签证申请信生成平台

全栈 SaaS 产品 · React + Python FastAPI + Stripe + Claude AI

---

## 快速启动（本地开发）

### 1. 启动后端

```bash
cd backend

# 安装依赖
pip3 install -r requirements.txt

# .env 已有默认配置（无需额外操作即可运行 dev 模式）
# 如需 AI 生成和 Stripe 支付，填写 .env 中的 key

# 启动服务
python3 -m uvicorn main:app --reload --port 8000
```

后端运行于: http://localhost:8000  
API 文档: http://localhost:8000/docs

### 2. 启动前端

```bash
cd frontend

# 安装依赖
npm install

# 启动开发服务器（自动代理 /api 到 :8000）
npm run dev
```

前端运行于: http://localhost:5173

---

## Dev 模式说明

**不配置任何 API key 也能完整运行：**

| 功能 | Dev 模式行为 |
|------|------------|
| 签证申请信生成 | 返回个性化 mock 文书（正确格式） |
| Stripe 支付 | 跳转到 `/payment/success`（模拟成功） |
| 用户认证 | 完全正常（JWT，内存存储） |

---

## 配置 API Keys（生产/真实功能）

### Anthropic Claude（AI 生成）

1. 访问 https://console.anthropic.com
2. 创建 API key
3. 在 `backend/.env` 填入: `ANTHROPIC_API_KEY=sk-ant-...`

### Stripe（真实支付）

**Step 1 — 获取 keys**
1. 访问 https://dashboard.stripe.com/apikeys
2. 复制 Secret key → `STRIPE_SECRET_KEY=sk_test_...`

**Step 2 — 创建产品和价格**
1. Stripe Dashboard → 产品 → 创建产品
2. 创建 "VisaCopilot Pro Monthly" — $19 CAD 按月计费
3. 复制 Price ID → `STRIPE_PRICE_ID_MONTHLY=price_...`
4. 创建 "VisaCopilot Pro Yearly" — $149 CAD 按年计费 → `STRIPE_PRICE_ID_YEARLY`

**Step 3 — 本地 Webhook（接收支付完成事件）**
```bash
# 安装 Stripe CLI
brew install stripe/stripe-cli/stripe

# 登录
stripe login

# 转发 webhook 到本地
stripe listen --forward-to localhost:8000/api/payment/webhook
# 复制输出的 whsec_... → STRIPE_WEBHOOK_SECRET
```

**Step 4 — 测试支付**
- 注册账号 → 前往定价页 → 点击"立即升级"
- 使用测试卡号: `4242 4242 4242 4242`，任意未来日期，任意 CVC

---

## 技术栈

```
backend/
├── main.py              # FastAPI 应用入口，CORS，限流
├── config.py            # 环境变量配置（pydantic-settings）
├── auth_utils.py        # JWT 认证，用户存储
├── requirements.txt
└── routers/
    ├── auth.py          # POST /api/auth/register|login, GET /me
    ├── generate.py      # POST /api/generate/letter → Claude API
    ├── payment.py       # Stripe Checkout, Webhook, Portal
    └── documents.py     # GET /api/documents/

frontend/
├── src/
│   ├── App.jsx          # 路由配置
│   ├── api.js           # Axios 客户端，JWT 拦截器
│   ├── context/
│   │   └── authStore.js # Zustand 全局状态，持久化
│   ├── components/
│   │   ├── Layout.jsx   # 响应式导航，移动端抽屉菜单
│   │   └── ProtectedRoute.jsx
│   └── pages/
│       ├── Home.jsx     # 落地页：Hero, 流程, 功能, 评价
│       ├── Generate.jsx # 3步表单向导（签证类型→个人→行程）
│       ├── Output.jsx   # 文书展示，风险分析，材料清单，编辑
│       ├── Pricing.jsx  # 定价页，Stripe 跳转，FAQ
│       ├── Dashboard.jsx # 用户文书历史，账单管理
│       ├── Login.jsx / Register.jsx
│       └── PaymentSuccess/Cancel.jsx
```

---

## 生产部署

### 后端 (Render / Railway / Fly.io)

```bash
# 构建命令
pip install -r requirements.txt

# 启动命令
uvicorn main:app --host 0.0.0.0 --port $PORT

# 环境变量（在平台后台配置）
ANTHROPIC_API_KEY=sk-ant-...
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_ID_MONTHLY=price_...
STRIPE_PRICE_ID_YEARLY=price_...
SECRET_KEY=<随机32位字符串>
FRONTEND_URL=https://your-domain.com
ALLOWED_ORIGINS=["https://your-domain.com"]
```

### 前端 (Vercel)

```bash
cd frontend
npm run build
# 将 dist/ 部署到 Vercel

# 环境变量
VITE_API_URL=https://your-backend.render.com
```

### 升级数据库（生产必须）

当前使用内存存储（重启后数据丢失）。生产环境替换为 Supabase：

```bash
pip install supabase
```

在 `auth_utils.py` 中将 `_users` dict 替换为 Supabase 表操作。

---

## API 参考

| Method | Endpoint | Auth | 说明 |
|--------|----------|------|------|
| POST | /api/auth/register | No | 注册 |
| POST | /api/auth/login | No | 登录，获取 JWT |
| GET | /api/auth/me | Yes | 当前用户信息 |
| POST | /api/generate/letter | Optional | 生成签证申请信 |
| POST | /api/payment/create-checkout-session | Yes | 创建 Stripe 支付会话 |
| POST | /api/payment/webhook | Stripe | 接收支付事件 |
| POST | /api/payment/create-portal-session | Yes | 账单管理门户 |
| GET | /api/payment/status | Yes | 订阅状态 |
| GET | /api/documents/ | Yes | 文书列表 |
| GET | /api/documents/{id} | Yes | 获取单个文书 |
