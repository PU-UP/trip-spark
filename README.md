# Trip Spark · 上海周末自驾推荐

以上海为出发点的本地周末自驾推荐 Web 应用。支持目的地管理、偏好输入与智能推荐，整合天气/路线 API（可配置）、小红书攻略链接与高德地图导航外链。

## 技术栈

- **Next.js 16** App Router
- **SQLite** + Drizzle ORM + better-sqlite3
- **Tailwind CSS** + shadcn/ui
- **zod** + react-hook-form

## 快速开始

```bash
# 安装依赖
npm install

# 复制环境变量模板
cp .env.example .env

# 导入示例数据库（推荐，含目的地与玩法攻略）
npm run db:import-example

# 启动开发服务器
npm run dev
```

浏览器打开 [http://localhost:3000](http://localhost:3000)

若不导入示例库，首次 `npm run dev` 也会自动建表，并在空库时从 `lib/db/destinations-content.ts` 写入种子数据（无 `destination_guides` 攻略表内容，需另行执行 `npm run db:guide`）。

## 数据库

| 路径 | 说明 | 是否提交 Git |
|------|------|--------------|
| `data/trip-spark.db` | 本地运行时数据库 | 否（已在 `.gitignore`） |
| `data/example/trip-spark.db` | 仓库附带的示例快照 | 是 |

### 导入示例数据

克隆仓库后执行：

```bash
npm run db:import-example
```

该命令将 `data/example/trip-spark.db` 复制为 `data/trip-spark.db`，覆盖本地已有库（含 WAL 附属文件）。

### 更新示例快照（维护者）

本地开发产生新数据、希望更新仓库中的示例库时：

```bash
npm run db:export-example
```

导出时会清除 `provider_cache` 与 `recommendation_logs`，仅保留目的地与攻略等内容表。提交 `data/example/trip-spark.db` 即可；**日常迭代的 `data/trip-spark.db` 不要提交**。

### 从 TypeScript 种子重建

不依赖示例库时，也可通过脚本维护内容：

| 命令 | 说明 |
|------|------|
| `npm run db:seed` | 空库时填充目的地种子 |
| `npm run db:content` | 增量同步封面/攻略链接/简介 |
| `npm run db:content -- --force` | 强制覆盖全部内容字段 |
| `npm run db:guide` | 同步玩法攻略到 `destination_guides` |
| `npm run db:covers` | 从 Wikimedia 解析封面图 |

内容源文件：`lib/db/destinations-content.ts`、`lib/db/destination-guides-content.ts`。

## 可用脚本

| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动开发服务器 |
| `npm run build` | 生产构建 |
| `npm run start` | 启动生产服务器 |
| `npm run db:import-example` | 从示例快照恢复本地库 |
| `npm run db:export-example` | 导出并清理示例快照（维护者） |
| `npm run db:push` | Drizzle schema 推送到 SQLite |
| `npm run xhs:synthesize -- 淀山湖` | 从 `content/xhs-sources/` 用 LLM 综合生成攻略 JSON |

## 环境变量

复制 `.env.example` 为 `.env`：

```env
AMAP_WEB_KEY=              # 高德 Web 服务 Key（路径规划，可选）
NEXT_PUBLIC_AMAP_WEB_KEY=  # 浏览器端地图（可选）
MINIMAX_API_KEY=           # 小红书攻略综合（xhs:synthesize，可选）
```

### API Key 申请

| 服务 | 用途 | 申请地址 |
|------|------|----------|
| 高德开放平台 | 驾车路线规划、交互地图 | https://console.amap.com/ |

- **天气**：默认使用 [Open-Meteo](https://open-meteo.com/)，**免费、无需 Key**
- 未配置高德 Key 时路线自动使用 **Mock Provider**，应用可正常运行
- 天气/路线 API 失败时自动降级，页面不中断

### 缓存策略

外部 API 响应缓存在 SQLite `provider_cache` 表（运行时生成，不纳入示例库）：

- 路线缓存 TTL：**30 分钟**
- 天气缓存 TTL：**1 小时**

## 功能

- **目的地管理** — 上海周边候选目的地，含封面图、标签、小红书链接
- **偏好推荐** — 驾车时长、兴趣、同行类型、预算、天气敏感度
- **推荐结果** — Top 5 打分、天气/路线、结构化玩法攻略、小红书来源链接、地图导航

## 项目结构

```
app/                  # Next.js 页面与 API Routes
components/           # UI 与业务组件
content/xhs-sources/  # 小红书笔记摘录（LLM 综合输入）
data/
  example/            # 示例数据库（提交）
  trip-spark.db       # 本地运行时库（忽略）
lib/
  db/                 # Schema、迁移、种子与内容脚本
  providers/          # 天气/路线 Provider 与缓存
  recommend/          # 推荐引擎
scripts/              # 维护脚本（db-example、xhs-synthesize）
```

## Provider 架构

```
lib/providers/
├── index.ts              # 工厂：Open-Meteo 天气 + Mock/高德路线
├── cache.ts              # SQLite 缓存包装器
├── amap/route.ts         # 高德驾车路径
├── open-meteo/weather.ts # 免费天气
└── mock/                 # API 失败或无 Key 时的降级实现
```
