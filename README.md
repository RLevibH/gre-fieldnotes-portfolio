# GRE 行记 · 学习训练与复盘

[在线体验](https://gre-fieldnotes-portfolio.renbaihuilevi.chatgpt.site) ｜ React · TypeScript · Vite

这是一款把答题记录转化为后续练习的学习工具。进入[体验原创练习]，提交一道题，再到[错题回廊]查看解题思路、补充笔记或重做同类题。学习记录保存在访客自己的浏览器中，不需要账号。

## 可以体验什么

- 每日训练从未做题中抽取；答错或标记不会的题进入复习列表。
- 54 道原创演示题覆盖语言、阅读与数学。模考按 12、12、15、15 题组成四节，分别计时。
- 收藏生词、回顾释义、安排复习，并在学习进度页查看实际练习记录。
- 公开版本仅提供内置解析，无需第三方 AI 密钥。演示题用于体验产品，不用于预测正式考试成绩。

## 项目结构

- app/：训练、阅读、模考和学习记录的 React 组件与样式
- lib/：组卷、评分、去重及复习计划
- public/：原创示例数据与展示素材
- offline/、scripts/：静态页面入口和构建工具
- docs/：已构建的网站，可以直接部署到 GitHub Pages

## 本地运行

安装 Node.js 22.13 或以上版本和 Python 3，在项目目录运行：

    npm install
    npm run build
    npm run preview

打开 http://localhost:8765 。仅预览已构建的网站时，无需安装 Node 依赖，执行 python -m http.server 8765 --directory docs 即可。

## 发布

仓库 Settings → Pages → Deploy from a branch → main → /docs → Save。无需配置环境变量。修改源码后再次运行 npm run build，把新的 offline-dist 内容替换至 docs，并提交更新。请保留 docs/.nojekyll。

## 素材说明

图像署名和授权说明见 public/art-credits.html、public/style-assets/NOTICE.txt，字体许可见 public/fonts/LICENSE.txt。项目与 ETS 无隶属关系。
