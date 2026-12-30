import { ICONS } from './icons';
import { parseMarkdown } from './markdown';
import * as RadixAlertDialog from 'radix-ui/alert-dialog';
import * as RadixDialog from 'radix-ui/dialog';
import * as RadixSwitch from 'radix-ui/switch';
import * as RadixTabs from 'radix-ui/tabs';
import * as RadixTooltip from 'radix-ui/tooltip';

const ROLE_TONES = ['#3B82F6', '#7C5CFF', '#F25F7A', '#D97706', '#0EA5A4', '#8B5CF6', '#EC4899'];

export function roleTone(role: { name: string }): string {
  const name = role.name || '';
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.codePointAt(0)!) >>> 0;
  return ROLE_TONES[hash % ROLE_TONES.length];
}

export function roleInitial(role: { name: string }): string {
  return Array.from(role.name.trim())[0] ?? 'B';
}

function cx(...parts: any[]): string {
  return parts.filter(Boolean).join(' ');
}

const SEGMENTED_CLASSES: Record<string, { group: string; item: string; active: string; count?: string }> = {
  pill: { group: 'cs-createModes', item: 'cs-createMode', active: 'cs-createMode--active', count: 'cs-createModeCount' },
  compact: { group: 'cs-recordFilters', item: 'cs-recordFilter', active: 'cs-recordFilter--active', count: 'cs-recordCount' },
  tabs: { group: 'cs-briefTabs', item: 'cs-briefTab', active: 'cs-briefTab--active' },
};

/**
 * 雕龙阁 UI kit（v0.6 暖纸与墨绿）。
 *
 * 只放跨页面可复用的原子控件与反馈组件；领域组合（Skill 列表项、文件树、
 * 上传选择卡、对比结果卡、应用外壳导航）留在页面 / shell 中。样式由
 * styles.ts 的 v0.6 token 与组件类承载，API 与变体见 docs/COMPONENTS.md。
 * React 由调用方注入，保持单份运行时。
 */
export function createUiKit(React: any) {
  const { useEffect, useId, useLayoutEffect, useRef, useState } = React;
  const VisibilityContext = React.createContext?.(true);
  const useVisibility = () => VisibilityContext && React.useContext ? React.useContext(VisibilityContext) : true;
  function VisibilityScope({ active = true, children }: any) {
    return VisibilityContext ? <VisibilityContext.Provider value={active}>{children}</VisibilityContext.Provider> : children;
  }

  function Icon({ name, size = 18, strokeWidth = 1.8 }: any) {
    const Glyph = ICONS[name] ?? ICONS.info;
    return <Glyph size={size} strokeWidth={strokeWidth} aria-hidden="true" focusable="false" style={{ display: 'block', flexShrink: 0 }} />;
  }

  function Spinner({ size = 14 }: any) {
    return <span className="cs-spinner" style={{ width: size, height: size }} />;
  }

  function buttonVariantClass(variant: string): string {
    return variant === 'primary'
      ? 'cs-btn--primary'
      : variant === 'quiet'
        ? 'cs-btn--subtle'
        : variant === 'danger'
          ? 'cs-btn--danger'
          : '';
  }

  /**
   * 标准按钮。variant 映射到 `.cs-btn` 的四级：primary / secondary / quiet / danger；
   * size=sm 映射 `.cs-btn--sm`。loading 时自动禁用并用 spinner 替换前导 icon。
   */
  function Button({
    variant = 'secondary',
    size = 'md',
    icon,
    iconAfter,
    iconSize,
    loading = false,
    loadingLabel,
    className,
    type = 'button',
    disabled = false,
    children,
    ...rest
  }: any) {
    const variantClass = buttonVariantClass(variant);
    const resolvedIconSize = iconSize ?? (size === 'sm' ? 13 : 15);
    return (
      <button
        type={type}
        className={cx('cs-btn', variantClass, size === 'sm' && 'cs-btn--sm', className)}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...rest}
      >
        {loading ? <Spinner size={size === 'sm' ? 13 : 14} /> : icon ? <Icon name={icon} size={resolvedIconSize} /> : null}
        {loading && loadingLabel ? loadingLabel : children}
        {!loading && iconAfter ? <Icon name={iconAfter} size={resolvedIconSize} /> : null}
      </button>
    );
  }

  /**
   * 链接版按钮。用于下载等必须保留原生 <a> 语义（href / download）的受控动作，
   * 与 Button 共用二级变体与尺寸；不提供 loading / disabled。
   */
  function ButtonLink({
    variant = 'secondary',
    size = 'md',
    icon,
    iconAfter,
    iconSize,
    className,
    children,
    ...rest
  }: any) {
    const resolvedIconSize = iconSize ?? (size === 'sm' ? 13 : 15);
    return (
      <a className={cx('cs-btn', buttonVariantClass(variant), size === 'sm' && 'cs-btn--sm', className)} {...rest}>
        {icon ? <Icon name={icon} size={resolvedIconSize} /> : null}
        {children}
        {iconAfter ? <Icon name={iconAfter} size={resolvedIconSize} /> : null}
      </a>
    );
  }

  /**
   * 仅图标按钮。label 必填（无障碍名），title 默认同 label；
   * 删除 / 破坏性操作使用 tone="danger"。
   */
  function IconButton({
    icon,
    label,
    title,
    tone = 'default',
    iconSize = 14,
    className,
    type = 'button',
    disabled = false,
    loading = false,
    badge,
    ...rest
  }: any) {
    return (
      <button
        type={type}
        className={cx('cs-iconButton', tone === 'danger' && 'cs-iconButton--danger', className)}
        aria-label={label}
        title={title ?? label}
        disabled={disabled || loading}
        aria-busy={loading ? 'true' : undefined}
        {...rest}
      >
        {loading ? <Spinner size={iconSize} /> : <Icon name={icon} size={iconSize} />}
        {badge !== undefined && badge !== null && badge !== '' ? <span className="cs-iconButtonBadge" aria-hidden="true">{badge}</span> : null}
      </button>
    );
  }

  /** 纸张卡面基元：默认 article，可用 as 切换语义标签；专属排版由 className 扩展。 */
  function Card({ as: Tag = 'article', className, children, ...rest }: any) {
    return <Tag className={cx('cs-surface', className)} {...rest}>{children}</Tag>;
  }

  function Badge({ tone = 'neutral', icon, children, className, ...rest }: any) {
    return (
      <span className={cx('cs-badge', `cs-badge--${tone}`, icon && 'cs-badge--icon', className)} {...rest}>
        {icon ? <Icon name={icon} size={12} /> : null}
        {children}
      </span>
    );
  }

  /** 静态胶囊标签；带色点时用 tone + dot，图标标签用 icon，区别于可点击的 toggle。 */
  function Chip({ tone, small = false, dot = false, icon, className, children, ...rest }: any) {
    return (
      <span
        className={cx('cs-chip', small && 'cs-chip--sm', icon && 'cs-chip--icon', className)}
        style={tone ? { '--cs-tone': tone } as any : undefined}
        {...rest}
      >
        {icon ? <Icon name={icon} size={small ? 11 : 12} /> : dot ? <span className="cs-chipIcon" /> : null}
        {children}
      </span>
    );
  }

  function RoleAvatar({ role, size = 'sm' }: any) {
    const modifier = size === 'big' ? ' cs-avatar--big' : size === 'role' ? ' cs-avatar--role' : '';
    return (
      <span
        className={`cs-avatar${modifier}`}
        style={{ '--cs-tone': roleTone(role) } as any}
        title={role.name}
        aria-label={role.name}
      >
        {roleInitial(role)}
      </span>
    );
  }

  function Switch({ checked, onChange, label, disabled = false, className, ...rest }: any) {
    return (
      <RadixSwitch.Root
        checked={checked}
        onCheckedChange={(next: boolean) => onChange?.(next)}
        className={cx('cs-switch', checked && 'cs-switch--on', className)}
        disabled={disabled}
        {...rest}
      >
        <span className="cs-switchTrack"><span className="cs-switchThumb" /></span>
        <span>{label}</span>
      </RadixSwitch.Root>
    );
  }

  function PageHeading({ title, description, actions }: any) {
    return (
      <header className="cs-viewHead">
        <div className="cs-viewTitleRow">
          <div className="cs-viewTitleBlock">
            <h1 className="cs-viewTitle">{title}</h1>
            {description ? <p className="cs-viewSub">{description}</p> : null}
          </div>
        </div>
        {actions ? <div className="cs-headActions">{actions}</div> : null}
      </header>
    );
  }

  /** 表单字段外壳：可见 label + 控件 + 可选 hint。控件可用 TextInput / TextArea / Select。 */
  function Field({ label, hint, children, className }: any) {
    return (
      <label className={cx('cs-field', className)}>
        {label ? <span className="cs-fieldLabel">{label}</span> : null}
        {children}
        {hint ? <span className="cs-fieldHint">{hint}</span> : null}
      </label>
    );
  }

  /** 非单一控件的字段组（例如多选卡）：同样是可见 label + 自定义内容，但不包成 label 元素。 */
  function FieldGroup({ label, children, className }: any) {
    return (
      <div className={cx('cs-field', className)}>
        {label ? <span className="cs-fieldLabel">{label}</span> : null}
        {children}
      </div>
    );
  }

  function FormGrid({ children, className }: any) {
    return <div className={cx('cs-formGrid', className)}>{children}</div>;
  }

  function TextInput({ className, ...rest }: any) {
    return <input className={cx('cs-input', className)} {...rest} />;
  }

  function TextArea({ className, ...rest }: any) {
    return <textarea className={cx('cs-textarea', className)} {...rest} />;
  }

  /**
   * 原生 select。页面普遍把 <option> 直接作为 children（含条件渲染 / 分组），
   * 测试与表单也依赖 onChange 的 event.target.value 和未展开时的 option 语义；
   * 因此这里暂不换成 Radix Select，交互原语迁移范围以 Modal / ConfirmDialog / Switch 为准。
   */
  function Select({ className, children, ...rest }: any) {
    return <select className={cx('cs-select', className)} {...rest}>{children}</select>;
  }

  /**
   * 多选下拉：一个 trigger + role=listbox 的选项列表。保留多选能力但不再
   * 在 composer 上占用一排胶囊；Esc 关闭并把焦点还给 trigger，外部 pointerdown
   * 关闭。多选可选项使用；单选仍用原生 Select。
   */
  function MultiSelect({ ariaLabel, value = [], onChange, options = [], placeholder = '由 Bot 选择', disabled = false, className }: any) {
    const [open, setOpen] = useState(false);
    const rootRef = useRef(null);
    const triggerRef = useRef(null);
    const listId = useId();
    const selected = value ?? [];
    const chosen = options.filter((option: any) => selected.includes(option.value));
    const summary = chosen.length ? chosen.map((option: any) => option.label).join('、') : placeholder;
    useEffect(() => {
      if (!open) return;
      function handleOutside(event: any) {
        if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false);
      }
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('touchstart', handleOutside);
      return () => {
        document.removeEventListener('mousedown', handleOutside);
        document.removeEventListener('touchstart', handleOutside);
      };
    }, [open]);
    useEffect(() => {
      if (disabled) setOpen(false);
    }, [disabled]);
    function onKeyDown(event: any) {
      if (event.key === 'Escape' && open) {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        if (triggerRef.current) (triggerRef.current as any).focus();
      }
    }
    function toggle(id: string) {
      onChange(selected.includes(id) ? selected.filter((item: string) => item !== id) : [...selected, id]);
    }
    return (
      <div ref={rootRef} className={cx('cs-multiSelect', className)} onKeyDown={onKeyDown}>
        <button
          type="button"
          ref={triggerRef}
          className="cs-multiSelectButton"
          aria-label={ariaLabel}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listId}
          title={summary}
          disabled={disabled}
          onClick={() => setOpen(current => !current)}
        >
          <span className="cs-multiSelectValue">{summary}</span>
          <span className="cs-multiSelectArrow"><Icon name="chevronDown" size={14} /></span>
        </button>
        {open ? (
          <div className="cs-multiSelectMenu" id={listId} role="listbox" aria-label={ariaLabel} aria-multiselectable="true">
            {options.map((option: any) => {
              const active = selected.includes(option.value);
              return (
                <button
                  type="button"
                  key={option.value}
                  className={cx('cs-multiSelectOption', active && 'cs-multiSelectOption--active')}
                  role="option"
                  aria-selected={active}
                  onClick={() => toggle(option.value)}
                >
                  <span className="cs-multiSelectCheck" aria-hidden="true">{active ? <Icon name="check" size={13} /> : null}</span>
                  {option.color ? <span className="cs-optionDot" style={{ '--cs-tone': option.color } as any} aria-hidden="true" /> : null}
                  <span className="cs-multiSelectLabel">{option.label}</span>
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
    );
  }

  /** 隐藏的文件 input；通过 label 暴露可访问名，ref 用 inputRef 传入。 */
  function FileInput({ label, inputRef, className, ...rest }: any) {
    return <input ref={inputRef} className={cx('cs-fileInput', className)} aria-label={label} {...rest} />;
  }

  /**
   * 分段选择：pill = 视图切换（待确认/新创作），compact = 带计数的筛选，
   * tabs = 多任务书间的胶囊选择。所有变体都输出 aria-pressed 原生 button。
   */
  function SegmentedControl({ ariaLabel, value, onChange, items, variant = 'pill', className }: any) {
    const styles = SEGMENTED_CLASSES[variant];
    return (
      <div className={cx(styles.group, className)} role="group" aria-label={ariaLabel}>
        {items.map((item: any) => {
          const active = item.value === value;
          return (
            <button
              type="button"
              key={item.value}
              className={cx(styles.item, active && styles.active)}
              aria-pressed={active}
              onClick={() => onChange(item.value)}
            >
              {item.label}{styles.count && item.count !== undefined ? <span className={styles.count}>{item.count}</span> : null}
            </button>
          );
        })}
      </div>
    );
  }

  /** 页内提示条：warn 用暖褐边与警示图标；action 放一个低优先级按钮。 */
  function TooltipBody({ heading, children }: any) {
    return <>
      {heading ? <span className="cs-tooltipTitle">{heading}</span> : null}
      <span className="cs-tooltipText">{children}</span>
    </>;
  }

  /** 悬停 / 聚焦提示；简单说明优先用 InfoTip 图标，不把说明常驻为正文。 */
  function Tooltip({ content, children, side = 'top', align = 'center', heading, delayDuration = 250 }: any) {
    const hostRef = useRef(null);
    const [container, setContainer] = useState(null);
    useLayoutEffect(() => { setContainer(hostRef.current); }, [Boolean(content)]);
    if (!content) return children;
    return (
      <>
        <RadixTooltip.Provider delayDuration={delayDuration}>
          <RadixTooltip.Root>
            <RadixTooltip.Trigger asChild><span className="cs-tooltipTrigger">{children}</span></RadixTooltip.Trigger>
            <RadixTooltip.Portal container={container}>
              <RadixTooltip.Content className="cs-tooltip" side={side} align={align} sideOffset={6} collisionPadding={8}>
                <TooltipBody heading={heading}>{content}</TooltipBody>
                <RadixTooltip.Arrow className="cs-tooltipArrow" />
              </RadixTooltip.Content>
            </RadixTooltip.Portal>
          </RadixTooltip.Root>
        </RadixTooltip.Provider>
        <div ref={hostRef} className="cs-tooltipHost" />
      </>
    );
  }

  /** 图标化的说明入口：label 必填作无障碍名；内容在悬停、聚焦或点击时展示。 */
  function InfoTip({ label, children, side = 'top', align = 'center', heading, className, iconSize = 13, delayDuration = 250 }: any) {
    const [open, setOpen] = useState(false);
    const hostRef = useRef(null);
    const [container, setContainer] = useState(null);
    useLayoutEffect(() => { setContainer(hostRef.current); }, []);
    return (
      <>
        <RadixTooltip.Provider delayDuration={delayDuration}>
          <RadixTooltip.Root open={open} onOpenChange={setOpen}>
            <RadixTooltip.Trigger asChild>
              <button
                type="button"
                className={cx('cs-iconButton', 'cs-infoTip', className)}
                aria-label={label}
                title={label}
                onClick={() => setOpen(true)}
              >
                <Icon name="info" size={iconSize} />
              </button>
            </RadixTooltip.Trigger>
            <RadixTooltip.Portal container={container}>
              <RadixTooltip.Content className="cs-tooltip" side={side} align={align} sideOffset={6} collisionPadding={8}>
                <TooltipBody heading={heading}>{children}</TooltipBody>
                <RadixTooltip.Arrow className="cs-tooltipArrow" />
              </RadixTooltip.Content>
            </RadixTooltip.Portal>
          </RadixTooltip.Root>
        </RadixTooltip.Provider>
        <div ref={hostRef} className="cs-tooltipHost" />
      </>
    );
  }

  /** 图标 + 数值的概览项；用于替代「模型服务 3 / 凭据就绪 2/3」这类平铺文本。 */
  function Stat({ icon, label, value, tone, title, className, ...rest }: any) {
    return (
      <span
        className={cx('cs-stat', className)}
        title={title}
        style={tone ? { '--cs-tone': tone } as any : undefined}
        {...rest}
      >
        {icon ? <span className="cs-statIcon"><Icon name={icon} size={15} /></span> : null}
        <span className="cs-statCopy">
          <span className="cs-statLabel">{label}</span>{' '}
          <span className="cs-statValue">{value}</span>
        </span>
      </span>
    );
  }

  /** Radix Tabs 封装：正确 tablist / tab / tabpanel 语义，图标 + 文本触发。 */
  function Tabs({ ariaLabel, value, onChange, items, children, className }: any) {
    return (
      <RadixTabs.Root className={cx('cs-tabsRoot', className)} value={value} onValueChange={onChange}>
        <RadixTabs.List className="cs-tabs" aria-label={ariaLabel}>
          {items.map((item: any) => (
            <RadixTabs.Trigger key={item.value} value={item.value} className="cs-tab" title={item.title} onClick={() => onChange?.(item.value)}>
              {item.icon ? <Icon name={item.icon} size={14} /> : null}
              <span>{item.label}</span>
              {item.count !== undefined && item.count !== null ? <span className="cs-tabCount">{item.count}</span> : null}
            </RadixTabs.Trigger>
          ))}
        </RadixTabs.List>
        {children}
      </RadixTabs.Root>
    );
  }

  function TabPanel({ value, children, className, ...rest }: any) {
    return <RadixTabs.Content value={value} className={cx('cs-tabPanel', className)} {...rest}>{children}</RadixTabs.Content>;
  }

  function normalizeHintTone(tone: any) {
    if (tone === 'warn' || tone === 'warning') return 'warning';
    if (tone === 'danger' || tone === 'error') return 'error';
    if (tone === 'ok' || tone === 'success') return 'success';
    if (tone === 'neutral') return 'neutral';
    return 'info';
  }

  function defaultHintIcon(tone: string) {
    if (tone === 'warning' || tone === 'error') return 'alert';
    if (tone === 'success') return 'check';
    return 'info';
  }

  /** 页内提示：tone 表达类型，prominence 表达重要性（quiet 低干扰状态 / inline 默认上下文提示 / strong 需要行动的高优先级提示）。 */
  function Notice({ tone = 'warning', prominence = 'inline', icon, action, children, className, live }: any) {
    const normalized = normalizeHintTone(tone);
    const quiet = prominence === 'quiet';
    const strong = prominence === 'strong';
    const assertive = normalized === 'error' || (normalized === 'warning' && strong);
    return (
      <div
        className={cx('cs-inlineNotice', `cs-inlineNotice--${normalized}`, quiet && 'cs-inlineNotice--quiet', strong && 'cs-inlineNotice--strong', className)}
        role={assertive ? 'alert' : 'status'}
        aria-live={live ?? (quiet ? 'off' : assertive ? 'assertive' : 'polite')}
      >
        <Icon name={icon ?? defaultHintIcon(normalized)} size={15} />
        <span>{children}</span>
        {action ?? null}
      </div>
    );
  }

  /** 全局一次性反馈；由壳层计时自动关闭，不承载需要持续阅读或持续操作的内容。 */
  function Toast({ tone = 'info', icon, children, className }: any) {
    const normalized = normalizeHintTone(tone);
    const assertive = normalized === 'error';
    return (
      <div className={cx('cs-toast', `cs-toast--${normalized}`, className)} role={assertive ? 'alert' : 'status'} aria-live={assertive ? 'assertive' : 'polite'}>
        <span className="cs-toastIcon"><Icon name={icon ?? defaultHintIcon(normalized)} size={12} /></span>
        <span className="cs-toastBody">{children}</span>
      </div>
    );
  }

  function InlineError({ children, className }: any) {
    return <div className={cx('cs-uploadError', className)} role="alert">{children}</div>;
  }

  function InlineLoading({ label, className }: any) {
    return <div className={cx('cs-inlineLoading', className)} role="status"><Spinner size={22} /> {label}</div>;
  }

  /**
   * Render boundary for both the shell and the active page. A render error in
   * one page must never leave the DSH plugin slot blank: the fallback stays in
   * the warm-paper shell and offers retry / reload actions.
   */
  class RenderBoundary extends React.Component {
    state: { error: unknown } = { error: null };

    static getDerivedStateFromError(error: unknown) {
      return { error };
    }

    componentDidUpdate(previous: any) {
      if (previous.resetKey !== this.props.resetKey && this.state.error) {
        this.setState({ error: null });
      }
    }

    render() {
      if (this.state.error) {
        return typeof this.props.fallback === 'function'
          ? this.props.fallback(this.state.error, () => this.setState({ error: null }))
          : null;
      }
      return this.props.children;
    }
  }

  function ErrorBoundary({ children, fallback, resetKey }: any) {
    return React.createElement(RenderBoundary, { fallback, resetKey }, children);
  }

  /** 空态：可给 icon + title + description；inline 用于弹窗内部，children 放附加说明。 */
  function EmptyState({ icon, title, description, inline = false, className, children }: any) {
    return (
      <div className={cx('cs-empty', inline && 'cs-empty--inline', className)}>
        {icon ? <span className="cs-emptyIcon"><Icon name={icon} size={22} /></span> : null}
        {title ? <div className="cs-emptyTitle">{title}</div> : null}
        {description ? <div className="cs-emptyText">{description}</div> : null}
        {children}
      </div>
    );
  }

  function SectionHeader({ title, actions, className }: any) {
    return (
      <header className={cx('cs-sectionHead', className)}>
        <h2 className="cs-sectionTitle">{title}</h2>
        {actions}
      </header>
    );
  }

  /** Safe Markdown subset for model replies: semantic elements only, never HTML. */
  function Markdown({ text, className }: any) {
    const renderInline = (nodes: any[], prefix: string): any[] => nodes.map((node, index) => {
      const key = `${prefix}-${index}`;
      if (node.type === 'text') return <React.Fragment key={key}>{node.text}</React.Fragment>;
      if (node.type === 'code') return <code key={key}>{node.text}</code>;
      if (node.type === 'strong') return <strong key={key}>{renderInline(node.children, key)}</strong>;
      if (node.type === 'em') return <em key={key}>{renderInline(node.children, key)}</em>;
      if (node.type === 'del') return <del key={key}>{renderInline(node.children, key)}</del>;
      if (node.type === 'link') {
        return node.href
          ? <a key={key} className="cs-mdLink" href={node.href} title={node.href} target="_blank" rel="noopener noreferrer">{renderInline(node.children, key)}</a>
          : <span key={key} className="cs-mdLinkText">{renderInline(node.children, key)}</span>;
      }
      if (node.type === 'image') {
        if (!node.src) {
          return node.href
            ? <a key={key} className="cs-mdLink" href={node.href} title={node.href} target="_blank" rel="noopener noreferrer">{node.alt || '图片'}</a>
            : <span key={key} className="cs-mdImageFallback">{node.alt || '图片'}</span>;
        }
        return (
          <span key={key} className="cs-mdImageWrap">
            <a href={node.src} target="_blank" rel="noopener noreferrer" title={node.alt}>
              <img src={node.src} alt={node.alt} loading="lazy" referrerPolicy="no-referrer" />
            </a>
          </span>
        );
      }
      return null;
    });

    const renderBlocks = (blocks: any[], prefix: string): any[] => blocks.map((block, index) => {
      const key = `${prefix}-${index}`;
      if (block.type === 'heading') {
        const Heading = `h${Math.min(block.level + 1, 6)}` as any;
        return <Heading key={key}>{renderInline(block.inlines, key)}</Heading>;
      }
      if (block.type === 'code') {
        return (
          <div className="cs-mdCode" key={key}>
            {block.lang ? <div className="cs-mdCodeLang">{block.lang}</div> : null}
            <pre tabIndex={0} aria-label={block.lang ? `${block.lang} 代码块` : '代码块'}>
              <code>{block.code}</code>
            </pre>
          </div>
        );
      }
      if (block.type === 'list') {
        const items = block.items.map((item: any, itemIndex: number) => {
          const itemKey = `${key}-${itemIndex}`;
          if (item.checked !== null) {
            return (
              <li key={itemKey} className="cs-mdTask" data-checked={item.checked ? 'true' : 'false'}>
                <span className="cs-mdCheck" aria-hidden="true" />
                <span>{renderInline(item.inlines, itemKey)}</span>
              </li>
            );
          }
          return <li key={itemKey}>{renderInline(item.inlines, itemKey)}</li>;
        });
        return block.ordered
          ? <ol key={key} start={block.start}>{items}</ol>
          : <ul key={key}>{items}</ul>;
      }
      if (block.type === 'blockquote') {
        return <blockquote key={key}>{renderBlocks(block.children, key)}</blockquote>;
      }
      if (block.type === 'table') {
        return (
          <div className="cs-mdTableWrap" key={key}>
            <table>
              <thead>
                <tr>
                  {block.head.map((cell: any[], cellIndex: number) => (
                    <th key={cellIndex} scope="col" style={{ textAlign: block.align[cellIndex] ?? 'left' }}>
                      {renderInline(cell, `${key}-h-${cellIndex}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row: any[][], rowIndex: number) => (
                  <tr key={rowIndex}>
                    {row.map((cell: any[], cellIndex: number) => (
                      <td key={cellIndex} style={{ textAlign: block.align[cellIndex] ?? 'left' }}>
                        {renderInline(cell, `${key}-r-${rowIndex}-${cellIndex}`)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }
      if (block.type === 'image') {
        if (!block.src) {
          return block.href
            ? <p key={key}><a className="cs-mdLink" href={block.href} title={block.href} target="_blank" rel="noopener noreferrer">{block.alt || '图片'}</a></p>
            : <p key={key} className="cs-mdImageFallback">{block.alt || '图片'}</p>;
        }
        return (
          <figure className="cs-mdFigure" key={key}>
            <a className="cs-mdFigureLink" href={block.src} target="_blank" rel="noopener noreferrer" title={block.alt}>
              <img src={block.src} alt={block.alt} loading="lazy" referrerPolicy="no-referrer" />
            </a>
            {block.alt ? <figcaption>{block.alt}</figcaption> : null}
          </figure>
        );
      }
      if (block.type === 'rule') return <hr key={key} />;
      return <p key={key}>{renderInline(block.inlines ?? [], key)}</p>;
    });

    const blocks = parseMarkdown(String(text ?? ''));
    return <div className={cx('cs-md', className)}>{renderBlocks(blocks, 'md')}</div>;
  }

  /**
   * Radix Dialog / AlertDialog 的共同外壳：portal 挂到 Modal 原位置的宿主节点，
   * 让内容仍处于页面 `.cs-shell` 子树内，继承暖纸 token 与 `.cs-modal*` 样式。
   * ConfirmDialog 用 AlertDialog 的模态语义（初始聚焦取消、显式确认），同时保留
   * `role="dialog"` 与既有 `aria-modal` / `.cs-modal*` 契约，避免页面与测试查询变化。
   */
  function ModalFrame({
    kind = 'dialog',
    title,
    subtitle,
    description,
    onClose,
    children,
    footer,
    onSubmit,
    wide = false,
    initialFocusSelector,
    busy = false,
  }: any) {
    const Part: any = kind === 'alert' ? RadixAlertDialog : RadixDialog;
    const visible = useVisibility();
    const hostRef = useRef(null);
    const contentRef = useRef(null);
    const previousFocusRef = useRef(null);
    const [container, setContainer] = useState(null);
    const closeRef = useRef(onClose);
    closeRef.current = onClose;
    const busyRef = useRef(Boolean(busy));
    busyRef.current = Boolean(busy);

    useLayoutEffect(() => {
      setContainer(hostRef.current);
    }, [visible]);

    function onOpenAutoFocus(event: any) {
      if (previousFocusRef.current == null) {
        previousFocusRef.current = typeof document !== 'undefined' ? document.activeElement : null;
      }
      if (initialFocusSelector) {
        const target = contentRef.current?.querySelector(initialFocusSelector);
        if (target && typeof target.focus === 'function') {
          event.preventDefault();
          target.focus();
        }
      }
    }

    function onCloseAutoFocus(event: any) {
      event.preventDefault();
      const previous: any = previousFocusRef.current;
      if (previous && typeof previous.focus === 'function' && previous.isConnected !== false) previous.focus();
    }

    const body = (
      <>
        <div className="cs-modalBody">
          {description ? <Part.Description asChild>{description}</Part.Description> : null}
          {children}
        </div>
        {footer ? <div className="cs-modalFoot">{footer}</div> : null}
      </>
    );

    if (!visible) return null;
    return (
      <div ref={hostRef} className="cs-modalHost" style={{ display: 'contents' }}>
        {container ? (
          <Part.Root open onOpenChange={(open: boolean) => { if (!open && !busyRef.current) closeRef.current?.(); }}>
            <Part.Portal container={container}>
              <Part.Overlay
                className="cs-modalBackdrop"
                onMouseDown={(event: any) => { if (event.target === event.currentTarget && !busyRef.current) closeRef.current?.(); }}
              >
                <Part.Content
                  ref={contentRef}
                  className={cx('cs-modal', wide && 'cs-modal--wide')}
                  role="dialog"
                  aria-modal="true"
                  onOpenAutoFocus={onOpenAutoFocus}
                  onCloseAutoFocus={onCloseAutoFocus}
                >
                  <div className="cs-modalHead">
                    <div>
                      <Part.Title asChild>
                        <div className="cs-modalTitle">{title}</div>
                      </Part.Title>
                      {subtitle ? (
                        <Part.Description asChild>
                          <div className="cs-modalSubtitle">{subtitle}</div>
                        </Part.Description>
                      ) : null}
                    </div>
                    <IconButton icon="close" label="关闭" iconSize={17} className="cs-modalClose" onClick={onClose} disabled={busy} />
                  </div>
                  {onSubmit ? (
                    <form
                      className="cs-modalForm"
                      onSubmit={(event: any) => {
                        event.preventDefault();
                        onSubmit(event);
                      }}
                    >
                      {body}
                    </form>
                  ) : body}
                </Part.Content>
              </Part.Overlay>
            </Part.Portal>
          </Part.Root>
        ) : null}
      </div>
    );
  }

  function Modal(props: any) {
    return <ModalFrame kind="dialog" {...props} />;
  }

  /** Right-side workbench sheet: on-demand, focus-trapped, Esc/backdrop close. */
  function Drawer({ title, onClose, children, footer }: any) {
    const visible = useVisibility();
    const hostRef = useRef(null);
    const [container, setContainer] = useState(null);
    const closeRef = useRef(onClose);
    const previousFocusRef = useRef(null);
    closeRef.current = onClose;
    useLayoutEffect(() => {
      setContainer(hostRef.current);
    }, [visible]);
    function onOpenAutoFocus() {
      if (previousFocusRef.current == null) {
        previousFocusRef.current = typeof document !== 'undefined' ? document.activeElement : null;
      }
    }
    function onCloseAutoFocus(event: any) {
      event.preventDefault();
      const previous: any = previousFocusRef.current;
      if (previous && typeof previous.focus === 'function' && previous.isConnected !== false) previous.focus();
    }
    if (!visible) return null;
    return (
      <div ref={hostRef} className="cs-modalHost" style={{ display: 'contents' }}>
        {container ? (
          <RadixDialog.Root open onOpenChange={(open: boolean) => { if (!open) closeRef.current?.(); }}>
            <RadixDialog.Portal container={container}>
              <RadixDialog.Overlay
                className="cs-drawerBackdrop"
                onMouseDown={(event: any) => { if (event.target === event.currentTarget) closeRef.current?.(); }}
              >
                <RadixDialog.Content
                  className="cs-drawer"
                  role="dialog"
                  aria-modal="true"
                  onOpenAutoFocus={onOpenAutoFocus}
                  onCloseAutoFocus={onCloseAutoFocus}
                >
                  <div className="cs-drawerHead">
                    <RadixDialog.Title asChild>
                      <div className="cs-drawerTitle">{title}</div>
                    </RadixDialog.Title>
                    <IconButton icon="close" label="关闭" iconSize={17} className="cs-modalClose" onClick={onClose} />
                  </div>
                  <div className="cs-drawerBody">{children}</div>
                  {footer ? <div className="cs-drawerFoot">{footer}</div> : null}
                </RadixDialog.Content>
              </RadixDialog.Overlay>
            </RadixDialog.Portal>
          </RadixDialog.Root>
        ) : null}
      </div>
    );
  }

  /** 删除 / 不可恢复动作的统一确认弹窗。点击确认不会自动关闭，由调用方的写结果决定。 */
  function ConfirmDialog({ title, message, confirmLabel = '确认删除', onCancel, onConfirm, busy = false, busyLabel = '处理中…' }: any) {
    return (
      <ModalFrame
        kind="alert"
        title={title}
        description={<p className="cs-confirmText">{message}</p>}
        onClose={onCancel}
        busy={busy}
        initialFocusSelector="[data-cs-confirm-cancel]"
        footer={(
          <>
            <Button data-cs-confirm-cancel="" onClick={onCancel} disabled={busy}>取消</Button>
            <Button variant="danger" onClick={onConfirm} loading={busy} loadingLabel={busyLabel} disabled={busy}>{confirmLabel}</Button>
          </>
        )}
      />
    );
  }

  return {
    VisibilityScope,
    Icon,
    Spinner,
    Button,
    ButtonLink,
    IconButton,
    Card,
    Badge,
    Chip,
    RoleAvatar,
    Switch,
    PageHeading,
    Field,
    FieldGroup,
    FormGrid,
    TextInput,
    TextArea,
    Select,
    MultiSelect,
    FileInput,
    SegmentedControl,
    Tooltip,
    InfoTip,
    Stat,
    Tabs,
    TabPanel,
    Notice,
    Toast,
    InlineError,
    InlineLoading,
    ErrorBoundary,
    EmptyState,
    SectionHeader,
    Modal,
    Drawer,
    Markdown,
    ConfirmDialog,
  };
}
