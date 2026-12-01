## 自动续聊 v1.2.2

ChatGPT 网页自动续聊工具：自定义文字和轮次、五种主题浮窗、每日可见文本 Token 估算、历史筛选与 CSV 导出。

### 下载哪个包？

- **Edge**：`ChatContinue-Edge-v1.2.2.zip`
- **Chrome**：`ChatContinue-Chrome-v1.2.2.zip`
- 各包附有 SHA256 校验文件。旧分享包保留供兼容下载。

### 安装

解压到固定目录，打开 `edge://extensions` 或 `chrome://extensions`，启用开发者模式，加载含 `manifest.json` 的目录，再刷新 ChatGPT 页面。无需 API Key 或本地服务。未上架扩展商店。

### 本版功能

- 浮窗显示今日估算、参考容量圆环、已完成轮数，可拖动贴边。
- 五种主题即时切换并保存。
- 数字增加 Token 单位，支持重置当天计数，点击外部收起面板。
- 新增完整中文介绍和 UI 示意图；Edge/Chrome 使用相同运行源码。

### 支持与边界

桌面 Chromium 120+。Edge 已有 Windows 实机使用记录；Chrome 包完成结构兼容检查，尚未完成登录聊天的端到端验收。Token 是可见文本启发式估算，不是官方消耗、上下文占用或剩余额度。

[功能与安装说明](https://github.com/LRF0131/chat-continue-edge#readme)
