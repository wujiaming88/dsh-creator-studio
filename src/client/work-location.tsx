import type { RemoteHostsView, RemoteView } from '../shared/remote';

export const REMOTE_PHASE_LABELS: Record<string, string> = {
  unconfigured: '未配置',
  disconnected: '已断开',
  connecting: '连接中',
  ready: '已就绪',
  'needs-update': '待更新',
  'auth-required': '需要重新授权',
  incompatible: '版本不兼容',
  error: '连接错误',
};

/**
 * A compact DSH-style work-location picker. It only selects where new work is
 * observed; it never moves or copies an existing conversation. Switching the
 * remote host is handled by the shell and disconnects only the local observer.
 */
export function createWorkLocationPicker(React: any, core: any) {
  const { useState, useEffect, useRef } = React;
  const { Icon, Button, InfoTip } = core;

  function WorkLocationPicker({
    location,
    hosts,
    view,
    busy = false,
    onSelectLocal,
    onSelectRemote,
    onManage,
  }: any) {
    const [open, setOpen] = useState(false);
    const [sshOpen, setSshOpen] = useState(false);
    const rootRef = useRef(null);
    const isRemote = location === 'remote';
    const activeHost = view?.host ?? null;
    const summaries = (hosts as RemoteHostsView | null)?.hosts ?? [];
    const triggerName = isRemote ? (activeHost?.name || 'SSH') : '此计算机';

    useEffect(() => {
      if (!open) return;
      function handleOutside(event: any) {
        if (rootRef.current && !(rootRef.current as any).contains(event.target)) setOpen(false);
      }
      function handleKey(event: any) {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
          const trigger = (rootRef.current as any)?.querySelector?.('.cs-workLocationTrigger');
          if (trigger) trigger.focus();
        }
      }
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('touchstart', handleOutside);
      document.addEventListener('keydown', handleKey);
      return () => {
        document.removeEventListener('mousedown', handleOutside);
        document.removeEventListener('touchstart', handleOutside);
        document.removeEventListener('keydown', handleKey);
      };
    }, [open]);

    useEffect(() => {
      if (open && isRemote) setSshOpen(true);
    }, [open, isRemote]);

    useEffect(() => {
      if (busy) setOpen(false);
    }, [busy]);

    function chooseLocal() {
      if (busy) return;
      setOpen(false);
      onSelectLocal?.();
    }

    function chooseRemote(id: string) {
      if (busy) return;
      setOpen(false);
      onSelectRemote?.(id);
    }

    function manage() {
      setOpen(false);
      onManage?.();
    }

    function hostStatus(summary: { host: any; active: boolean }) {
      if (summary.active && view?.host?.id === summary.host.id) {
        return REMOTE_PHASE_LABELS[view.phase] || '状态未知';
      }
      return '未连接';
    }

    return (
      <div className="cs-workLocation" ref={rootRef}>
        <Button
          size="sm"
          variant="quiet"
          icon={isRemote ? 'server' : 'computer'}
          iconSize={15}
          className="cs-workLocationTrigger"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label={`工作位置：${isRemote ? `SSH${activeHost ? ` · ${activeHost.name}` : ''}` : '此计算机'}`}
          title="选择新对话的工作位置"
          disabled={busy}
          onClick={() => {
            setOpen((current: boolean) => {
              const next = !current;
              if (next) setSshOpen(isRemote || summaries.length === 1);
              return next;
            });
          }}
        >
          <span className="cs-workLocationTriggerLabel">工作位置</span>
          <span className="cs-workLocationTriggerText">
            {isRemote ? 'SSH' : '此计算机'}
            {isRemote && activeHost ? <span className="cs-workLocationTriggerHost"> · {activeHost.name}</span> : null}
          </span>
          {isRemote ? <span className={`cs-workLocationDot cs-workLocationDot--${view?.phase || 'disconnected'}`} aria-hidden="true" /> : null}
          <span className="cs-workLocationChevron" aria-hidden="true"><Icon name="chevronDown" size={13} /></span>
        </Button>
        {open ? (
          <div className="cs-workLocationMenu" role="dialog" aria-label="工作位置">
            <div className="cs-workLocationMenuHead">工作位置</div>
            <Button
              variant="quiet"
              className={`cs-workLocationOption${!isRemote ? ' cs-workLocationOption--current' : ''}`}
              icon="computer"
              iconSize={15}
              aria-pressed={!isRemote}
              disabled={busy}
              onClick={chooseLocal}
            >
              <span className="cs-workLocationOptionText">
                <span className="cs-workLocationOptionTitle">此计算机</span>
                <span className="cs-workLocationOptionMeta">本机 DSH 与本地工作区</span>
              </span>
              {!isRemote ? <span className="cs-workLocationCheck" aria-hidden="true"><Icon name="check" size={14} /></span> : null}
            </Button>
            <Button
              variant="quiet"
              className="cs-workLocationOption cs-workLocationSshRow"
              icon="server"
              iconSize={15}
              aria-expanded={sshOpen}
              aria-controls="cs-workLocationSshList"
              disabled={busy}
              onClick={() => setSshOpen((current: boolean) => !current)}
            >
              <span className="cs-workLocationOptionText">
                <span className="cs-workLocationOptionTitle">SSH</span>
                <span className="cs-workLocationOptionMeta">{summaries.length ? `${summaries.length} 台已保存主机` : '还没有配置主机'}</span>
              </span>
              <span className="cs-workLocationChevron" aria-hidden="true"><Icon name={sshOpen ? 'chevronDown' : 'chevronRight'} size={13} /></span>
            </Button>
            {sshOpen ? (
              <div className="cs-workLocationHosts" id="cs-workLocationSshList" role="group" aria-label="远端主机">
                {summaries.length ? summaries.map((summary: any) => {
                  const selected = isRemote && activeHost?.id === summary.host.id;
                  return (
                    <Button
                      key={summary.host.id}
                      variant="quiet"
                      className={`cs-workLocationHost${selected ? ' cs-workLocationHost--current' : ''}`}
                      icon="server"
                      iconSize={14}
                      aria-pressed={selected}
                      disabled={busy}
                      onClick={() => chooseRemote(summary.host.id)}
                    >
                      <span className="cs-workLocationHostText">
                        <span className="cs-workLocationHostName">{summary.host.name}</span>
                        <span className="cs-workLocationHostMeta">
                          {summary.host.sshAlias || summary.host.sshHost || summary.host.url || '远端主机'}
                          {' · '}
                          {hostStatus(summary)}
                        </span>
                      </span>
                      {selected ? <span className="cs-workLocationCheck" aria-hidden="true"><Icon name="check" size={14} /></span> : null}
                    </Button>
                  );
                }) : (
                  <div className="cs-workLocationEmpty">还没有配置远端主机。连接使用本机 SSH 配置或手动添加主机。</div>
                )}
              </div>
            ) : null}
            <div className="cs-workLocationFoot">
              <Button
                variant="quiet"
                size="sm"
                className="cs-workLocationManage"
                icon="settings"
                iconSize={14}
                disabled={busy}
                onClick={manage}
              >
                管理远端…
              </Button>
              <InfoTip label="切换工作位置说明">切换工作位置不会移动或复制已有对话；旧主机的任务会继续运行。</InfoTip>
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return { WorkLocationPicker };
}
