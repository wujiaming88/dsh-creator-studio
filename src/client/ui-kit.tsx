import { ICON_PATHS } from './icons';
import * as RadixAlertDialog from 'radix-ui/alert-dialog';
import * as RadixDialog from 'radix-ui/dialog';
import * as RadixSwitch from 'radix-ui/switch';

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
  const { useLayoutEffect, useRef, useState } = React;

  function Icon({ name, size = 18 }: any) {
    const paths = ICON_PATHS[name] ?? ICON_PATHS.info;
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
        style={{ display: 'block', flexShrink: 0 }}
      >
        {paths.map((d: string, index: number) => <path key={index} d={d} />)}
      </svg>
    );
  }

  function Spinner({ size = 14 }: any) {
    return <span className="cs-spinner" style={{ width: size, height: size }} />;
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
    const variantClass = variant === 'primary'
      ? 'cs-btn--primary'
      : variant === 'quiet'
        ? 'cs-btn--subtle'
        : variant === 'danger'
          ? 'cs-btn--danger'
          : '';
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
    ...rest
  }: any) {
    return (
      <button
        type={type}
        className={cx('cs-iconButton', tone === 'danger' && 'cs-iconButton--danger', className)}
        aria-label={label}
        title={title ?? label}
        disabled={disabled}
        {...rest}
      >
        <Icon name={icon} size={iconSize} />
      </button>
    );
  }

  /** 纸张卡面基元：默认 article，可用 as 切换语义标签；专属排版由 className 扩展。 */
  function Card({ as: Tag = 'article', className, children, ...rest }: any) {
    return <Tag className={cx('cs-surface', className)} {...rest}>{children}</Tag>;
  }

  function Badge({ tone = 'neutral', children }: any) {
    return <span className={`cs-badge cs-badge--${tone}`}>{children}</span>;
  }

  /** 静态胶囊标签；带平台色点时用 tone + dot，区别于可点击的 toggle。 */
  function Chip({ tone, small = false, dot = false, className, children, ...rest }: any) {
    return (
      <span
        className={cx('cs-chip', small && 'cs-chip--sm', className)}
        style={tone ? { '--cs-tone': tone } as any : undefined}
        {...rest}
      >
        {dot ? <span className="cs-chipIcon" /> : null}
        {children}
      </span>
    );
  }

  function ChannelChip({ channel, small = false }: any) {
    return <Chip small={small} tone={channel.color} dot>{channel.name}</Chip>;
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
  function Notice({ tone = 'warn', icon, action, children, className }: any) {
    const warn = tone === 'warn';
    return (
      <div className={cx('cs-inlineNotice', warn && 'cs-inlineNotice--warn', className)} role="status">
        <Icon name={icon ?? (warn ? 'alert' : 'info')} size={15} />
        <span>{children}</span>
        {action ?? null}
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
    }, []);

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
    Icon,
    Spinner,
    Button,
    IconButton,
    Card,
    Badge,
    Chip,
    ChannelChip,
    RoleAvatar,
    Switch,
    PageHeading,
    Field,
    FieldGroup,
    FormGrid,
    TextInput,
    TextArea,
    Select,
    FileInput,
    SegmentedControl,
    Notice,
    InlineError,
    InlineLoading,
    ErrorBoundary,
    EmptyState,
    SectionHeader,
    Modal,
    ConfirmDialog,
  };
}
