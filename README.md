# Spada Design

> 无限画布设计工作台 — 模板库 · 拖拽排版 · 属性面板 · AI 生图 · SVG / PNG 导出

[![License: MIT](https://img.shields.io/badge/License-MIT-8b5cf6.svg)](LICENSE)
[![Node](https://img.shields.io/badge/Node-%3E%3D18-3c873a.svg)](https://nodejs.org)
[![Dependencies](https://img.shields.io/badge/dependencies-0-blue.svg)](#快速开始)

![Spada Design 预览](screenshots/preview-design.png)

Spada Design 是一个完全开源的可视化设计板：内置模板、拖拽排版、图层与属性编辑、SVG / PNG 导出，并可通过任意兼容接口调用 AI 生图直接插入画布。零 npm 依赖、零构建，`node server.js` 即用；接口地址、密钥、文本模型与图像模型、参数全部在界面内配置。

## 融合了哪些项目的优点

| 来源 | 借鉴的优点 | 在 Spada Design 中的落地 |
| --- | --- | --- |
| InvokeAI（Apache-2.0） | 生成式图像工作流 | 「AI 生图」面板调用任意 `/images/generations` 兼容接口，结果直接插入画布成为可移动元素 |
| Penpot | 属性面板 + 图层列表的编辑范式 | 右侧「属性 / 图层」双标签：位置、尺寸、填充、描边、圆角、字号、字重逐项可改；图层可选中与删除 |
| Excalidraw | 自由画布与快速图形 | 选择 / 矩形 / 圆形 / 文本 / 便签 / 连线六种工具，拖拽绘制，连线自带箭头 |
| 封面模板库 | 模板降低起步成本 | 4 套内置模板：AI 办公海报、年度产品路线图、用户使用流程、季度项目看板，一键切换 |
| 同类工具的不足 | 本地 GPU 门槛高、导出被锁定 | 纯浏览器 SVG 渲染，导出矢量 SVG 与 1280×800 PNG；不依赖本地显卡或账号 |

## 功能

- **画布**：1280×800 坐标系（SVG `viewBox`），支持缩放（60%–160%），点阵背景
- **工具**：选择 V / 矩形 R / 圆形 O / 文本 T / 便签 N / 连线 L；拖拽绘制、点击选中、拖动移动；双击文本或便签可快速编辑
- **元素类型**：矩形（含圆角、文字）、圆形、文本（自动换行）、便签、带箭头的连线、图片
- **模板库**：4 套模板，点击即载入（可撤销）
- **属性面板**：类型、X / Y、宽 / 高、填充色（8 个快捷色 + 取色器）、描边色与粗细、圆角、文本内容、字号、字重
- **图层**：倒序图层列表，点击选中、✕ 删除
- **AI 生图**：提示词 + 尺寸（1024² / 竖版 / 横版）+ 图像模型，调用 `/api/images` 生成并自动适配尺寸插入画布中央
- **导出**：SVG（矢量、可继续编辑）与 PNG（1280×800，Canvas 栅格化）
- **快捷键**：V/R/O/T/N/L 切工具，Delete 删除，Ctrl/⌘+Z 撤销，Esc 取消选中

## 快速开始

```bash
git clone https://github.com/spadaapi/spada-design.git
cd spada-design
node server.js          # 或 npm start
# 打开 http://127.0.0.1:8786
```

要求 Node.js ≥ 18，无任何 npm 依赖。

## 接入外部模型接口

点击右上角 **接口与模型**：

| 配置项 | 说明 | 示例 |
| --- | --- | --- |
| 接口地址 Base URL | 模型服务根地址，可带 `/v1`；只填域名会自动补 `/v1` | `https://spadaapi.com/v1`、`https://api.openai.com/v1` |
| 协议格式 | OpenAI 兼容（`/chat/completions`，用于文本类能力与连接测试）或 Anthropic 兼容 | — |
| API Key | 你的密钥，只保存在本机浏览器 | `sk-…` |
| 文本模型名称 | 可选，用于文案能力与「测试文本模型」 | `gpt-4o-mini` |
| 图像模型名称 | AI 生图使用的模型 | `gpt-image-1`、`dall-e-3` |
| temperature | 0–2 | `0.8` |
| top_p | 0.1–1 核采样 | `1.0` |
| 最大输出 tokens | 文本调用上限 | `2048` |
| 系统提示词 | 可选 | — |

AI 生图请求链路：浏览器 → 本机 `POST /api/images` → `{Base URL}/images/generations`。接口返回的 `b64_json` 或图片 URL 都可以直接插入画布。

也可以把默认值写进 `.env`（复制 `.env.example` 为 `.env`，密钥不入库）：

```ini
PORT=8786
DEFAULT_BASE_URL=https://spadaapi.com/v1
DEFAULT_API_KEY=
DEFAULT_MODEL=gpt-4o-mini
DEFAULT_IMAGE_MODEL=gpt-image-1
DEFAULT_API_STYLE=openai
```

## 目录结构

```
spada-design/
├── server.js              # 零依赖静态服务 + /api/chat /api/models /api/images 代理
├── public/
│   ├── index.html
│   ├── style.css
│   ├── app.js             # 画布渲染、拖拽、模板、属性面板、导出、AI 生图
│   └── assets/
├── screenshots/
└── package.json
```

## 开源协议

[MIT](LICENSE) © 2026 spadaapi。项目中的 spadaapi 标志仅用于标识项目来源。
