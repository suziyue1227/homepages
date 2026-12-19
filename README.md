# suziyue · 个人主页

这是 suziyue 的个人主页，一个以「终端控制台」为视觉主题的单页站点。整体采用液态流体渐变背景与玻璃拟态卡片，左侧是身份名片与导航，右侧是内容面板，集自我介绍、快捷入口、实力评估、友链、资源下载和留言交流于一体。

- 线上地址：<https://home.szysuziyue.com/>
- GitHub 仓库：`suziyue1227/homepages`（原 `suziyue1227.github.io` 已改名，自定义域名通过根目录 [CNAME](CNAME) 绑定）

## 站点概览

站点共包含七个板块，通过左侧导航切换，地址栏 hash 同步变化，刷新或前进后退都能保持当前页面：

| 板块 | hash | 内容 |
| --- | --- | --- |
| 控制台主页 | `#home` | 首页欢迎语与个人标识 |
| 留言交流板 | `#guestbook` | 基于 giscus 的留言区，数据存放在 GitHub Discussions |
| 百宝箱 | `#tools` | 网页版 Minecraft、B 站、GitHub、洛谷等快捷入口 |
| 实力评估 | `#score` | 自填 C++ 阶段与刷题数据，本地按公开权重算出实力分 |
| 友情链接 | `#friend` | curious-guoguo、HullQin 小游戏等朋友站点，带各自图标 |
| 资源下载区 | `#download` | PCL2 启动器下载入口（后续可继续添加资源条目） |
| 我的信息 | `#about` | B 站、GitHub、洛谷、邮箱等个人联系方式 |

## 实力评估（#score）

纯前端本地估算，**不请求任何后端**，数据只存在浏览器 `localStorage` 里。

- 输入：C++ 阶段（语法基础 / STL / 算法 / 项目）、刷题量、通过题数、最高难度
- 输出：0–100 实力分 + 等级（Lv.1–Lv.6）+ 五个维度的分项条 + 短板建议
- 公开权重：基础语法 20% + STL 20% + 算法 30% + 刷题量 20% + 项目实践 10%
- 算法细节：阶段决定前三维度基准分；最高难度给算法维度加成（0～+34）；通过题数按分档线性插值（0→0、300→72、2000→100），再用通过率做 ±10% 的轻微修正
- 分享：点「复制分享链接」生成带参数的地址（如 `?stage=algo&s=400&a=600&d=d4#score`），别人打开就能看到同一份结果；打开分享链接不会覆盖访客自己存的数据
- 调参：所有口径都在 `score.js` 顶部第 1~6 节的常量里（`WEIGHTS` / `STAGES` / `DIFFICULTY_BONUS` / `SOLVED_ANCHORS` / `TIERS` / `DIM_TIPS`），改完刷新即可生效

## 整体特性

- **氛围背景**：四团渐变色块缓慢流动，叠加噪点纹理，深色为霓虹蓝紫、浅色为柔和粉彩
- **主题自适应**：首屏前预读、无闪烁；未手动选择时实时跟随系统明暗变化，手动切换后记住选择；留言框（giscus）主题同步切换
- **玻璃拟态**：半透明磨砂卡片 + 圆角 + 悬停上浮动效
- **响应式**：桌面端左右分栏，窄屏自动改为上下布局，适配刘海屏安全区
- **可访问性**：导航为真实链接，可键盘 Tab / 回车访问，带 `aria-current` 标记；尊重系统「减少动态效果」设置
- **访问计数**：页面加载时用 `fetch` 请求一次 `https://w.saobby.com/api/visit/qbacbamm`（每次打开计一次），返回 JSON 的 `data.visits`（访问量）和 `data.ips`（独立 IP）填到侧边栏底部；图片已移除，只用 API，接口挂了显示 `—`
- **零构建**：纯 HTML / CSS / 原生 JavaScript，无框架、无打包

## 文件组成

```
.
├── index.html      # 页面结构（所有板块都在这一页里）
├── style.css       # 全部样式、明暗主题配色、响应式与动效
├── theme-init.js   # 首屏前主题初始化（防闪烁），在 <head> 中同步加载
├── main.js         # 主题切换、giscus 注入、页面路由
├── score.js        # 实力评估的评分模型与交互（可选，删掉不影响其它板块）
├── CNAME           # GitHub Pages 自定义域名：home.szysuziyue.com
└── README.md       # 本说明
```

> 注意：这些资源文件都直接放在仓库根目录，`index.html` 里的引用是 `style.css`、`theme-init.js`、`main.js`、`score.js`。若以后拆分到 `css/`、`js/` 子目录，请同步修改 HTML 中的路径。

## 使用与部署

本地预览：在项目根目录运行 `python3 -m http.server 8000`，打开 `http://localhost:8000`；也可以直接双击 `index.html`（纯静态、无跨域请求）。

部署方式二选一：

1. **网页上传（无需安装 git）**：在 GitHub 仓库页面点 `Add file → Upload files`，把根目录这些文件拖进去提交（`index.html`、`style.css`、`theme-init.js`、`main.js`、`score.js`、`CNAME`、`README.md`）；`Settings → Pages` 里选 main 分支根目录。
2. **命令行**：`git add -A && git commit -m "更新" && git push`，同样在 `Settings → Pages` 选择 main 分支根目录。

两种方式都用相对路径，无需改动代码。自定义域名 `home.szysuziyue.com` 由根目录 `CNAME` 文件 + DNS 的 CNAME 记录（指向 `suziyue1227.github.io`）共同生效；若在 Settings → Pages 里重新填了自定义域名，记得 `Enforce HTTPS` 打勾，证书签发需要等一会儿。

## 维护备注

- giscus 留言板需仓库公开并开启 Discussions、完成 giscus.app 配置后才会显示；主题切换通过 `postMessage` 同步给 iframe。
- **giscus 仓库配置**：`main.js` 里 `data-repo` 必须是当前仓库 `suziyue1227/homepages`（`data-repo-id` 是 `R_kgDOVlGRrg`，`data-category` = Announcements，`data-mapping` = pathname）。仓库改名后若只改域名不改 `data-repo`，留言板会报「giscus is not installed on this repository」。仓库再次改名时同步改 `data-repo` 即可；换域名不影响 `pathname` 映射，已有讨论不会丢。
- PCL2 启动器为开源 Minecraft Java 版启动器，官方发布页：[Meloong-Git/PCL Releases](https://github.com/Meloong-Git/PCL/releases)，请从官方渠道下载。
- 字体来自 Google Fonts（Fira Code / Inter），若访客网络无法访问会自动回退到系统字体，不影响功能。
- 新增板块时需三处同步：`index.html` 里加 `<section class="page-section" id="page-XXX">`、导航加 `<a class="nav-item" data-page="XXX" href="#XXX">`、必要时在 `style.css` 补样式。
