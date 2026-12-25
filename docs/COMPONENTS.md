# 雕龙阁 UI Kit · 组件与控件复用规范

> 版本：v0.18.0（移除平台页、`ChannelChip` 与平台编辑 UI；平台规范改由可选格式 Skill 承载。沿用 v0.17.3 的 `ButtonLink` 链接版按钮：下载等必须保留原生 `<a>` 语义的受控动作与 `Button` 共用变体 / 尺寸，不在页面手写 `.cs-btn`；v0.17.3 文件预览弹窗的「下载文件」使用 `ButtonLink` + `.cs-artifactPreviewDownload`。以下沿革沿用 v0.14.0 起的说明：无组件 API 改动；v0.14.0 主对话多对话管理复用 `Drawer`、`SegmentedControl`、`TextInput`、`Button`、`IconButton`、`EmptyState`、`ConfirmDialog`，仅新增 `.cs-conversation*` 样式类与行内 `<button>` + 表单组合；「新对话」「对话」使用 `Button` + 图标 + 文字，行内重命名 / 归档 / 恢复 / 删除使用 `IconButton` 带含标题的 `aria-label` 与 `title`；v0.13.8 主对话使用 `--cs-chat-rail: 960px` 统一内容轨道，并用 `--cs-chat-scrollbar: 15px` 补偿左右滚动槽；v0.13.8 将通用次级操作改用 `Button` / `IconButton` / 图标链接，并新增 `eye` / `external` / `eraser` 图标路径；图标按钮必须有 `aria-label` 与 `title`，主操作仍保留文字；组件证据更新到 v0.13.8；基于 v0.6.0 的暖纸与墨绿风格，沿用 v0.6.1 的 kit 边界）。视觉 token 与使用红线见 [DESIGN.md](../DESIGN.md)；组件实现唯一来源是 [`src/client/ui-kit.tsx`](../src/client/ui-kit.tsx)。本文是后续页面的组件选用、组合与扩展指南。

## 0. v0.14.0 主 Bot 多对话组件组合

- **入口**：`pages-create.tsx` 顶栏使用共享 `Button`（`size="sm" variant="quiet"`）承载「新对话」（`icon="plus"`）与「对话」（`icon="folder"`，`aria-label="主 Bot 对话列表"`）；新对话与外部 / 工作台按钮同排，`title` 解释用途。不要在页面写 `.cs-btn` 原子类或恢复纯图标入口。
- **Drawer**：`Drawer title="主 Bot 对话"` 内 `SegmentedControl`（`ariaLabel="主 Bot 对话状态"`、`variant="tabs"`）切换进行中 / 已归档；列表行 `.cs-conversationRow` 使用一个原生行主体 `<button className="cs-conversationOpen">` 与 `IconButton` 动作组（重命名、归档、恢复、删除）。原生按钮只承担整行切换这一组合交互，不手写通用按钮外观；`IconButton` 继续负责 `aria-label` + `title` + `aria-hidden` 图标。
- **重命名**：同一行原地换成 `<form className="cs-conversationRename">`，`TextInput`（`aria-label="对话标题"`、`maxLength=60`、autoFocus）加 `Button` 的「保存」「取消」；不使用第二个 Modal 或浏览器 `prompt`。
- **风险动作**：归档 / 删除的禁用与原因放在 `IconButton` 的 `disabled` 与 `title`；删除在 `ConfirmDialog` 内确认，`busy` 绑定 `conversationBusyId`，确认按钮文字为「删除对话」；不直接执行删除。
- **空态 / 反馈**：空列表使用 `EmptyState inline`；成功 / 失败反馈走既有 `runAction` toast（动作串行锁）。切换对话时复用同一个 composer，不在 Drawer 内嵌输入框或任务卡。

## 1. 为什么固化、固化在哪里

v0.6.0 重做了视觉与交互，但控件当时仍由页面里重复的 JSX 拼装。v0.6.1 把通用控件收进 **UI kit**，现有创作页与管理页全部迁移；目标是让新页面默认就长得对、交互对，不靠复制旧页面。

```text
src/client/ui-kit.tsx     组件实现（通过注入的 React 创建 hooks）
src/client/core.tsx       数据辅助 + createUiKit 聚合入口
src/client/pages-*.tsx    只做页面组合与领域控件（Skill 列表项 / 文件树 / 上传选择卡 / A/B 输出）
src/client/styles.ts      token（顶部）+ 组件样式（v0.6 层 + v0.6.1 kit 适配层）
test/client-ui-kit.test.tsx      组件变体、状态、可访问性回归
test/ui-kit-contract.test.ts     页面不得绕过 kit 重新拼原子类 / 原生表单控件
docs/COMPONENTS.md        本文件
```

**怎么用：** 页面工厂签名保持 `(React, core)`，从 `core` 解构组件即可；不要从 `ui-kit.tsx` 单独 new 一套 React 运行时。

```tsx
export function createExamplePages(React: any, core: any) {
  const {
    PageHeading, SectionHeader, Card, Button, IconButton, Badge,
    Field, TextInput, SegmentedControl, EmptyState, Notice,
  } = core;

  return function ExamplePage() {
    return (
      <div className="cs-page cs-examplePage">
        <PageHeading
          title="示例"
          description="一行短说明，解释这一页做什么。"
          actions={<Button variant="primary" icon="plus" onClick={() => openCreate()}>新建</Button>}
        />
        <Notice>模型目录不可用时，用一句原因 + 一个低优先级的出路。</Notice>
        <Card as="section" className="cs-exampleCard">
          <SectionHeader title="最近" actions={<Badge tone="success">已保存</Badge>} />
          <Field label="名称" hint="给用户看的名字">
            <TextInput value={name} onChange={event => setName(event.target.value)} aria-label="名称" />
          </Field>
          <Button icon="check" loading={saving} loadingLabel="正在保存…" onClick={save}>保存</Button>
          <IconButton icon="trash" tone="danger" label="删除示例" onClick={() => setConfirmOpen(true)} />
        </Card>
        <EmptyState icon="file" title="还没有示例" description="创建后会出现在这里。" />
      </div>
    );
  };
}
```

## 2. 规则速览

1. **原子控件只从 kit 取。** 页面里不得再出现 `cs-btn` / `cs-iconBtn` / `cs-input` / `cs-textarea` / `cs-select` / `cs-field` 等原子类或裸的 `input / textarea / select`。需要新控件先改 kit，再加测试与本文。
2. **页面专属布局留在页面。** `.cs-page`、`.cs-roleGrid`、`.cs-skillLayout`、`.cs-briefReview` 这类布局 / 领域类仍可由页面组合；原子样式不能复制。
3. **只消费语义变体。** `Button` 用 `variant` / `size`；`IconButton` 用 `tone`；`Notice` 用 `tone`；`EmptyState` 用 `inline`。不要用 `style` 或新 className 重造颜色、圆角、阴影。
4. **上下文修饰类允许但不滥用。** 例如头像 / 编辑按钮的 `.cs-roleEdit`、记录行 icon 的 `.cs-sessionIconBtn`、composer 的 `.cs-draftSave` / `.cs-composerSend`、`.cs-quietBtn`、`.cs-attachBtn`、`.cs-attachmentRemove` 只处理布局或紧凑尺寸。**不要**在 className 里塞 `--primary`、新颜色、新圆角。
5. **一屏一个主任务、一个主按钮。** 同屏只留一个 `variant="primary"` 作为用户下一步；其他动作按层级降为 `secondary` / `quiet`；破坏性操作才用 `danger`。
6. **可访问性是组件 API 的一部分。** 仅图标按钮必须给 `label`；表单控件用 `Field` 包住（或已有 `aria-label`）；切换用 `aria-pressed`、开关用 `role="switch"`；错误用 `role="alert"`、加载与提示用 `role="status"`；不能删掉 focus 环。
7. **v0.6 的审美是基线。** 暖纸与墨绿、衬线标题 400、220px 暖炭侧栏、浅纸卡 + 淡阴影、10px 控件圆角、40px 主控件、浅纸弹窗与 fixed footer。新组件默认继承这些，不另开视觉风格。

## 3. 组件目录

### 3.1 版面与容器

| 组件 | 关键 props | 用途 / 约定 | 产出类名（勿绕过组件手写） |
| --- | --- | --- | --- |
| `PageHeading` | `title`（必填）、`description?`、`actions?` | 每个页面唯一主标题。`description` 只写一行短说明，不写教程；`actions` 放页面级动作（通常一个主按钮 + 一个次按钮）。 | `.cs-viewHead` / `.cs-viewTitle` / `.cs-viewSub` / `.cs-headActions` |
| `SectionHeader` | `title`、`actions?`、`className?` | 页内分区标题（如「创作记录」）；`actions` 放筛选器或小型次操作，不放主 CTA。 | `.cs-sectionHead` / `.cs-sectionTitle` |
| `Card` | `as?`（默认 `article`）、`className?`、其原生属性 | 纸张卡面基元；默认带暖纸底、发丝边、14px 圆角与 low shadow。用 `className` 接具体卡片的排版类（如 `.cs-roleCard`、`.cs-skillCard`、`.cs-briefReview`、`.cs-sessionList`、`.cs-card`）。弹窗里的密集内嵌块（如 A/B 结果卡）继续用页面类，不必强行套 Card。 | `.cs-surface` + 页面类 |
| `EmptyState` | `icon?`、`title?`、`description?`、`inline?`、`children?` | 真正没有对象时使用。`inline` 用于弹窗内部；`children` 放失败原因等附加说明。页内一行短空文案仍可用页面 `.cs-recordEmpty`。 | `.cs-empty` / `.cs-empty--inline` / `.cs-emptyIcon` / `.cs-emptyTitle` / `.cs-emptyText` |
| `FormGrid` | `children`、`className?` | 两列表单行（<=860px 单列）；放两个 `Field`。 | `.cs-formGrid` |

### 3.2 动作控件

| 组件 | 关键 props | 用途 / 约定 |
| --- | --- | --- |
| `Button` | `variant`: `'primary' \| 'secondary' \| 'quiet' \| 'danger'`（默认 `secondary`）；`size`: `'md' \| 'sm'`；`icon?` / `iconAfter?`（Icon 名）；`iconSize?`；`loading?`；`loadingLabel?`；`disabled?`；`type`（默认 `button`）；`className?`；其余原生 button 属性透传 | **primary** 墨绿实心，一屏一个主行动；**secondary** 纸底描边（取消 / 普通动作）；**quiet** 透明，仅低权重动作（清空、保存草稿、任务书会话、记录里的次操作）；**danger** 错误色描边，用于已确认的删除。`loading` 会禁用按钮、前导 icon 换成 spinner、并用 `loadingLabel` 替换文字；`iconAfter` 在 loading 时隐藏。`type="submit"` 用于弹窗表单提交。 |
| `ButtonLink` | `variant`: `'primary' \| 'secondary' \| 'quiet' \| 'danger'`（默认 `secondary`）；`size`: `'md' \| 'sm'`；`icon?` / `iconAfter?`（Icon 名）；`iconSize?`；`className?`；原生 `<a>` 属性透传（如 `href`、`download`） | 链接版按钮，仅用于必须保留原生链接语义的受控动作（如下载），与 `Button` 共用 `.cs-btn` 变体、尺寸、圆角与间距；不提供 `loading` / `disabled`。页面不得手写 `cs-btn` 链接；带文字下载不得复用 30px 图标下载样式 `.cs-artifactDownload`。 |
| `IconButton` | `icon`（必填）、`label`（必填，作为 `aria-label`）、`title?`（默认同 label）、`tone`: `'default' \| 'danger'`、`iconSize?`（默认 14）、`className?`、原生 button 属性 | 仅图标按钮。语义是「删除」时用 `tone="danger"`；`label` 要带对象名（如 `编辑 大模型研究` / `归档：任务标题`）；`title` 可更短（悬停提示如「归档」）。`disabled` + `title` 解释为何不可用。上下文紧凑尺寸用 `.cs-sessionIconBtn`、`.cs-roleEdit` 等修饰类。 |
| `SegmentedControl` | `ariaLabel`（必填）、`value`、`onChange(value)`、`items: [{ value, label, count? }]`、`variant`: `'pill' \| 'compact' \| 'tabs'`（默认 `pill`）、`className?` | 原生 `<button aria-pressed>` 分段切换。`pill`：视图切换（如待确认 / 对话），可带计数；`compact`：带计数的筛选（当前 / 已归档 / 全部）；`tabs`：多个待确认任务书之间的胶囊切换。`value` 必须唯一；切换不会重置页面其他输入状态，调用方自己保证。 |

按钮禁用与 loading：`Button` 在 `loading` 时自动 `disabled` 与 `aria-busy`，调用方仍可传自己的 `disabled` 条件（例如表单未填）。不要手写 spinner 在按钮里；需要不同加载文案时传 `loadingLabel`。

### 3.3 展示、标识与反馈

| 组件 | 关键 props | 用途 / 约定 |
| --- | --- | --- |
| `Badge` | `tone`: `neutral` / `success` / `warning` / `danger` / `info` 等；`children` | 状态、阶段、草稿标记。始终「色 + 文字」双编码；不给普通装饰使用。 |
| `Chip` | `small?`、`dot?`、`tone?`（色调）、`className?`、原生 span 属性 | 静态胶囊标签。`dot` 与 `tone` 同时用于色点；不可点击的标签不要伪装成按钮。 |
| `RoleAvatar` | `role`（至少 name）、`size`: `'sm' \| 'big' \| 'role'` | 首字圆形头像，颜色由名称派生；`aria-label` = role.name。 |
| `Switch` | `checked`、`onChange(next)`、`label`、`disabled?` | 二元设置（如 DSH 评审）。v0.10.0 起由 Radix Switch 提供（`radix-ui`），保留 `role="switch"` / `aria-checked` / label 可见；表单内自动用隐藏 input 支持提交。 |
| `Spinner` | `size?`（默认 14） | 纯视觉 spinner，无文字时可放在已带 `role="status"` 的容器内。不要单独作为加载反馈而不给文字。 |
| `InlineLoading` | `label`、`className?` | 行内加载（读取模型目录 / 校验上传）；自带 `role="status"` 与 spinner + 短句。 |
| `InlineError` | `children`、`className?` | 表单 / 附件 / 上传的错误文案，`role="alert"`；错误原因用中文、可理解，不静默吞错。 |
| `Notice` | `tone`: `'warn' \| 'info'`（默认 warn）、`icon?`、`action?`、`children` | 页内提示条（如模型目录不可用、当前模型没有可选推理等级）；一个提示只讲一件事，`action` 一般是一个 `size="sm"` 的次按钮。默认 warn 用 alert icon；`info` 可自选 icon。不要放长教程或多颗按钮。 |

### 3.4 表单控件

| 组件 | 关键 props | 用途 / 约定 |
| --- | --- | --- |
| `Field` | `label?`、`hint?`、`children`、`className?` | 单个控件的 `<label>` 外壳。可见 `label` + 控件 + 可选 `hint`。短标题（如任务书标题）可只给控件 `aria-label` 而 `label` 留空，但必须保留可访问名。 |
| `FieldGroup` | `label?`、`children`、`className?` | 多个控件的字段组（例如 Skill 多选卡）；用 `<div class="cs-field">`，不把一组 checkbox 包进 `<label>`。 |
| `TextInput` | 原生 input 属性；`className?` | 单行输入。默认 class `.cs-input`；在具体场景可追加 `.cs-briefTitleInput` 等排版修饰类；`aria-label` 用于与可见 label 不同的精确可访问名。 |
| `TextArea` | 原生 textarea 属性；`className?` | 多行输入（任务书正文 / 格式 Skill 内容 / 领域设定 / A/B 任务），默认 `.cs-textarea`；高度用 `style.minHeight` 或场景类，不另造边框。 |
| `Select` | 原生 select 属性；`children` options；`className?` | **v0.10.0 暂保留原生 `<select>`**：现有页面与测试直接传 `<option>` children 并读 `onChange(event)` / `fireEvent.change`，迁移 Radix Select 会破坏该 API；`aria-label` 给精确名称。其它 Dialog / AlertDialog / Drawer / Switch 已迁 Radix。 |
| `MultiSelect` | `ariaLabel`、`value: string[]`、`onChange(next)`、`options: { value, label, color? }[]`、`placeholder?`、`disabled?`、`className?` | v0.13.1 引入的通用多选下拉（v0.18.0 起不再用于平台或 composer，仅保留为 kit 基础组件）：trigger 显示 `placeholder` 或已选标签拼接（超长省略 + title），点击展开 `role="listbox"`（`aria-multiselectable="true"`）的 `role="option"` 复选行，选后保持展开；Esc 关闭并归还 trigger 焦点、外部 pointerdown 关闭、禁用时不可展开。**v0.13.3 起创作 composer 不再使用该控件**（Bot / 平台改由主 Bot 的 `ask_user_question` 弹窗按需选择）；组件与单元测试保留，可在其他确实需要多选的场景复用。 |
| `FileInput` | `label`（必填，作为 aria-label）、`inputRef`、其余原生 file 属性 | 隐藏的原生文件选择器（`.cs-fileInput`）。点击触发由调用方的可见 `Button` / 上传选择卡负责；`inputRef` 兼容现有 ref 用法。 |

所有输入都保留 focus 环与可读对比度；`disabled` 状态必须明显降权；错误用 `InlineError` 就近呈现。新增表单时优先 `Field` + `TextInput / TextArea / Select`（确需多选下拉时再用 `MultiSelect`），不要直接写 `<input className="cs-input">`。v0.10.0 的 Radix 迁移范围是 Dialog / AlertDialog / Switch，v0.13.0 新增同源的 `Drawer`；Select 保持原生；v0.13.1 新增的 `MultiSelect` 是通用多选下拉，v0.13.3 起不由创作 composer 使用，也不是 Radix Select 的替代。

### 3.5 弹窗与确认

| 组件 | 关键 props | 用途 / 约定 |
| --- | --- | --- |
| `Modal` | `title`、`subtitle?`、`onClose`、`children`、`footer?`、`onSubmit?`、`wide?`、`busy?` | 唯一对话框基元。v0.10.0 起基于 `radix-ui/dialog`（Radix Dialog / Portal）；`role="dialog"`、`aria-modal`、标题关联、Esc / 遮罩关闭、焦点圈定与归还由 Radix 提供。通过 `.cs-modalHost` portal 留在 `.cs-shell` 内；`wide` 用于复杂编辑（Bot 编辑、A/B 等，840px），body 是唯一滚动区。带 `onSubmit` 时自动用 form 包裹，footer 内主按钮用 `type="submit"`。**v0.10.1**：`busy` 请求中时 Esc / 遮罩 / 关闭按钮都不能关闭弹窗，调用方同时禁用字段与按钮。 |
| `ConfirmDialog` | `title`、`message`、`confirmLabel?`（默认「确认删除」）、`busy?`、`busyLabel?`（默认「处理中…」）、`onCancel`、`onConfirm` | 删除 / 不可恢复动作的确认。v0.10.0 起基于 `radix-ui/alert-dialog`（Radix AlertDialog）；保留 `role="dialog"` / `aria-modal="true"`、纸底取消 + `danger` 主按钮。确认后由调用方决定关闭与结果；写失败时弹窗留在原地并给错误反馈。**v0.10.1**：`busy` 时取消与确认都禁用，确认按钮显示 loading / `busyLabel`，并阻断 Esc / 遮罩 / 关闭。 |
| `Drawer` | `title`、`onClose`、`children`、`footer?` | v0.13.0 的右侧按需工作台抽屉。基于 `radix-ui/dialog`（与 `Modal` 同一 portal 留在 `.cs-shell`）；`role="dialog"`、`aria-modal="true"`、Radix 标题关联 / focus trap、Esc / 遮罩 / 标题栏关闭按钮、关闭后焦点归还原元素。`width: min(460px, 100%)`、全高，`.cs-drawerHead` / `.cs-drawerBody`（唯一滚动区）/ `.cs-drawerFoot`；不要用它做页内常驻侧栏，也不要嵌套第二套确认。 |
| `Markdown` | `text: string`、`className?` | v0.13.0 的安全 Markdown 渲染器（配套 `src/client/markdown.ts` 的 typed AST）。输出 React 语义元素：h2–h6 / p / strong / em / del / a / code / pre / ul / ol / task list / blockquote / table / hr；不 `dangerouslySetInnerHTML`，原始 HTML 转义为文本，图片只渲染为链接，链接仅允许显式 http(s) / mailto。样式由 `.cs-md*` 承担；主 Bot 回复用它，不要退回纯文本或直接写 `dangerouslySetInnerHTML`。 |

**v0.10.1 新增 `ErrorBoundary`（从 `core` 导出）：** `ErrorBoundary({ children, fallback, resetKey? })`；`fallback` 接收 `(error, reset)`。页面区和应用壳层各有一层，fallback 必须给用户可操作的「重试显示 / 重新加载页面」入口，不能返回空白。错误信息只在 UI 显示安全的 message，不记录敏感数据。

## 4. 领域组合：仍然是页面自己的部分

以下模式不是“没迁移”，而是领域语义强、组合布局特殊，继续放在页面文件中；它们应使用 kit 原子作为内部零件，不要复制一套通用按钮：

- **Skill 列表项 / Skill 文件树**：`.cs-skillItem`、`.cs-skillFileButton` 的选中态与树结构；按钮本身是 bespoke 可切换控件，靠 `aria-pressed`。
- **Skill 多选卡**：`.cs-skillPick`（checkbox + 两行说明 + stable / draft 状态）放在 `FieldGroup` 内，是领域数据展示卡片而不是通用 Button。
- **上传选择卡**：`.cs-uploadChoice` 两张卡片（ZIP / 文件夹）带图标 + 标题 + 辅助说明；用 `Button` 会破坏卡片的双行布局。
- **A/B 输出 / 评审面板**：`.cs-compareCard`、`.cs-judgePanel` 展示模型输出与评分，不是卡面基元 `Card` 的 shadow 规格。
- **主 Bot 按需问弹窗（v0.13.3，`MainQuestionDialog`）**：页面专属组合，使用 `Modal` 作为弹窗基元、`Button` / `TextInput` / `Notice` / `InlineError` 作为原子控件，`.cs-askList` / `.cs-askItem` / `.cs-askOptions` / `.cs-askOption` / `.cs-askCheck` 负责问题与选项布局。选项按钮带 `role="radio"` 或 `role="checkbox"` 与 `aria-checked`；不用它替代 kit 里的通用表单控件，也不在页面里复制 `.cs-btn` / `.cs-input` 等原子类。
- **应用外壳导航 / 品牌 / toast**：侧栏 `cs-brand`、`cs-navItem` 与 toast 是 shell 级专属元素；只保留现有样式，不升级为通用 Button。加载错误里的重试按钮使用 kit `Button`。
- **创作会话主区与按需工作台**：`.cs-createPage`、`.cs-createTop`、`.cs-createStage`、`.cs-mainChat*`、`.cs-chatMsg` / `.cs-chatBubble` / `.cs-chatFiles`、`.cs-chatComposer`、`.cs-multiSelect*`、`.cs-model*`、`.cs-md*`、`.cs-drawer*`、`.cs-workbenchPane`、`.cs-briefQueue` 是创作页专属组合布局（v0.13.0 起全宽全高会话 + 按需右侧 Drawer；旧版 `.cs-createWorkspace` / `.cs-createRail` / `.cs-railNavItem` 已删除，不得恢复成常驻侧栏）。空态只渲染起始 composer（`.cs-chatComposer--start`），不渲染 log 或欢迎文案；`.cs-mainChatLog--status` 只是无消息状态提示。卡片 / 确认 / 表单仍复用 `Card`、`Button`、`IconButton`、`Notice`、`EmptyState`、`SegmentedControl` 等 kit 原子；不要为此另起第二套全局 nav 或通用组件。
- **主 Bot 模型位（v0.13.2，`MainModelPicker`，页面内组合）**：`pages-create.tsx` 的专属交互，位于 composer `.cs-composerActions`，不提升为全局 Select（它是参考 DSH 原生 composer 的锚定下钻菜单，不是通用表单控件）。`.cs-modelPicker`（relative 锚点）内 `.cs-modelTrigger`（安静按钮：图标 + 当前模型 + 推理等级 + `.cs-modelChevron`，`aria-haspopup="menu"` / `aria-expanded` / `aria-controls` / `aria-busy`）与 `.cs-modelMenu`（`role="menu"`，向上展开、纸底柔阴影）。根 pane 的两行「模型 / 推理等级」是 `role="menuitem"`，子 pane 的返回按钮 `aria-label="返回模型设置"`；服务分组是 `role="group"` + `.cs-modelGroupLabel`；可选项是原生 button + `role="menuitemradio"` + `aria-checked`（check 用 `.cs-modelOptionCheck`），不引入 Radix Menu 依赖。trigger 的 `aria-label="主 Bot 模型：…"`；Esc 在子 pane 回根、根处关闭并把焦点还给 trigger；外部 `mousedown` / `touchstart` 关闭；Arrow 上下循环。加载 / 失败 / 空目录用 `.cs-modelMenuHint` / `.cs-modelMenuError`（role=status）与 `Button` 重试；保存中用 `Spinner`，失败保持打开；首条消息前也允许保存模型（`mainBot.sessionId: ''` 占位，不创建会话）。旧 `MainModelModal` 留在 `pages-main.tsx` 供历史 MainPage 使用，不得重新接回创作页；顶栏不得恢复「模型」按钮。

当某段页面 JSX 同时满足「跨页面使用 + 有独立交互语义 + 可以只靠现有 token 表达」时，就把它从页面提升进 UI kit，并同步本文与测试。

## 5. 上下文修饰类（允许的 className）

以下 className 只负责**位置与局部尺寸**，不改变组件语义颜色；由页面传入 kit 组件是预期用法：

| 场景 | className | 作用 |
| --- | --- | --- |
| Bot 卡编辑 icon | `cs-roleEdit` | 推到卡片右上，微调负边距 |
| 记录行动作 icon | `cs-sessionIconBtn` | 30px 紧凑方形，悬停才提亮 |
| 弹窗关闭 | `cs-modalClose`（由 Modal 内部使用） | 34px，浅纸 hover |
| composer 清空输入 | `cs-quietBtn` | 28px 文字按钮 |
| composer 发送 | `cs-composerSend` | 40px 墨绿主按钮，窄屏可伸展 |
| composer 附件 | `cs-attachBtn` | 36px 描边按钮 |
| composer 附件移除 | `cs-attachmentRemove` | 24px 圆形紧凑 icon |
| 页面堆叠 / 文案宽度 | 页面 `.cs-*Page` / `.cs-briefEditor` 等 | 只调布局或字号，不改 token 与颜色 |

规范提醒：上面这些修饰类由 `styles.ts` 的 v0.6 / v0.6.1 层统一维护。新增上下文类前先问「它能不能用已有 className 或组件 prop 表达」；不能就把规则写进 `docs/COMPONENTS.md` 与 CSS / 契约测试。

## 6. 扩展组件检查清单

- [ ] 先找 `ui-kit.tsx` 是否已有同语义组件；优先加变体，而不是复制另一个组件。
- [ ] 只用 `--cs-*` token；圆角 / 字重 / 色值对齐 [DESIGN.md](../DESIGN.md)。不新增第二套按钮或弹窗。
- [ ] API 覆盖：默认、hover、focus-visible、disabled、loading / 空 / 错误（如适用）；loading 自动禁用。
- [ ] 可访问：原生 button / input / select；仅图标有 `aria-label` + `title`；toggle 用 `aria-pressed`；Radix Switch 的 `role="switch"` / `aria-checked`；Radix Dialog / AlertDialog 的焦点圈定、Esc 与焦点归还；错误 `role="alert"`；状态 `role="status"`。
- [ ] 迁移现有页面中重复的同类写法；页面里不得留原子类手拼。
- [ ] 加 `test/client-ui-kit.test.tsx` 分支测试；确保 `test/ui-kit-contract.test.ts` 仍然通过；必要时更新 `test/design-contract.test.ts`。
- [ ] 更新本文 + DESIGN.md 的组件章节；在真实 DSH 窗口重拍受影响页面并更新 UI-ACCEPTANCE / manifest。
- [ ] `pnpm verify` 全绿后才算完成。

## 7. 版本记录

- **v0.18.0**：移除平台页与平台编辑 UI（`PlatformsPage`、`ChannelEditorModal`、`ChannelChip`、`.cs-channel*` / `.cs-platformsPage` 视觉类）；平台规范改由 3 个可选格式 Skill 承载。`MultiSelect` 与 `.cs-optionDot` 保留为通用基础组件。新增 `test/design-contract.test.ts` v0.18.0 契约。
- **v0.17.3**：新增 `ButtonLink`（原生 `<a>` 的按钮外观，与 `Button` 共用 variant / size / 图标，用于下载等必须保留链接语义的受控动作）。文件预览弹窗的「下载文件」改用 `ButtonLink` + `.cs-artifactPreviewDownload`；`.cs-artifactDownload` 仍只服务列表内 30px 图标下载。补 `test/ui-kit-contract.test.ts`、`test/client-conversation-artifacts.test.tsx`、`test/design-contract.test.ts`，真实窗口证据 `v0173-manifest.json`。
- **v0.13.4**：创作页新增页面专属「任务与交付」卡片与预览：`ConversationTaskPanel` / `ConversationTaskCard` / `TaskBriefPreviewModal` / `ArtifactPreviewModal` 复用 `Card`、`Badge`、`RoleAvatar`、`Button`、`InlineLoading`、`InlineError`、`TextButton` 语义与 `Modal` + `Markdown`（wide 840px，唯一滚动 body、footer 下载 / 关闭）。样式仅在 `styles.ts` 新增 `.cs-task*` / `.cs-deliverables*` / `.cs-artifact*` / `.cs-briefPreview*` 布局类，无新全局 token；新增 `src/client/artifacts.ts` 的 `artifactUrl` 同源 URL 构造，新增 `test/client-conversation-artifacts.test.tsx`。DESIGN.md 的 v0.13.4 必需运行时类同步更新，真实窗口证据 `v0134-manifest.json`。客户端通过 `factory.tsx` 的静默 `refreshSnapshot` 刷新任务卡；未新增 modal 原语或第二套弹窗。
- **v0.13.3**：创作页消息流新增 `.cs-chatMeta` 角色头（`.cs-chatAvatar` / `.cs-chatAuthor`）与助手浅纸卡边界；新增页面专属 `MainQuestionDialog`（`Modal` + `.cs-ask*`，`role="radio"` / `"checkbox"` + `aria-checked`、自定义回答、跳过 / 关闭、连接中禁用、失败重试），读取 `ctx.uiSession.pendingInteractions` 中主 Bot 的 `PendingQuestion` 并通过 `PendingQuestion.answer` 回传。**创作 composer 删除固定 Bot / 平台选择器**（`Select` / `MultiSelect` 不再渲染），`MultiSelect` kit 组件仍保留；`factory.tsx` 注入 `uiSession`。新增 `test/client-create-ask.test.tsx`，更新 `test/client-main-chat.test.tsx`、`test/client-create.test.tsx`、`test/client-app.test.tsx`、`test/client-resilience.test.tsx`、`test/client-bootstrap.test.ts`、DESIGN.md 与真实窗口证据 `v0133-manifest.json`。
- **v0.13.2**：创作页新增页面级 `MainModelPicker`（composer 底部安静触发器 + 向上就地菜单；模型服务分组 / 模型 / 推理等级的 `menuitemradio` 下钻、跟随 DSH 默认、加载失败重试、保存即生效、Esc 逐级返回、Arrow 循环、外部点击关闭、保存中锁定）。顶栏「模型」按钮与 `MainModelModal` 入口移出创作页（后者仅留历史 MainPage）。`mainBot.sessionId` 允许空占位以支持首条消息前预选模型，`main.model.save` 在尚无会话时只保存偏好、`main.start` / `main.chat` 首次启动沿用。更新 `src/host/studio.ts`、`src/shared/schemas.ts`、`styles.ts`、`test/client-create-model-picker.test.tsx`、`test/client-create-workspace.test.tsx`、`test/main-bot.test.ts`、`test/schemas.test.ts`、DESIGN.md 与真实窗口证据 `v0132-manifest.json`。
- **v0.13.1**：新增 `MultiSelect`（可多选 listbox 下拉，保留平台多选，替换 composer 平台胶囊）与 `chevronDown` 图标；composer 支持 Enter 发送 / Shift+Enter 换行 / IME 组合态保护、粘贴剪贴板附件（files 或 items，公用上传 / 限制 / 错误链路；纯文本粘贴不拦截）。更新 `test/client-ui-kit.test.tsx`、`test/ui-kit-contract.test.ts`、`test/client-create.test.tsx`、`test/client-app.test.tsx`、`test/client-resilience.test.tsx`、DESIGN.md 与真实窗口证据 `v0131-manifest.json`。
- **v0.13.0**：新增 `Markdown`（安全语义渲染主 Bot 回复）与 `Drawer`（Radix Dialog 右侧按需工作台，460px、Esc / 遮罩 / 焦点归还）；删除常驻 rail 布局相关依赖与空态欢迎文案；更新 `test/ui-kit-contract.test.ts`、`test/client-ui-kit.test.tsx`、`test/markdown.test.tsx`、DESIGN.md 与真实窗口证据 `v013-manifest.json`。

- **v0.6.1**：建立 `ui-kit.tsx`，新增 `Button` / `IconButton` / `Card` / `Chip` / `FieldGroup` / `FormGrid` / `TextInput` / `TextArea` / `Select` / `FileInput` / `SegmentedControl` / `Notice` / `InlineError` / `InlineLoading` / `EmptyState` / `SectionHeader` / `Spinner` / `ConfirmDialog`；把原 `core.tsx` 的 `Icon` / `Badge` / `RoleAvatar` / `ChannelChip` / `Switch` / `PageHeading` / `Field` / `Modal` 一并迁入；创作页、管理页与 shell 重试按钮迁移；加入页面不得绕过 kit 的静态契约。无视觉重设计。
- **v0.6.0**：暖纸与墨绿设计系统、互斥创作视图、浅纸弹窗与管理页重做；本 kit 冻结其视觉 / 交互基线。
