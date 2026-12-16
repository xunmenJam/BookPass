---
name: ui-skills-local
description: 本项目 WebH5 页面开发用到的 ui-skills 规则本地副本（13 篇），含配色/视觉/排版/图标/模态框/移动端/shadcn/表单/焦点可访问性，直接读 pages 即可，无需再走 ui-skills CLI。
keywords: [ui-skill, ui技能, 配色, 状态色, 对比度, oklch, 圆角, 阴影, 排版, 字体, 图标, svg, 模态框, 对话框, 弹窗, 移动端, 响应式, 按钮, badge, 导航栏, 视觉, design, shadcn, 表单, form, 焦点, focus, focus-visible, outline, 可访问性, accessibility, wcag]
---

# 本地 UI Skills（项目副本）

WebH5 视觉规范全部来自 ui-skills.com，正文已存到 `pages/`，**后续直接读本文件索引 + 对应 page，不要再走 `ui-skills` CLI**（也无需联网）。

来源：全局技能 book `C:/Users/Administrator/.mia/SKILLS/ui-skills/SKILL.md`，CLI 仓库 `D:/git/ui-skills`。下载日期 2026-12-10。

## 索引

| 文件 | 主题 | 何时读 |
|---|---|---|
| [raphaelsalaja-color.md](pages/raphaelsalaja-color.md) | 对比度/role token/暗色调色板/强调色 | 配色审核、状态色、对比度 |
| [pbakaus-colorize.md](pages/pbakaus-colorize.md) | 用色彩建立层级与语义 | 状态色语义、克制配色 |
| [pbakaus-adapt.md](pages/pbakaus-adapt.md) | 跨端适配策略、单列堆叠、断点 | 响应式布局策略 |
| [emilkowalski-mobile-native.md](pages/emilkowalski-mobile-native.md) | viewport/dvh/安全区/16px 输入/touch-action | 移动端实现 |
| [leonxlnx-soft-skill.md](pages/leonxlnx-soft-skill.md) | 柔和层次、留白、克制强调 | 抗锯齿圆角、柔和阴影、去模板脸 |
| [jakubkrehel-better-typography.md](pages/jakubkrehel-better-typography.md) | 真字体、字阶、字距行高、tabular-nums | 排版尺度 |
| [raphaelsalaja-defaults.md](pages/raphaelsalaja-defaults.md) | 焦点轮廓、44px 触控、选中不靠颜色、forced-colors | 按钮/导航/图标按钮默认细节 |
| [raphaelsalaja-icons.md](pages/raphaelsalaja-icons.md) | 沿用项目图标集、currentColor、统一 stroke | 图标规范 |
| [wshobson-visual-design-foundations.md](pages/wshobson-visual-design-foundations.md) | 视觉层级、iconography 基础 | 图标与视觉层级 |
| [raphaelsalaja-overlays.md](pages/raphaelsalaja-overlays.md) | 对话框/弹层、焦点陷阱、遮罩深度、可见关闭按钮 | 模态框、Dialog/AlertDialog |
| [shadcn-ui-shadcn.md](pages/shadcn-ui-shadcn.md) | shadcn 组件工作流、FieldGroup/Field 布局、内置 variant 优先 | shadcn 组件增删改、表单布局、components.json |
| [raphaelsalaja-forms.md](pages/raphaelsalaja-forms.md) | 字段标签/键盘/校验时机/错误关联/登录输入 | 表单结构、校验、错误提示、密码框 |
| [jakubkrehel-better-accessibility.md](pages/jakubkrehel-better-accessibility.md) | focus-visible、3:1 ring、强制色、ARIA、触控 | 焦点边框、键盘导航、WCAG 审核 |

## 本项目已落地的铁律（速查）

- 唯一强调色=品牌蓝 `#0066FF`，暗色强调 `#6E9BFF`；状态色绿/橙/红只承载对应语义，红色仅错误/破坏性。
- 亮色实测对比度：正文 17.74、次级 6.06、success 4.8、warning 4.56、failure 5.36、白/蓝 4.83；暗色状态色 7.36/7.44/5.81，全部过 AA。
- 抗锯齿圆角：根级 antialiased + font-synthesis none + Geist 可变字体；卡片 rounded-3xl + double-bezel 同心内圆角。
- 柔和阴影：禁 1px 灰描边，用 surface / surface-raised 的极低透明 OKLCH 扩散阴影 + inset 内高光。
- 图标：统一 lucide-react、stroke=currentColor、strokeWidth 1.6（选中 1.9）、装饰图标 aria-hidden、纯图标按钮 aria-label。
- 选中态不能只靠颜色：侧栏=指示条+图标容器+字重；底栏=图标容器+加粗+aria-current（指示条已按用户要求删除）。
- 模态框：普通态 Dialog（点背景/Esc 可关），强提醒 AlertDialog（必须点确认）；遮罩 bg-black/30；每个弹窗有可见关闭/确认按钮。
- 状态标记配 lucide 图标 + 文字，不靠颜色单独表达。
- 焦点边框（2026-12-11）：全部可交互项统一 `:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px }`（unlayered 规则，覆盖组件 `outline-none`）；aria-invalid 聚焦时用 `--destructive`；forced-colors 下用 `Highlight` 系统色。`--ring`=品牌蓝，对白底 4.83:1 > WCAG 2.4.13 的 3:1。已删除全局 `outline-ring/50`（会让 outline 变 50% 透明）。核心规范：`:focus-visible` 非裸 `:focus`、绝不裸 `outline-none`、box-shadow ring 在 forced-colors 会消失必须配真实 outline。
