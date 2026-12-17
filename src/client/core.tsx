import type { ChannelPack, Skill, SkillFile } from '../shared/types';
import { ICON_PATHS } from './icons';

export function stableFilesOf(skill: Skill): SkillFile[] {
  return skill.versions.find(version => version.version === skill.stableVersion)?.files ?? [];
}

export function skillFilesKey(files: SkillFile[]): string {
  return JSON.stringify([...files]
    .map(file => ({ path: file.path, content: file.content.replace(/\r\n?/g, '\n') }))
    .sort((a, b) => (a.path === 'SKILL.md' ? -1 : b.path === 'SKILL.md' ? 1 : a.path < b.path ? -1 : a.path > b.path ? 1 : 0)));
}

export function skillMdText(files: SkillFile[]): string {
  return files.find(file => file.path === 'SKILL.md')?.content ?? '';
}

export function isSkillDraftChanged(skill: Skill): boolean {
  return skillFilesKey(skill.draftFiles) !== skillFilesKey(stableFilesOf(skill));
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

  function ChannelChip({ channel, small = false }: any) {
    return (
      <span className={`cs-chip${small ? ' cs-chip--sm' : ''}`} style={{ '--cs-tone': channel.color } as any}>
        <span className="cs-chipIcon" />
        {channel.name}
      </span>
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
    RoleAvatar,
    ChannelChip,
    Switch,
    PageHeading,
    Field,
    Modal,
    stableFilesOf,
    skillFilesKey,
    skillMdText,
    isSkillDraftChanged,
  };
}
