# 海斗速查

英雄联盟 **海克斯大乱斗**（ARAM Mayhem）中文辅助网页。

- 中文名 / 称号 / 外号 / 全拼 / 首字母 / 英文名搜索
- 英雄页：OP.GG 全球 T 级与排名 + 国服 101 胜率 / 选取率 / 排名
- 海克斯强化排行：按白银 / 黄金 / 棱彩筛选，默认复刻 OP.GG 推荐顺序
- 国服出装、技能加点、OP.GG 常见召唤师技能
- 手机 / 电脑响应式，可安装为 PWA；零安装、无广告、无登录

> 非官方工具，与 Riot Games / 腾讯 / OP.GG 无关。数据仅供参考。

## 技术栈

- React 19 + TypeScript + Vite
- 原生 CSS（Hextech 暗色设计 token）
- `vite-plugin-singlefile`：构建为单个 `index.html`，方便网吧/静态托管和离线缓存
- 无后端：浏览器直连 OP.GG、腾讯 101、Data Dragon 的公开接口
- 构建期脚本：Data Dragon 英雄名 / 物品名、拼音索引、OP.GG 召唤师技能快照

## 本地开发

```bash
npm install
npm run dev
```

打开 `http://localhost:5173`。

## 构建

```bash
npm run build
```

产物在 `dist/`，只有一个 `index.html`（JS/CSS 已内联）加 `data/`、`icons/`、`manifest.webmanifest`、`sw.js`。

预览：

```bash
npm run preview
```

## 数据更新

大部分数据是浏览器实时拉取的，不需要构建：

- OP.GG 梯队：每次打开首页拉取，缓存 10 分钟
- 英雄强化：打开英雄页拉取，缓存 10 分钟
- 国服 101：缓存 6 小时（含离线紧凑缓存）
- Data Dragon 英雄/物品：随版本

构建期数据（换补丁或新增外号后重跑）：

```bash
npm run build:names    # DDragon zh_CN + data/aliases.csv + 拼音 → public/data/names.json
npm run build:items    # DDragon item.json → public/data/items.json
npm run fetch:spells   # OP.GG build 页 → public/data/spells.json（约 5–10 分钟，1 req/s，可断点续跑）
npm run build:fallback # OP.GG 梯队快照 → public/data/opgg-tiers-fallback.json
npm run build:data     # 以上四个
```

外号表在 `data/aliases.csv`，一行一个别名：

```csv
champion_id,alias,kind,weight
157,快乐风男,nickname,30
```

`kind` 可用 `nickname` / `abbreviation` / `typo`；`weight` 影响同名排序。官方名、称号、拼音、首字母、英文名会自动生成，不需要手写。

## 部署

### GitHub Pages（推荐首发）

1. 推到 GitHub 仓库的 `main` 分支。
2. 仓库 Settings → Pages → Source 选 **GitHub Actions**。
3. `.github/workflows/deploy.yml` 会自动构建并发布。
4. 地址形如 `https://<user>.github.io/<repo>/`。

注意：

- **公开仓库免费**；私有仓库要 GitHub Pro 才能开 Pages（而且 Pages 站点本身仍是公开的）。
- 本项目没有密钥，公开源码一般没问题；如果不想公开源码，可以用“私有源仓库 + Actions 推送到公开部署仓库”。
- GitHub Pages 自动提供 HTTPS，PWA / 离线缓存可以直接用。
- 站点只负责托管 86KB 左右的单文件外壳；OP.GG / 国服数据是浏览器直连接口拉的，托管在哪不影响数据新鲜度。

`vite.config.ts` 的 `base: './'` 已适配子路径。

### 腾讯云 COS / 阿里云 OSS（国内更快，但通常要域名 + 备案）

> 2024 年之后新建的 COS/OSS 桶，默认域名通常不允许直接预览 HTML（会变成下载或 403）。要正常做静态网站和 HTTPS/PWA，一般需要绑定**自定义域名 + 证书**；中国大陆节点还需要**域名备案**。如果你的账号/域名已经齐了，COS 国内速度确实更快；否则不建议为了这个工具单独走备案。

如果已有备案域名/云账号：

- 腾讯云 COS：开启静态网站，默认首页 `index.html`，绑定自定义域名和证书，开启强制 HTTPS
- 阿里云 OSS：静态网站托管，默认首页 `index.html`，绑定自定义域名
- 确保 `.webmanifest` 返回 `application/manifest+json`（可选）
- `index.html` 建议 `Cache-Control: no-cache`，`data/*.json` 短缓存，`icons/*` 长缓存
- 用短链/二维码分发给朋友

### 免费镜像备选

- **Cloudflare Pages**：免费、HTTPS、无需备案、可接 GitHub；国内速度因地区而异（实测比 GitHub Pages 慢）。
- **Vercel / Netlify**：免费 HTTPS，但国内可达性不稳定。
- 不建议 Gitee Pages 作为主站（实名/审核/限制较多）。

## 目录

```
src/
  data/        OP.GG、腾讯 101、Data Dragon 适配层与缓存
  search/      中文/外号/拼音匹配
  components/  UI 组件
  pages/       首页 / 英雄页 / 说明
  styles/      设计 token 与全局样式
scripts/       构建期数据脚本
data/          人工维护的外号表
public/data/   生成的数据快照
docs/          方案文档
```

## 边界

- v1 不做三选一点选器、不做 LCU 自动识别、不做 OCR / 游戏内浮层 / 注入 / 自动应用。
- OP.GG 接口未公开，可能变化；页面有缓存与降级，但公开分发前需重新评估授权与合规。
- Riot 不建议公开展示强化胜率；本工具展示的是 OP.GG 综合分与选择占比，国服数据来自 101 并明确标注。
- 海克斯大乱斗没有普通符文页，核心是强化三选一。
