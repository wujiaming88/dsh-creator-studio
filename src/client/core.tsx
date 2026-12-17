import type { ChannelPack, Project, Skill } from '../shared/types';
import { ICON_PATHS } from './icons';
import { clipText, previewText, relativeTime, statusOf } from './format';

export const FALLBACK_CHANNEL: ChannelPack = {
  id: 'unknown',
  name: '未知渠道',
  platform: '',
  format: '',
  color: '#6b7280',
  context: '',
  revision: 0,
  updatedAt: '',
};

export function channelFor(channels: ChannelPack[], id: string | undefined | null): ChannelPack {
  return channels.find(channel => channel.id === id) ?? channels[0] ?? FALLBACK_CHANNEL;
}

export function stableContentOf(skill: Skill): string {
  return skill.versions.find(version => version.version === skill.stableVersion)?.content ?? '';
}

export function isSkillDraftChanged(skill: Skill): boolean {
  return skill.draft.trim() !== stableContentOf(skill).trim();
}

const ROLE_TONES = ['#3B82F6', '#7C5CFF', '#F25F7A', '#D97706', '#0EA5A4', '#8B5CF6', '#EC4899'];

export function roleTone(role: { name: string }): string {
  const name = role.name || '';
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.codePointAt(0)!) >>> 0;
  return ROLE_TONES[hash % ROLE_TONES.length];
}

export function roleInitial(role: { name: string }): string {
  return Array.from(role.name.trim())[0] ?? '岗';
}

export function createCore(React: any) {
  const { useEffect, useId, useRef } = React;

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

  function Badge({ tone = 'neutral', children }: any) {
    return <span className={`cs-badge cs-badge--${tone}`}>{children}</span>;
  }

  function StatusBadge({ status }: any) {
    const meta = statusOf(status);
    return <Badge tone={meta.tone}>{meta.label}</Badge>;
  }

  function RoleAvatar({ role, size = 'sm' }: any) {
    const modifier = size === 'big' ? ' cs-avatar--big' : size === 'role' ? ' cs-avatar--role' : '';
    const tone = roleTone(role);
    return (
      <span
        className={`cs-avatar${modifier}`}
        style={{ '--cs-tone': tone } as any}
        title={role.name}
        aria-label={role.name}
      >
        {roleInitial(role)}
      </span>
    );
  }

  function ChannelChip({ channel, small = false }: any) {
    return (
      <span
        className={`cs-chip${small ? ' cs-chip--sm' : ''}`}
        style={{ '--cs-tone': channel.color } as any}
      >
        <span className="cs-chipIcon" />
        {channel.name}
      </span>
    );
  }

  function SegmentedControl({ label, value, options, onChange }: any) {
    return (
      <div className="cs-segmented" role="group" aria-label={label}>
        {options.map((option: any) => {
          const active = option.value === value;
          return (
            <button
              type="button"
              key={option.value}
              className={`cs-segment${active ? ' cs-segment--active' : ''}`}
              aria-pressed={active}
              onClick={() => onChange(option.value)}
            >
              {option.icon ? <Icon name={option.icon} size={14} /> : null}
              <span>{option.label}</span>
              {option.count !== undefined ? <span className="cs-segmentCount">{option.count}</span> : null}
            </button>
          );
        })}
      </div>
    );
  }

  function Switch({ checked, onChange, label, disabled = false }: any) {
    return (
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        className={`cs-switch${checked ? ' cs-switch--on' : ''}`}
        onClick={() => { if (!disabled) onChange(!checked); }}
        disabled={disabled}
      >
        <span className="cs-switchTrack"><span className="cs-switchThumb" /></span>
        <span>{label}</span>
      </button>
    );
  }

  function ScoreRing({ score }: any) {
    const safe = Math.max(0, Math.min(100, Number(score) || 0));
    const tone = safe >= 85 ? 'var(--cs-success)' : safe >= 60 ? 'var(--cs-warn)' : 'var(--cs-error)';
    return (
      <div
        className="cs-scoreRing"
        style={{ '--cs-tone': tone, '--cs-score': `${safe}%` } as any}
        role="img"
        aria-label={`审稿评分 ${safe} 分`}
      >
        <div className="cs-scoreInner">
          <span className="cs-scoreValue">{safe}</span>
          <span className="cs-scoreLabel">/100</span>
        </div>
      </div>
    );
  }

  function ProjectMiniRow({ project, channels, onOpen }: any) {
    const channel = channelFor(channels, project.channelIds[0]);
    return (
      <button
        type="button"
        className="cs-projRow"
        onClick={() => onOpen(project.id)}
        aria-label={`打开《${project.title}》`}
      >
        <span className="cs-cover" style={{ '--cs-tone': channel.color } as any}>
          <span className="cs-coverGlyph">{Array.from(channel.name)[0] ?? '稿'}</span>
        </span>
        <span className="cs-projBody">
          <span className="cs-projTop">
            <span className="cs-projTitle">{project.title}</span>
            <StatusBadge status={project.status} />
          </span>
          <span className="cs-projDesc">
            {previewText(project.brief || project.master.thesis || '还没有简报。', 72)}
          </span>
          <span className="cs-projMeta">
            {project.channelIds.slice(0, 2).map((id: string) => {
              const item = channelFor(channels, id);
              return <ChannelChip key={id} channel={item} small />;
            })}
            {project.channelIds.length > 2 ? (
              <span className="cs-chip cs-chip--sm">+{project.channelIds.length - 2}</span>
            ) : null}
            <span>{relativeTime(project.updatedAt)}</span>
            {project.isSample ? <span>示例</span> : null}
          </span>
        </span>
        <span className="cs-projArrow"><Icon name="chevronRight" size={16} /></span>
      </button>
    );
  }

  function ProjectRowBig({ project, channels, onOpen }: any) {
    const channel = channelFor(channels, project.channelIds[0]);
    const thesis = project.master.thesis || project.brief || '这个选题还没有简报。';
    return (
      <button
        type="button"
        className="cs-projectRow"
        onClick={() => onOpen(project.id)}
        aria-label={`打开《${project.title}》`}
      >
        <span className="cs-cover cs-cover--big" style={{ '--cs-tone': channel.color } as any}>
          <span className="cs-coverGlyph">{Array.from(channel.name)[0] ?? '稿'}</span>
          <span className="cs-coverLabel">{channel.platform || '选题'}</span>
        </span>
        <span className="cs-projectRowBody">
          <span className="cs-chipRow">
            <StatusBadge status={project.status} />
            {project.isSample ? <span className="cs-chip cs-chip--sm">示例内容</span> : null}
            {project.isSample ? null : <span className="cs-chip cs-chip--sm">我的内容</span>}
          </span>
          <span className="cs-projectRowTitle">{project.title}</span>
          <span className="cs-projectRowDesc">{previewText(thesis, 118)}</span>
          <span className="cs-projectRowMeta">
            {project.channelIds.map((id: string) => {
              const item = channelFor(channels, id);
              return <ChannelChip key={id} channel={item} small />;
            })}
            <span>{relativeTime(project.updatedAt)}</span>
            {project.variants.length ? <span>· {project.variants.length} 篇渠道稿</span> : null}
          </span>
        </span>
        <span className="cs-projectRowSide">
          <span className="cs-metaText">{project.status === 'idea' ? '去开始' : '继续处理'}</span>
          <Icon name="chevronRight" size={17} />
        </span>
      </button>
    );
  }

  function PageHeading({ eyebrow, title, subtitle, actions }: any) {
    return (
      <header className="cs-viewHead">
        <div>
          {eyebrow ? <div className="cs-eyebrow">{eyebrow}</div> : null}
          <div className="cs-viewTitleRow"><h1 className="cs-viewTitle">{title}</h1></div>
          {subtitle ? <p className="cs-viewSub">{subtitle}</p> : null}
        </div>
        {actions ? <div className="cs-headActions">{actions}</div> : null}
      </header>
    );
  }

  function Field({ label, hint, children }: any) {
    return (
      <label className="cs-field">
        <span className="cs-fieldLabel">{label}</span>
        {children}
        {hint ? <span className="cs-fieldHint">{hint}</span> : null}
      </label>
    );
  }

  function Modal({ title, subtitle, onClose, children, footer, onSubmit, wide = false }: any) {
    const titleId = useId();
    const dialogRef = useRef(null);
    const closeRef = useRef(onClose);
    closeRef.current = onClose;

    useEffect(() => {
      const previous = typeof document !== 'undefined' ? document.activeElement : null;
      const dialog = dialogRef.current;
      if (dialog && typeof dialog.focus === 'function') dialog.focus();
      function onKeyDown(event: any) {
        if (event.key === 'Escape') {
          event.preventDefault();
          closeRef.current?.();
          return;
        }
        if (event.key !== 'Tab' || !dialog) return;
        const focusable = Array.from(
          dialog.querySelectorAll(
            'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        ) as any[];
        if (!focusable.length) {
          event.preventDefault();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
      document.addEventListener('keydown', onKeyDown, true);
      return () => {
        document.removeEventListener('keydown', onKeyDown, true);
        if (previous && typeof (previous as any).focus === 'function') (previous as any).focus();
      };
    }, []);

    const body = (
      <>
        <div className="cs-modalBody">{children}</div>
        {footer ? <div className="cs-modalFoot">{footer}</div> : null}
      </>
    );

    return (
      <div
        className="cs-modalBackdrop"
        onMouseDown={(event: any) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <div
          ref={dialogRef}
          className={`cs-modal${wide ? ' cs-modal--wide' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
        >
          <div className="cs-modalHead">
            <div>
              <div className="cs-modalTitle" id={titleId}>{title}</div>
              {subtitle ? <div className="cs-modalSubtitle">{subtitle}</div> : null}
            </div>
            <button type="button" className="cs-modalClose" aria-label="关闭" onClick={onClose}>
              <Icon name="close" size={17} />
            </button>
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
        </div>
      </div>
    );
  }

  return {
    Icon,
    Badge,
    StatusBadge,
    RoleAvatar,
    ChannelChip,
    SegmentedControl,
    Switch,
    ScoreRing,
    ProjectMiniRow,
    ProjectRowBig,
    PageHeading,
    Field,
    Modal,
    channelFor,
    stableContentOf,
    isSkillDraftChanged,
    FALLBACK_CHANNEL,
  };
}

export type Core = ReturnType<typeof createCore>;
export { clipText };
