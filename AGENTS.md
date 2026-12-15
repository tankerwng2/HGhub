# 智能体协作与执行约定

<!-- ctx:inherits global=~/.omp/agent/AGENTS.md+RULES.md ws=~/Workspace/AGENTS.md -->

体积上限（检查器＝`gate-check` 第2道 跨层传播）：HGhub/AGENTS.md ≤12 KB / ≤105 行、单条 ≤300 字符。

## 6. 前端设计

- 避免不必要的二级标签和描述，让布局来解释。（Avoid unnecessary secondary labels and descriptions. Let the layout do the explaining.）

## 7. HGhub 开发约束

### 7.1 仓库定位与两条维护路线

HGhub 同时维护 **HPP 插件协议文档及其宿主实现**，以及 **播放器交互、UI/UX 和 Tauri 多平台适配**。两条路线可以独立推进，但共享插件调用与媒体播放边界。

- **协议路线：**维护插件文件、数据模型、宿主 API、能力发现、运行时、网络/存储、媒体传输及兼容规则。协议、类型、实际实现、示例和公开开发资料必须一致。
- **播放器路线：**维护播放响应、连播、控件、手势、布局、可访问性及 Windows / macOS / Linux / Android / iOS 适配。保留用户认可的交互，以实际运行结果判断体验。
- 宿主拥有界面，插件提供数据与来源解析。不得把具体站点的域名、接口、密钥或解析逻辑放进通用宿主；第三方插件代码的维护与发布是独立任务。
- **是否涉及插件，以行为和契约判断，不以目录或修改语言判断。**前端改动也可能改变插件调用；Rust/Tauri 改动也可能只影响窗口。无需改第三方 `.js` 文件，不代表无需阅读协议。

### 7.2 修改前先判断是否触及插件边界

以下改动通常可按播放器路线独立执行，阅读相关源码和项目约定即可，不要求通读插件协议。前提是插件调用、数据语义、能力声明和资源生命周期均不变：

- 字体、颜色、间距、图标、响应式布局、焦点与可访问性文案。
- 本地控件或手势的视觉反馈、加载/播放/暂停提示修正；仅改变呈现，不改变取流、刷新、切集和取消行为。
- 窗口装饰、尺寸、安全区、键盘避让、构建签名或打包配置等平台工作；不改变插件导入、运行、网络或播放支持范围。
- 与 HPP 无关的开发工具、协作规则或工程文档维护。

出现下列任一情况，**修改前必须阅读插件协议**，即使任务最初被称为“性能优化”“UI 修复”或“平台适配”：

- 修改插件导入/更新/启停、元信息、工厂、运行环境、宿主桥、可传递值、错误码、预算、取消、日志、存储或 Cookie。
- 修改 `hg.*`、`meta.requires`、`hg.env`、特性或编解码能力声明，以及公开 TypeScript 类型和返回值校验。
- 修改作品/分集/播放列表/线路的 ID 或数据语义、能力入口显隐、表单/认证、收藏/进度等与插件交互的行为。
- 修改解析/预加载/刷新/重试/下一集调用的参数、顺序、频率或时机，以及会话接管、释放、并发与取消。已有 `reason: "preload"` 等字段也须先核对约定，不能凭印象增设接口。
- 修改媒体资源归属、请求头、代理、缓存、Range、HLS、字幕、字节变换、外部流或后台恢复；更换播放路径或平台能力探测。
- 修改第三方插件实现、公开插件示例、假宿主或插件开发工具。

执行时先读 [协议总览](docs/plugin-protocol/README.md)、[实际实现范围](docs/plugin-protocol/IMPLEMENTATION.md)、[公开支持状态](docs/developers/status.md)，再**完整阅读本次涉及的协议章节及其直接引用的约束**，不能只靠搜索片段或类型定义。跨运行时、网络、媒体等多个模块的改动，或影响范围尚不清楚时，先通读 01–09。当前会话已读且文件未变化时复用上下文，不重复读取。

第 5 节的按范围阅读原则仍适用；本节规定的是触及插件边界后的必读范围。不能机械地把所有 UI 任务升级为全协议审计，也不能把播放器优化排除在协议约束之外。

若 TODO、协议与实现矛盾，或文档缺少会影响兼容性、公开语义、限制范围的必要定义，先查明已有约定，再向用户提出具体问题；不得自行把当前缺陷写成规范，或用修改文档替代修复。等待答复时继续不依赖该决定的工作。

### 7.3 插件文档与实现路径索引

下表是阅读入口，涉及交叉行为时应合并阅读，不能仅选一行。

| 主题 | 必读协议 | 主要实现 / 配套资料 |
| --- | --- | --- |
| 文件、导入、分发、更新 | [01-plugin-file.md](docs/plugin-protocol/01-plugin-file.md) | `src-tauri/crates/hpp/src/` 下的 `distribution.rs`、`manager.rs`、`updater.rs`；[分发指南](docs/developers/distribution.md) |
| 运行时、调用、生命周期、错误 | [02-runtime.md](docs/plugin-protocol/02-runtime.md) | 同目录 `runtime.rs`、`prelude.js`、`wire.rs`、`error.rs` |
| 隔离、网络、隐私与配额 | [03-host-rules.md](docs/plugin-protocol/03-host-rules.md) | 同目录 `network.rs`、`network_policy.rs`、`runtime.rs`、`store.rs` |
| 宿主 API、环境、加密等 | [04-host-api.md](docs/plugin-protocol/04-host-api.md) | 同目录 `native.rs`、`prelude.js`；[API 指南](docs/developers/host-api.md) |
| 内容、分集、流和字幕的数据模型 | [05-content-model.md](docs/plugin-protocol/05-content-model.md) | 同目录 `model.rs`、`content.rs`；`src/plugins/protocol.ts` |
| 内容能力、认证、互动、换源、预加载 | [06-capabilities.md](docs/plugin-protocol/06-capabilities.md) | 同目录 `manager.rs`；`src/plugins/` 的能力消费者 |
| 版本、兼容、requires、可选能力 | [07-ecosystem.md](docs/plugin-protocol/07-ecosystem.md) | 同目录 `manager.rs`、`prelude.js`；公开支持状态 |
| 宿主页面与能力映射 | [08-frontend.md](docs/plugin-protocol/08-frontend.md) | `src/plugins/`、`src/components/`、`src/pages/` |
| 播放、资源归属、代理、刷新、后台 | [09-media-transport.md](docs/plugin-protocol/09-media-transport.md) | `src-tauri/crates/hpp/src/media.rs`、`media/`；`src/plugins/ContentPlayer.tsx`、播放器组件 |
| 插件开发与验证 | [快速开始](docs/developers/quickstart.md)、[测试指南](docs/developers/testing.md) | `src/plugins/mockHost.ts`、`examples/plugin-hello.js`、`src-tauri/crates/hpp/tests/` |
| Pages 与 Agent 开发资料 | [部署说明](docs/developers/deployment.md)、[Agent 指南](docs/developers/agent.md) | `tools/plugin-dev/`、`scripts/build-docs.mjs`、`scripts/test-docs.mjs`、`.github/workflows/docs.yml` |

### 7.4 协议、实现与公开资料必须同步

**同步是同一任务的完成条件，不是可留到后续的可选收尾。**每次涉及插件边界的改动都必须检查下列影响；只修改实际受影响的资料，不为凑更新而扩写。

1. **契约发生变化：**同步修改 `docs/plugin-protocol/` 对应章节、`src/plugins/protocol.ts`、原生/JS 桥及相关校验；按需更新假宿主、示例和契约测试。按 07 章处理兼容与版本，不擅自把必需 API 改成可选，不提前声明尚未实现的能力。
2. **实现补齐或行为修复：**即使协议签名未变，也必须核对 `docs/plugin-protocol/IMPLEMENTATION.md` 与 `docs/developers/status.md`，删除已过时的缺口描述，准确记录支持范围和验证边界。只有实际状态变化时才改状态说明；符合既有文档的内部修复不必改写协议。
3. **插件作者的使用方式变化：**同步更新 `docs/developers/` 对应教程、API、测试或分发说明；涉及 Agent 指引时同步 `tools/plugin-dev/SKILL.md`。参数限制、错误行为、取消/预加载要求等不得仅存在于源码、TODO 或聊天记录。
4. **同批交付：**实现与所需文档必须在同一提交，或同一明确关联、一起交付的提交组中完成。不得在代码已发布后把必要文档更新留作 TODO。本地 `docs/todo.md`、`docs/handoff.md`（如存在）只记录进度，不能替代公开文档。
5. **单一来源：**Pages、下载的类型定义与 Agent ZIP 由 `scripts/build-docs.mjs` 从公开源文件生成。修改源文件后重建；不得手改 `dist-docs/`、ZIP 内文件或另存一套协议副本。保持公开文件白名单，不打包 `local-plugins/`、私有站点代码、凭据或测试数据。
6. **验证与表述：**涉及公开文档、下载类型、示例、技能包或站点构建逻辑时，运行 `pnpm docs:build` 和 `pnpm docs:test`，修复链接、锚点、包内容等错误。算法/运行时使用相应真实宿主验证；跨端编译通过只能写编译通过，不能写成设备或体验验收通过。

### 7.5 Pages 发布的严格完成条件

- 公开协议、开发资料或下载内容有变化，并且本次任务包含源码推送/发布时，**必须在对应源码推送后手动运行 `.github/workflows/docs.yml`（Developer documentation）**，目标为包含本次变更的分支/提交。该工作流只有 `workflow_dispatch`；推送成功不会自动更新 Pages。
- 已有发布授权继续有效，不重复征求确认。若用户要求仅本地修改、暂不推送或不发布，则完成源文件与本地构建验证，在交付中明确标记“Pages 未发布”，遵守用户的发布范围。
- 不能以“已触发工作流”作为发布完成：必须确认对应提交的工作流成功，并访问线上受影响页面核对新内容；修改下载类型、示例或 Agent 包时，还须核对对应线上下载内容。记录提交、运行结果及尚未完成的步骤。
- 部署失败、权限或网络阻塞时，修复可处理的问题；仍无法完成时明确报告实际阻碍，不宣称“文档已全部同步”。本地构建成功、源码已推送、线上已发布是三个不同状态。
- 纯播放器样式/交互修正且公开支持范围与资料均未变化，或仅修改本文件等未纳入站点的协作资料，**无需为此修改协议或发布 Pages**。交付时简要说明无公开文档影响即可。
- Pages 发布与应用发布独立。不要为文档创建应用版本标签、触发应用 Release，或改成 push 自动部署；除非用户另有明确要求，保留现有手动文档工作流和 tag 触发应用发布方式。
- TypeScript 编译开关 `noUnusedLocals` 已开（true）：未使用的局部声明在 `tsc --noEmit` 编译期直接拦下。`noUnusedParameters` 暂留 false：12-15 实测仍有 9 处未用参数，清理后再开。
