import type { RemoteHostConfig, RemoteHostsView, RemoteRuntimeSnapshot, RemoteSshConfigView, RemoteView } from '../../shared/remote';

const PHASE_LABELS: Record<string, string> = {
  unconfigured: '未配置',
  disconnected: '未连接',
  connecting: '连接中',
  ready: '已就绪',
  'needs-update': '版本待更新',
  'auth-required': '需要重新授权',
  incompatible: '版本不兼容',
  error: '连接错误',
};

const PHASE_TONES: Record<string, string> = {
  unconfigured: 'neutral',
  disconnected: 'neutral',
  connecting: 'info',
  ready: 'success',
  'needs-update': 'warning',
  'auth-required': 'warning',
  incompatible: 'danger',
  error: 'danger',
};

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

function newHostId(): string {
  const uuid = typeof crypto !== 'undefined' && typeof (crypto as any).randomUUID === 'function'
    ? (crypto as any).randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `remote-${uuid}`;
}

function hostSummary(host: RemoteHostConfig): string {
  if (host.mode === 'managed') {
    const parts: string[] = [];
    if (host.sshAlias) parts.push(`SSH 别名 ${host.sshAlias}`);
    if (host.sshHost) parts.push(`${host.sshUser ? `${host.sshUser}@` : ''}${host.sshHost}${host.sshPort ? `:${host.sshPort}` : ''}`);
    if (host.sshIdentityFile) parts.push(`身份文件 ${host.sshIdentityFile}`);
    return parts.join(' · ') || '未配置 SSH 地址';
  }
  return host.url || '未填写受信服务地址';
}

function sshEntrySummary(entry: { alias: string; hostName?: string; user?: string; port?: number }): string {
  const address = entry.hostName || entry.alias;
  return `${entry.user ? `${entry.user}@` : ''}${address}${entry.port ? `:${entry.port}` : ''}`;
}

function modelOptionValue(provider: string, model: string): string {
  return JSON.stringify([provider, model]);
}

function credentialState(provider: any): { label: string; tone: string } {
  if (!provider?.apiKeyEnv) return { label: '未引用凭据', tone: 'neutral' };
  return provider.credentialConfigured
    ? { label: '凭据已配置', tone: 'success' }
    : { label: '凭据未配置', tone: 'warning' };
}

function defaultModelState(config: any): { label: string; tone: string; message: string; known: boolean; available: boolean } {
  const def = config?.default ?? config?.catalog?.default ?? null;
  if (!def) return { label: '未设置', tone: 'neutral', message: '远端 DSH 没有设置默认模型。', known: true, available: false };
  if (typeof config?.defaultAvailable === 'boolean') {
    return config.defaultAvailable
      ? { label: '可用', tone: 'success', message: '', known: true, available: true }
      : { label: '不可用', tone: 'warning', message: config.defaultMessage || '远端默认模型当前不可用。', known: true, available: false };
  }
  if (config?.catalog?.available === false) {
    return { label: '无法确认', tone: 'neutral', message: config.defaultMessage || '远端模型目录暂不可用，无法确认默认模型状态。', known: false, available: false };
  }
  const providers = Array.isArray(config?.providers) ? config.providers : [];
  const configured = providers.find((provider: any) => provider?.id === def.provider);
  const catalogProviders = Array.isArray(config?.catalog?.providers) ? config.catalog.providers : [];
  const catalogProvider = catalogProviders.find((provider: any) => provider?.id === def.provider);
  const routable = config?.catalog?.routableProviders;
  if (Array.isArray(routable) && !routable.includes(def.provider)) {
    return { label: '不可用', tone: 'warning', message: `默认模型服务「${def.provider}」当前不在远端可路由的模型服务中。`, known: true, available: false };
  }
  if (!configured && !catalogProvider) {
    return { label: '不可用', tone: 'warning', message: `默认模型服务「${def.provider}」尚未配置。`, known: true, available: false };
  }
  const label = configured?.displayName || catalogProvider?.name || def.provider;
  if (configured?.apiKeyEnv && !configured.credentialConfigured) {
    return { label: '不可用', tone: 'warning', message: `默认模型服务「${label}」的凭据尚未配置。`, known: true, available: false };
  }
  const models = configured?.models ?? catalogProvider?.models ?? [];
  if (models.length && !models.some((model: any) => model?.id === def.model)) {
    return { label: '不可用', tone: 'warning', message: `默认模型 ${def.model} 不在模型服务「${label}」的模型列表中。`, known: true, available: false };
  }
  return { label: '可用', tone: 'success', message: '', known: true, available: true };
}

export function createRemoteConfigPage(React: any, core: any) {
  const { useEffect, useRef, useState, useSyncExternalStore } = React;
  const {
    Badge, Button, Card, Chip, ConfirmDialog, EmptyState, ErrorBoundary, Field, FieldGroup,
    FormGrid, Icon, InlineError, InlineLoading, Modal, Notice, PageHeading, SectionHeader,
    SegmentedControl, Select, Spinner, Switch, TextInput,
  } = core;

  function RemoteConfigInner({ store, active = true, onUseForCreation }: any) {
    useSyncExternalStore(store.subscribe, store.version, store.version);
    const isActive = active !== false;
    const view = store.view as RemoteView;
    const hostsView = store.hosts as RemoteHostsView | null;
    const sshConfig = store.sshConfig as RemoteSshConfigView | null;
    const phase = view.phase || 'unconfigured';
    const currentHost = view.host;
    const currentHostId = currentHost?.id || '';
    const ready = phase === 'ready';
    const isManaged = currentHost?.mode === 'managed';

    const [initError, setInitError] = useState('');
    const [sshError, setSshError] = useState('');
    const [sshBusy, setSshBusy] = useState(false);
    const [savingAlias, setSavingAlias] = useState('');
    const [actionError, setActionError] = useState('');
    const [actionNotice, setActionNotice] = useState('');
    const [busy, setBusy] = useState('');
    const busyRef = useRef(false);
    const [confirm, setConfirm] = useState(null as any);
    const [confirmBusy, setConfirmBusy] = useState(false);
    const [confirmError, setConfirmError] = useState('');
    const confirmBusyRef = useRef(false);
    const [addOpen, setAddOpen] = useState(false);
    const [addMode, setAddMode] = useState('managed');
    const [addForm, setAddForm] = useState({ name: '', host: '', user: '', port: '22', identityFile: '', url: '', token: '' });
    const [formError, setFormError] = useState('');
    const [addBusy, setAddBusy] = useState(false);
    const [sourceOpen, setSourceOpen] = useState(false);
    const [sources, setSources] = useState(null as Array<{ id: string; name: string; revision: number }> | null);
    const [sourceChoice, setSourceChoice] = useState('');
    const [sourceLoading, setSourceLoading] = useState(false);
    const [sourceError, setSourceError] = useState('');
    const [snapshot, setSnapshot] = useState(null as RemoteRuntimeSnapshot | null);
    const [snapshotBusy, setSnapshotBusy] = useState(false);
    const [snapshotError, setSnapshotError] = useState('');
    const [snapshotKey, setSnapshotKey] = useState(0);
    const [deploymentPending, setDeploymentPending] = useState('');
    const [deployNotice, setDeployNotice] = useState('');
    const [modelConfig, setModelConfig] = useState(null as any);
    const [modelLoading, setModelLoading] = useState(false);
    const [modelError, setModelError] = useState('');
    const [modelKey, setModelKey] = useState(0);
    const [modelNotice, setModelNotice] = useState('');
    const [modelSources, setModelSources] = useState(null as any[] | null);
    const [modelSourceOpen, setModelSourceOpen] = useState(false);
    const [modelSourceChoice, setModelSourceChoice] = useState('');
    const [modelSourceLoading, setModelSourceLoading] = useState(false);
    const [modelSourceError, setModelSourceError] = useState('');
    const [modelSyncBusy, setModelSyncBusy] = useState(false);
    const [modelSyncError, setModelSyncError] = useState('');
    const [modelCredentialSync, setModelCredentialSync] = useState(true);

    const savedHosts: Array<{ host: RemoteHostConfig; active: boolean }> = hostsView?.hosts ?? (view.host ? [{ host: view.host, active: true }] : []);
    const activeHostId = hostsView?.activeId ?? view.host?.id ?? null;
    const discovered = sshConfig?.hosts ?? [];
    const hostsLoading = hostsView === null && !initError;
    const prepare = store.prepareConnect;
    const prepareRunning = prepare?.status === 'running';
    const prepareCompleted = prepare ? prepare.steps.filter((step: any) => step.status === 'done' || step.status === 'skipped').length : 0;
    const anyBusy = busy !== '' || confirmBusy || addBusy || prepareRunning;
    const roles = snapshot?.data?.roles ?? [];
    const conversationCount = snapshot?.data?.conversations?.length ?? 0;
    const creationCount = snapshot?.data?.creations?.length ?? 0;
    const selectedSource = (sources || []).find(source => source.id === sourceChoice);
    const selectedModelSource = (modelSources || []).find((source: any) => source.id === modelSourceChoice);
    const modelProviderList: any[] = modelConfig?.providers ?? [];
    const remoteModelCount = modelProviderList.reduce((count, provider) => count + (provider.models?.length || 0), 0);
    const credentialReadyCount = modelProviderList.filter(provider => provider.credentialConfigured || !provider.apiKeyEnv).length;
    const modelDefault = modelConfig?.default ?? modelConfig?.catalog?.default ?? null;
    const defaultStatus = modelConfig ? defaultModelState(modelConfig) : null;
    const configuredModelOptions = modelProviderList.flatMap((provider: any) => (provider.models ?? []).map((model: any) => ({
      value: modelOptionValue(provider.id, model.id), provider: provider.id, model: model.id,
      label: `${provider.displayName || provider.id} / ${model.name || model.id}`,
      usable: !(provider.apiKeyEnv && !provider.credentialConfigured),
    })));
    const currentDefaultValue = modelDefault ? modelOptionValue(modelDefault.provider, modelDefault.model) : '';
    const currentDefaultOption = configuredModelOptions.find(option => option.value === currentDefaultValue);
    const canSetDefault = Boolean(modelConfig?.available) && typeof modelConfig?.defaultAvailable === 'boolean' && configuredModelOptions.some(option => option.usable);
    const remoteSelectedProvider = modelProviderList.find((provider: any) => provider.id === selectedModelSource?.id);
    const canSyncCredential = Boolean(selectedModelSource?.credentialConfigured);
    const syncCredential = canSyncCredential && modelCredentialSync;
    const phaseLabel = PHASE_LABELS[phase] || phase;
    const phaseTone = PHASE_TONES[phase] || 'neutral';
    const activeWorkLabel = view.capabilities
      ? view.capabilities.activeWork === true ? '有' : view.capabilities.activeWork === false ? '无' : '未知'
      : '';

    useEffect(() => {
      if (!isActive) return;
      let cancelled = false;
      setInitError('');
      store.init().catch((error: unknown) => {
        if (!cancelled) setInitError(messageOf(error, '读取远端主机状态失败，请重试。'));
      });
      store.loadSshConfig().catch((error: unknown) => {
        if (!cancelled) setSshError(messageOf(error, '读取本机 SSH 配置失败，请重试。'));
      });
      return () => { cancelled = true; };
    }, [store, isActive]);

    useEffect(() => {
      if (!isActive || !ready || !currentHostId) {
        setSnapshot(null);
        setSnapshotError('');
        setSnapshotBusy(false);
        return;
      }
      let cancelled = false;
      setSnapshotBusy(true);
      setSnapshotError('');
      store.snapshot().then((next: RemoteRuntimeSnapshot) => {
        if (!cancelled) setSnapshot(next);
      }).catch((error: unknown) => {
        if (!cancelled) setSnapshotError(messageOf(error, '读取远端 Bot 列表失败，请重试。'));
      }).finally(() => {
        if (!cancelled) setSnapshotBusy(false);
      });
      return () => { cancelled = true; };
    }, [store, isActive, ready, currentHostId, snapshotKey]);

    useEffect(() => {
      if (!isActive || !ready || !currentHostId) {
        setModelConfig(null);
        setModelError('');
        setModelLoading(false);
        return;
      }
      let cancelled = false;
      setModelLoading(true);
      setModelError('');
      store.modelConfig().then((next: any) => {
        if (!cancelled) setModelConfig(next);
      }).catch((error: unknown) => {
        if (!cancelled) setModelError(messageOf(error, '读取远端模型配置失败，请重试。'));
      }).finally(() => {
        if (!cancelled) setModelLoading(false);
      });
      return () => { cancelled = true; };
    }, [store, isActive, ready, currentHostId, modelKey]);

    useEffect(() => {
      setDeploymentPending('');
      setDeployNotice('');
      setModelNotice('');
      setModelSyncError('');
      setModelSourceOpen(false);
      setModelSourceChoice('');
      setModelCredentialSync(true);
    }, [currentHostId]);

    useEffect(() => {
      if (deploymentPending && snapshot?.deployments?.[deploymentPending]) {
        setDeploymentPending('');
        setDeployNotice('部署已生效，远端 Bot 列表已刷新。');
      }
    }, [snapshot, deploymentPending]);

    async function run(key: string, task: () => Promise<void>) {
      if (busyRef.current) return false;
      busyRef.current = true;
      setBusy(key);
      setActionError('');
      try {
        await task();
        return true;
      } catch (error) {
        setActionError(messageOf(error, '远端操作失败，请重试。'));
        return false;
      } finally {
        busyRef.current = false;
        setBusy('');
      }
    }

    async function retryInit() {
      setInitError('');
      try {
        await store.init();
      } catch (error) {
        setInitError(messageOf(error, '读取远端主机状态失败，请重试。'));
      }
    }

    async function reloadSsh(force = true) {
      if (sshBusy) return;
      setSshBusy(true);
      setSshError('');
      try {
        await store.loadSshConfig(force);
      } catch (error) {
        setSshError(messageOf(error, '读取本机 SSH 配置失败，请重试。'));
      } finally {
        setSshBusy(false);
      }
    }

    function refreshModel() {
      setModelNotice('');
      setModelError('');
      setModelKey((key: number) => key + 1);
    }

    async function refreshAll() {
      await run('refresh', async () => {
        setActionNotice('');
        await store.refresh();
        if (store.view.phase === 'ready') setSnapshotKey(key => key + 1);
      });
    }

    async function connectHost() {
      await run('connect', async () => {
        setActionNotice('');
        await store.connect();
      });
    }

    async function disconnectHost() {
      await run('disconnect', async () => {
        setActionNotice('');
        await store.disconnect();
      });
    }

    function openAdd() {
      setAddMode('managed');
      setAddForm({ name: '', host: '', user: '', port: '22', identityFile: '', url: '', token: '' });
      setFormError('');
      setAddOpen(true);
    }

    function closeAdd() {
      if (!addBusy) setAddOpen(false);
    }

    async function saveAddedHost(config: RemoteHostConfig, token?: string) {
      setFormError('');
      setAddBusy(true);
      try {
        await store.saveHost(config, token);
        setAddOpen(false);
        setAddForm({ name: '', host: '', user: '', port: '22', identityFile: '', url: '', token: '' });
        setActionNotice(`已保存主机「${config.name}」，并设为当前主机。`);
      } catch (error) {
        setFormError(messageOf(error, '保存主机失败，请检查输入后重试。'));
      } finally {
        setAddBusy(false);
      }
    }

    async function submitAdd() {
      if (addBusy) return;
      const name = addForm.name.trim();
      if (!name) { setFormError('请填写显示名称。'); return; }
      if (addMode === 'managed') {
        const host = addForm.host.trim();
        if (!host) { setFormError('请填写主机地址。'); return; }
        const rawPort = addForm.port.trim() || '22';
        const port = Number(rawPort);
        if (!/^\d+$/.test(rawPort) || !Number.isInteger(port) || port < 1 || port > 65535) {
          setFormError('端口需为 1–65535 之间的整数。');
          return;
        }
        const user = addForm.user.trim();
        const identityFile = addForm.identityFile.trim();
        const config: RemoteHostConfig = {
          id: newHostId(),
          name,
          mode: 'managed',
          sshHost: host,
          sshPort: port,
          ...(user ? { sshUser: user } : {}),
          ...(identityFile ? { sshIdentityFile: identityFile } : {}),
        };
        await saveAddedHost(config);
        return;
      }
      const url = addForm.url.trim();
      if (!url) { setFormError('请填写受信服务地址。'); return; }
      let valid = false;
      try {
        const parsed = new URL(url);
        valid = parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch { valid = false; }
      if (!valid) { setFormError('请输入以 http:// 或 https:// 开头的受信服务地址。'); return; }
      await saveAddedHost({ id: newHostId(), name, mode: 'external', url }, addForm.token ? addForm.token : undefined);
    }

    async function addDiscovered(entry: { alias: string; hostName?: string; user?: string; port?: number }) {
      const host: RemoteHostConfig = {
        id: newHostId(),
        name: entry.alias,
        mode: 'managed',
        sshAlias: entry.alias,
        ...(entry.hostName ? { sshHost: entry.hostName } : {}),
        ...(entry.user ? { sshUser: entry.user } : {}),
        ...(entry.port ? { sshPort: entry.port } : {}),
      };
      if (savedHosts.length > 0) {
        setConfirm({ type: 'addDiscovered', host });
        return;
      }
      if (savingAlias) return;
      setSavingAlias(entry.alias);
      setSshError('');
      try {
        await store.saveHost(host);
        setActionNotice(`已添加并切换到「${entry.alias}」。`);
      } catch (error) {
        setSshError(messageOf(error, '保存主机失败，请重试。'));
      } finally {
        setSavingAlias('');
      }
    }

    async function loadSources() {
      setSourceLoading(true);
      setSourceError('');
      try {
        const list = await store.loadSources();
        setSources(Array.isArray(list) ? list : []);
      } catch (error) {
        setSources(null);
        setSourceError(messageOf(error, '本机 Bot 模板读取失败；不影响主机配置与远端创作。'));
      } finally {
        setSourceLoading(false);
      }
    }

    function openSource() {
      setSourceOpen(true);
      setSourceChoice('');
      setSourceError('');
      setSources(null);
      void loadSources();
    }

    function closeSource() {
      if (!confirmBusy) setSourceOpen(false);
    }

    async function loadModelSources() {
      setModelSourceLoading(true);
      setModelSourceError('');
      try {
        const list = await store.modelSources();
        const safeList = Array.isArray(list) ? list : [];
        setModelSources(safeList);
        if (safeList.length && !modelSourceChoice) {
          setModelSourceChoice(safeList[0].id);
          setModelCredentialSync(Boolean(safeList[0].credentialConfigured));
        }
      } catch (error) {
        setModelSources(null);
        setModelSourceError(messageOf(error, '本机模型配置读取失败，请重试。'));
      } finally {
        setModelSourceLoading(false);
      }
    }

    function openModelSources() {
      setModelSourceOpen(true);
      setModelSourceChoice('');
      setModelSourceError('');
      setModelSyncError('');
      setModelSources(null);
      setModelCredentialSync(true);
      void loadModelSources();
    }

    function closeModelSources() {
      if (!modelSyncBusy) {
        setModelSourceOpen(false);
        setModelSourceError('');
        setModelSyncError('');
      }
    }

    function chooseModelSource(source: any) {
      if (modelSyncBusy) return;
      setModelSourceChoice(source.id);
      setModelCredentialSync(Boolean(source.credentialConfigured));
      setModelSyncError('');
    }

    async function syncSelectedModel() {
      if (!modelSourceChoice || modelSyncBusy) return;
      setModelSyncBusy(true);
      setModelSyncError('');
      try {
        const next = await store.syncModel(modelSourceChoice, syncCredential);
        setModelConfig(next);
        setModelNotice(`已将「${selectedModelSource?.displayName || modelSourceChoice}」同步到远端。`);
        setModelSourceOpen(false);
        setModelError('');
      } catch (error) {
        setModelSyncError(messageOf(error, '同步模型配置失败，请重试。'));
      } finally {
        setModelSyncBusy(false);
      }
    }

    function confirmTitle(): string {
      if (!confirm) return '';
      if (confirm.type === 'activate') return `切换到「${confirm.name}」？`;
      if (confirm.type === 'remove') return `移除「${confirm.name}」？`;
      if (confirm.type === 'addDiscovered') return `添加「${confirm.host.name}」并切换？`;
      if (confirm.type === 'prepareConnect') return '准备环境并连接？';
      if (confirm.type === 'upgrade' || confirm.type === 'upgradeConnect') return '检查并更新远端运行时？';
      if (confirm.type === 'deploy') return '部署选定模板到远端？';
      if (confirm.type === 'defaultModel') return `将默认模型设为「${confirm.modelLabel}」？`;
      return '';
    }

    function confirmMessage(): string {
      if (!confirm) return '';
      let message = '';
      if (confirm.type === 'activate') message = '同一时间只使用一台远端主机。切换只断开旧主机的本地观察，不取消远端任务，也不迁移数据；新主机不会自动连接。';
      else if (confirm.type === 'remove') message = `只删除雕龙阁本机保存的主机配置，不会删除远端文件、任务或数据。${confirm.active ? '这是当前主机，移除后会断开本地观察。' : ''}`;
      else if (confirm.type === 'addDiscovered') message = '将保存到雕龙阁自己的配置并设为当前主机；使用系统 SSH，严格校验主机密钥，不保存密码。同一时间只使用一台远端主机，切换只断开旧主机的本地观察，不取消远端任务，也不迁移数据。';
      else if (confirm.type === 'prepareConnect') message = '将在远端专用目录准备 Node、DSH 与雕龙阁运行时，然后启动专用服务并连接。不会覆盖系统 Node，也不会启动模型任务；这是显式操作，仅连接不会自动安装或启动。';
      else if (confirm.type === 'upgrade' || confirm.type === 'upgradeConnect') message = `存在运行中或状态未知的任务时，更新会延期，不会中断任务或强制更新；更新完成会断开当前观察。${confirm.type === 'upgradeConnect' ? '更新成功后会重新连接并预检。' : ''}`;
      else if (confirm.type === 'deploy') message = `将部署本机 Bot「${confirm.name || confirm.roleId}」及其绑定的 stable Skill 为远端独立副本；冲突由远端拒绝，不自动覆盖，也不会同步已有会话。`;
      else if (confirm.type === 'defaultModel') message = `只修改远端 DSH 的默认模型，不会修改现有会话、Bot 默认或已配置的模型服务。新对话未指定模型时将使用「${confirm.modelLabel}」。`;
      return confirmError ? `${message} ${confirmError}` : message;
    }

    function confirmLabel(): string {
      if (!confirm) return '确认';
      if (confirm.type === 'activate') return '切换主机';
      if (confirm.type === 'remove') return '移除主机';
      if (confirm.type === 'addDiscovered') return '添加并切换';
      if (confirm.type === 'prepareConnect') return '准备并连接';
      if (confirm.type === 'upgrade' || confirm.type === 'upgradeConnect') return '确认更新';
      if (confirm.type === 'deploy') return '确认部署';
      if (confirm.type === 'defaultModel') return '设为默认';
      return '确认';
    }

    async function handleConfirm() {
      if (!confirm || confirmBusyRef.current) return;
      confirmBusyRef.current = true;
      setConfirmBusy(true);
      setConfirmError('');
      const current = confirm;
      try {
        if (current.type === 'activate') {
          await store.activateHost(current.id);
          setConfirm(null);
          setActionNotice('已切换当前主机；旧主机的本地观察已断开，远端任务不受影响，数据不会迁移。');
        } else if (current.type === 'remove') {
          await store.removeHost(current.id);
          setConfirm(null);
          setActionNotice('已移除本机保存的主机配置；远端文件与数据未被删除。');
        } else if (current.type === 'addDiscovered') {
          await store.saveHost(current.host);
          setConfirm(null);
          setActionNotice(`已添加并切换到「${current.host.name}」。`);
        } else if (current.type === 'prepareConnect') {
          setConfirm(null);
          setConfirmError('');
          void store.startPrepareConnect();
          return;
        } else if (current.type === 'upgrade' || current.type === 'upgradeConnect') {
          const result = await store.upgrade() as any;
          const deferred = result?.deferred === true || result?.upgradePending === true || store.view.upgradePending === true;
          if (deferred) {
            setConfirm(null);
            setActionNotice('更新已延期：远端存在运行中或状态未知的工作，不会中断任务或强制更新；请在任务结束后的安全窗口再检查。');
            return;
          }
          if (current.type === 'upgradeConnect') {
            try {
              await store.connect();
            } catch (error) {
              setConfirmError(`运行时已更新，但重新连接失败：${messageOf(error, '请重试连接。')}`);
              return;
            }
            setConfirm(null);
            setActionNotice('远端运行时已更新并重新连接。');
          } else {
            setConfirm(null);
            setActionNotice(store.view.message || '远端运行时已更新；请重新连接后继续。');
          }
        } else if (current.type === 'defaultModel') {
          const next = await store.setDefaultModel(current.provider, current.model) as any;
          setModelConfig(next);
          setModelNotice(`已将默认模型设为 ${current.provider} / ${current.model}。`);
          setModelError('');
          setConfirm(null);
        } else if (current.type === 'deploy') {
          const result = await store.deploy(current.roleId) as any;
          setConfirm(null);
          setSourceOpen(false);
          if (result?.viewUnavailable) {
            setDeploymentPending(result?.deployment?.roleId || current.roleId);
            setDeployNotice('部署已提交，但远端视图暂不可用；请稍后刷新查看，不要重复部署同一模板。');
          } else {
            setDeployNotice('');
          }
          if (result?.snapshot) setSnapshot(result.snapshot);
          setSnapshotKey(key => key + 1);
        }
      } catch (error) {
        setConfirmError(messageOf(error, '操作失败，请重试。'));
      } finally {
        confirmBusyRef.current = false;
        setConfirmBusy(false);
      }
    }

    return (
      <section className='cs-page cs-remoteConfigPage' aria-label='远端配置' aria-busy={anyBusy || undefined}>
        <PageHeading
          title='远端配置'
          description='选择或添加一台远端主机，显式连接、更新与部署 Bot。'
          actions={<>
            {currentHost ? <Badge tone='neutral'>{currentHost.name}</Badge> : <Badge tone='neutral'>未配置主机</Badge>}
            <Badge tone={phaseTone}>{phaseLabel}</Badge>
            <Button icon='refresh' loading={busy === 'refresh'} disabled={anyBusy} onClick={refreshAll}>刷新状态</Button>
            <Button icon='plus' disabled={anyBusy} onClick={openAdd}>添加主机</Button>
          </>}
        />
        {initError ? <Notice tone='warn' action={<Button size='sm' onClick={retryInit}>重试读取</Button>}>{initError}</Notice> : null}
        {actionError ? <InlineError>{actionError}</InlineError> : null}
        {actionNotice ? <Notice tone='info'>{actionNotice}</Notice> : null}
        <Card as='section' className='cs-remoteConfigCard' aria-label='当前主机'>
          <SectionHeader title='当前主机' />
          {!currentHost ? (
            <EmptyState inline icon='server' title='还没有当前主机' description='从下方选择已保存的主机，或添加一台 SSH 主机 / 已有受信服务。'>
              <Button variant='primary' icon='plus' disabled={anyBusy} onClick={openAdd}>手动添加主机</Button>
            </EmptyState>
          ) : (
            <>
              <div className='cs-remoteConfigHostName'>
                <span>{currentHost.name}</span>
                <Badge tone='neutral'>{currentHost.mode === 'managed' ? 'SSH 主机' : '已有受信服务'}</Badge>
              </div>
              <div className='cs-remoteConfigHostMeta'>{hostSummary(currentHost)}</div>
              {view.message ? <Notice tone={ready ? 'info' : 'warn'}>{view.message}</Notice> : null}
              {phase === 'needs-update' && !view.message ? <Notice>远端运行时版本与当前客户端不一致，请先更新并连接。</Notice> : null}
              {phase === 'auth-required' && !view.message ? <Notice>远端鉴权失效，请重新连接；已有受信服务请确认访问令牌仍然有效。</Notice> : null}
              {phase === 'incompatible' && !view.message ? <Notice>远端运行时版本不兼容，请检查并更新后重试。</Notice> : null}
              {phase === 'error' && !view.message ? <Notice>连接失败，请检查本机 SSH 配置与远端服务后重试。</Notice> : null}
              {ready || phase === 'needs-update' ? (
                <div className='cs-remoteConfigSummary'>
                  <span>{ready ? '远端运行时已连接' : '远端运行时待更新'}</span>
                  {view.capabilities ? <span>运行中任务：{activeWorkLabel}</span> : null}
                  {snapshot ? <span>远端 Bot {roles.length} 个 · 会话 {conversationCount} 个 · 创作 {creationCount} 个</span> : null}
                </div>
              ) : null}
              {phase === 'connecting' ? <InlineLoading label='正在连接并预检…' /> : null}
              <div className='cs-remoteConfigActions'>
                {phase === 'disconnected' || phase === 'unconfigured' ? <>
                  <Button variant='primary' icon='play' loading={busy === 'connect'} disabled={anyBusy} onClick={connectHost}>连接并预检</Button>
                  {isManaged ? <Button icon='play' disabled={anyBusy} onClick={() => setConfirm({ type: 'prepareConnect' })}>准备环境并连接</Button> : null}
                </> : null}
                {ready ? <>
                  {onUseForCreation ? <Button variant='primary' icon='sparkle' disabled={anyBusy} onClick={() => onUseForCreation()}>用此主机创作</Button> : null}
                  <Button icon='refresh' disabled={anyBusy} onClick={() => setConfirm({ type: 'upgrade' })}>检查并更新</Button>
                  <Button disabled={anyBusy} onClick={disconnectHost}>断开观察</Button>
                </> : null}
                {phase === 'needs-update' ? <>
                  <Button variant='primary' icon='refresh' disabled={anyBusy} onClick={() => setConfirm({ type: 'upgradeConnect' })}>更新并连接</Button>
                  <Button icon='refresh' disabled={anyBusy} onClick={() => setConfirm({ type: 'upgrade' })}>检查并更新</Button>
                  <Button disabled={anyBusy} onClick={disconnectHost}>断开观察</Button>
                </> : null}
                {phase === 'auth-required' ? <>
                  <Button variant='primary' icon='play' loading={busy === 'connect'} disabled={anyBusy} onClick={connectHost}>重试连接</Button>
                  {isManaged ? <Button disabled={anyBusy} onClick={() => setConfirm({ type: 'prepareConnect' })}>准备环境并连接</Button> : null}
                  <Button disabled={anyBusy} onClick={disconnectHost}>断开观察</Button>
                </> : null}
                {phase === 'incompatible' ? <>
                  <Button variant='primary' icon='refresh' disabled={anyBusy} onClick={() => setConfirm({ type: 'upgradeConnect' })}>更新并连接</Button>
                  <Button icon='play' loading={busy === 'connect'} disabled={anyBusy} onClick={connectHost}>重试连接</Button>
                  <Button disabled={anyBusy} onClick={disconnectHost}>断开观察</Button>
                </> : null}
                {phase === 'error' ? <>
                  <Button variant='primary' icon='play' loading={busy === 'connect'} disabled={anyBusy} onClick={connectHost}>重试连接</Button>
                  {isManaged ? <Button disabled={anyBusy} onClick={() => setConfirm({ type: 'prepareConnect' })}>准备环境并连接</Button> : null}
                  <Button disabled={anyBusy} onClick={disconnectHost}>断开观察</Button>
                </> : null}
              </div>
              <details className='cs-remoteConfigDetails'>
                <summary>技术信息</summary>
                <dl>
                  {view.capabilities ? <>
                    <dt>运行时版本</dt><dd>{view.capabilities.version}</dd>
                    <dt>协议</dt><dd>v{view.capabilities.protocol}</dd>
                    <dt>Node</dt><dd>{view.capabilities.nodeVersion}</dd>
                    <dt>DSH</dt><dd>{view.capabilities.dshVersion || '未知'}</dd>
                    <dt>部署身份</dt><dd>{view.capabilities.deploymentId}</dd>
                    <dt>主机摘要</dt><dd>{view.capabilities.hostHash}</dd>
                    {view.capabilities.bootId ? <><dt>启动标识</dt><dd>{view.capabilities.bootId}</dd></> : null}
                  </> : null}
                  <dt>主机 ID</dt><dd>{currentHost.id}</dd>
                  <dt>接入方式</dt><dd>{currentHost.mode === 'managed' ? 'SSH 托管' : '已有受信服务'}</dd>
                  {currentHost.sshAlias ? <><dt>SSH 别名</dt><dd>{currentHost.sshAlias}</dd></> : null}
                  {currentHost.root ? <><dt>远端目录</dt><dd>{currentHost.root}</dd></> : null}
                  {currentHost.deploymentId ? <><dt>绑定部署</dt><dd>{currentHost.deploymentId}</dd></> : null}
                </dl>
              </details>
            </>
          )}
        </Card>
        {currentHost && prepare && prepare.status !== 'idle' ? (
          <Card as='section' className='cs-remotePreparePanel' aria-label='环境准备进度' aria-live='polite'>
            <div className='cs-remotePrepareHead'>
              <div className='cs-remotePrepareHeading'>
                <div className='cs-remotePrepareTitle'>{prepare.status === 'running' ? '正在准备远端环境' : prepare.status === 'done' ? '环境准备完成' : '环境准备失败'}</div>
                <div className='cs-remotePrepareHost'>{currentHost.name}</div>
              </div>
              <Badge tone={prepare.status === 'done' ? 'success' : prepare.status === 'error' ? 'danger' : 'info'}>{prepare.status === 'done' ? '已完成' : prepare.status === 'error' ? '需要处理' : '进行中'}</Badge>
            </div>
            {prepareRunning ? <p className='cs-remoteConfigHint'>可以切换到其他页面，准备会在后台继续；返回远端页可查看最新进展。</p> : null}
            <div className='cs-remotePrepareProgress'>
              <div className='cs-remotePrepareBar' role='progressbar' aria-label='环境准备进度' aria-valuemin={0} aria-valuemax={prepare.steps.length} aria-valuenow={prepareCompleted} aria-valuetext={`已完成 ${prepareCompleted} / ${prepare.steps.length} 项`}>
                <span style={{ width: `${Math.round((prepareCompleted / Math.max(1, prepare.steps.length)) * 100)}%` }} />
              </div>
              <span className='cs-remotePrepareCount'>{prepareCompleted} / {prepare.steps.length} 项</span>
            </div>
            <ol className='cs-remotePrepareSteps'>
              {prepare.steps.map((step: any, index: number) => (
                <li key={step.key} className={`cs-remotePrepareStep cs-remotePrepareStep--${step.status}`}>
                  <span className='cs-remotePrepareStepIcon' aria-hidden='true'>
                    {step.status === 'active' ? <Spinner size={14} /> : step.status === 'done' || step.status === 'skipped' ? <Icon name='check' size={14} /> : step.status === 'error' ? <Icon name='alert' size={14} /> : <span>{index + 1}</span>}
                  </span>
                  <div className='cs-remotePrepareStepBody'>
                    <div className='cs-remotePrepareStepHead'>
                      <span className='cs-remotePrepareStepLabel'>{step.label}</span>
                      {step.status === 'active' ? <span className='cs-remotePrepareStepState'>进行中</span> : null}
                      {step.status === 'done' ? <span className='cs-remotePrepareStepState'>已完成</span> : null}
                      {step.status === 'skipped' ? <span className='cs-remotePrepareStepState'>已跳过</span> : null}
                      {step.status === 'error' ? <span className='cs-remotePrepareStepState'>失败</span> : null}
                    </div>
                    {step.detail ? <div className='cs-remotePrepareStepDetail'>{step.detail}</div> : null}
                  </div>
                </li>
              ))}
            </ol>
            {prepare.status === 'error' ? <InlineError>{prepare.error}</InlineError> : null}
            {prepare.status === 'done' ? <Notice tone='info' icon='check'>远端环境已准备并连接。</Notice> : null}
            <div className='cs-remoteConfigActions'>
              {prepare.status === 'error' ? <Button size='sm' icon='refresh' disabled={prepareRunning} onClick={() => { void store.startPrepareConnect(); }}>重试准备并连接</Button> : null}
              {!prepareRunning ? <Button size='sm' variant='quiet' onClick={() => store.dismissPrepareConnect()}>关闭</Button> : null}
            </div>
          </Card>
        ) : null}
        <Card as='section' className='cs-remoteConfigCard cs-remoteModelCard' aria-label='远端模型'>
          <SectionHeader title='远端模型' actions={<Button size='sm' icon='refresh' loading={modelLoading} disabled={!ready || modelLoading} onClick={refreshModel}>刷新模型</Button>} />
          <p className='cs-remoteConfigHint'>查看远端 DSH 已保存的模型服务与凭据状态；模型与凭据不会自动从本机复制。</p>
          {!ready ? <p className='cs-remoteConfigHint'>连接远端后可查看和同步模型配置；无需登录远端。</p> : null}
          {ready && modelLoading && !modelConfig ? <InlineLoading label='正在读取远端模型…' /> : null}
          {ready && modelError ? <>
            <InlineError>{modelError}</InlineError>
            <div className='cs-remoteConfigActions'><Button size='sm' icon='refresh' disabled={modelLoading} onClick={refreshModel}>重试读取模型</Button></div>
          </> : null}
          {ready && modelNotice ? <Notice tone='info' icon='check'>{modelNotice}</Notice> : null}
          {ready && modelConfig ? <>
            {modelConfig.available ? (
              <div className='cs-remoteModelSummary' aria-label='远端模型概览'>
                <span>模型服务 <strong>{modelProviderList.length}</strong></span>
                <span>模型 <strong>{remoteModelCount}</strong></span>
                <span>凭据就绪 <strong>{credentialReadyCount}/{modelProviderList.length}</strong></span>
              </div>
            ) : null}
            {modelConfig.message && (!modelConfig.available || modelProviderList.length > 0) ? <Notice tone='info' icon='info'>{modelConfig.message}</Notice> : null}
            {modelConfig.catalog?.failures?.length ? (
              <Notice tone='warn' icon='alert'>部分模型服务读取失败：{modelConfig.catalog.failures.map((failure: any) => failure.name || failure.id || '未知服务').join('、')}。远端可能仍可使用其他服务。</Notice>
            ) : null}
            {modelProviderList.length ? (
              <div className='cs-remoteConfigList cs-remoteModelProviders'>
                {modelProviderList.map((provider: any) => {
                  const credential = credentialState(provider);
                  const isDefaultProvider = modelDefault?.provider === provider.id;
                  return (
                    <div className='cs-remoteModelProvider' key={provider.id}>
                      <div className='cs-remoteModelProviderHead'>
                        <div className='cs-remoteModelProviderTitle'>
                          <span className='cs-remoteModelProviderName'>{provider.displayName || provider.id}</span>
                          {provider.displayName && provider.displayName !== provider.id ? <span className='cs-remoteModelProviderId'>{provider.id}</span> : null}
                          {isDefaultProvider ? <Badge tone='brand'>默认模型服务</Badge> : null}
                        </div>
                        <Badge tone={credential.tone}>{credential.label}</Badge>
                      </div>
                      <div className='cs-remoteModelProviderMeta'>
                        <span>{provider.models?.length || 0} 个模型</span>
                        {provider.api ? <span>接口 {provider.api}</span> : null}
                        {provider.baseURL ? <span>{provider.baseURL}</span> : null}
                      </div>
                      {provider.models?.length ? (
                        <div className='cs-remoteModelChips' aria-label={`${provider.displayName || provider.id} 的模型`}>
                          {provider.models.map((model: any) => {
                            const isDefault = modelDefault?.provider === provider.id && modelDefault?.model === model.id;
                            return (
                              <Chip key={model.id} small dot={isDefault} tone={isDefault ? 'var(--cs-brand)' : undefined} title={model.id}>
                                {model.name || model.id}{isDefault ? ' · 默认' : ''}
                              </Chip>
                            );
                          })}
                        </div>
                      ) : <p className='cs-remoteConfigHint'>该服务没有列出模型，可能使用远端模型目录。</p>}
                    </div>
                  );
                })}
              </div>
            ) : null}
            {modelConfig.available && !modelProviderList.length ? (
              <EmptyState inline icon='sparkle' title='远端还没有模型服务' description='从本机 DSH 同步一个已配置的模型服务，即可在远端创作中使用。'>
                <Button icon='upload' disabled={modelSyncBusy || anyBusy} onClick={openModelSources}>同步本机模型…</Button>
              </EmptyState>
            ) : null}
            {defaultStatus ? (
              <div className='cs-remoteModelDefault'>
                <div className='cs-remoteModelDefaultHead'>
                  <div className='cs-remoteModelDefaultCopy'>
                    <span className='cs-remoteModelDefaultLabel'>DSH 默认模型</span>
                    <span className='cs-remoteModelDefaultValue'>{modelDefault ? `${modelDefault.provider} / ${modelDefault.model}` : '未设置'}</span>
                  </div>
                  <Badge tone={defaultStatus.tone}>{defaultStatus.label}</Badge>
                </div>
                {defaultStatus.message ? (
                  <Notice tone={defaultStatus.known ? 'warn' : 'info'} icon={defaultStatus.known ? 'alert' : 'info'}>
                    {defaultStatus.message}{defaultStatus.known && modelDefault ? ' 新对话如果跟随默认模型可能无法使用；请选择可用模型设为默认，或在创作页为对话选择模型。' : ''}
                  </Notice>
                ) : null}
                {canSetDefault ? (
                  <Field label='设置默认模型' hint='只影响远端 DSH 的默认模型，不会改动现有会话、Bot 默认或已配置的模型服务。'>
                    <Select
                      aria-label='设置默认模型'
                      value={currentDefaultOption?.usable ? currentDefaultValue : ''}
                      disabled={anyBusy || modelSyncBusy || modelLoading}
                      onChange={(event: any) => {
                        const option = configuredModelOptions.find((item: any) => item.value === event.target.value);
                        if (option) setConfirm({ type: 'defaultModel', provider: option.provider, model: option.model, modelLabel: option.label });
                      }}
                    >
                      <option value=''>{currentDefaultOption ? '选择其他可用模型' : defaultStatus.available ? '当前默认（由远端提供）' : '选择可用模型作为默认'}</option>
                      {modelProviderList.map((provider: any) => (provider.models?.length ? (
                        <optgroup key={provider.id} label={provider.displayName || provider.id}>
                          {provider.models.map((model: any) => {
                            const option = configuredModelOptions.find((item: any) => item.value === modelOptionValue(provider.id, model.id));
                            return (
                              <option key={model.id} value={modelOptionValue(provider.id, model.id)} disabled={!option?.usable}>{model.name || model.id}{model.name && model.name !== model.id ? `（${model.id}）` : ''}{option && !option.usable ? '（凭据未配置）' : ''}</option>
                            );
                          })}
                        </optgroup>
                      ) : null))}
                    </Select>
                  </Field>
                ) : null}
              </div>
            ) : null}
            {modelConfig.available && modelProviderList.length ? (
              <div className='cs-remoteModelSyncRow'>
                <div className='cs-remoteModelSyncCopy'>
                  <div className='cs-remoteModelSyncTitle'>从本机添加或更新模型服务</div>
                  <p className='cs-remoteConfigHint'>选择本机 DSH 中已配置的服务，显式同步其模型配置与凭据；只同步所选服务。</p>
                </div>
                <Button icon='upload' disabled={modelSyncBusy || anyBusy} onClick={openModelSources}>同步本机模型…</Button>
              </div>
            ) : null}
            <p className='cs-remoteConfigHint'>远端模型与凭据属于远端 DSH，不自动复制；只有你在这里显式同步时，才会发送所选模型服务的配置与本机凭据。</p>
          </> : null}
        </Card>
        <Card as='section' className='cs-remoteConfigCard' aria-label='已保存主机'>
          <SectionHeader title='已保存主机' actions={<Badge tone='neutral'>{savedHosts.length} 台</Badge>} />
          <p className='cs-remoteConfigHint'>同一时间只使用一台远端主机；切换只断开旧主机的本地观察，不取消远端任务，也不迁移数据。</p>
          {hostsLoading ? <InlineLoading label='正在读取已保存主机…' /> : null}
          {!hostsLoading && !initError && savedHosts.length === 0 ? (
            <EmptyState inline icon='server' title='还没有保存的主机' description='可以从本机标准 SSH 配置添加，或手动填写地址。'>
              <Button icon='plus' disabled={anyBusy} onClick={openAdd}>手动添加主机</Button>
            </EmptyState>
          ) : null}
          {savedHosts.length > 0 ? (
            <div className='cs-remoteConfigList'>
              {savedHosts.map((entry: { host: RemoteHostConfig; active: boolean }) => {
                const host = entry.host;
                const active = !!entry.active || host.id === activeHostId;
                return (
                  <div className='cs-remoteConfigHost' key={host.id}>
                    <div className='cs-remoteConfigHostMain'>
                      <div className='cs-remoteConfigHostName'>
                        <span>{host.name}</span>
                        {active ? <Badge tone='brand'>当前使用</Badge> : null}
                        <Badge tone='neutral'>{host.mode === 'managed' ? 'SSH 主机' : '已有受信服务'}</Badge>
                      </div>
                      <div className='cs-remoteConfigHostMeta'>{hostSummary(host)}</div>
                    </div>
                    <div className='cs-remoteConfigActions'>
                      {!active ? <Button size='sm' disabled={anyBusy} aria-label={`使用此主机：${host.name}`} onClick={() => setConfirm({ type: 'activate', id: host.id, name: host.name })}>使用此主机</Button> : null}
                      <Button size='sm' variant='danger' disabled={anyBusy} aria-label={`移除主机：${host.name}`} onClick={() => setConfirm({ type: 'remove', id: host.id, name: host.name, active })}>移除</Button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}
        </Card>
        <Card as='section' className='cs-remoteConfigCard' aria-label='从本机 SSH 配置发现'>
          <SectionHeader title='从本机 SSH 配置发现' actions={<Button size='sm' icon='refresh' loading={sshBusy} disabled={sshBusy} onClick={() => reloadSsh(true)}>重新读取 SSH 配置</Button>} />
          <p className='cs-remoteConfigHint'>只读取本机标准 SSH 配置中的主机别名，不读取私钥或密码，也不会修改 ~/.ssh/config；使用系统 SSH，严格校验主机密钥，不保存密码。</p>
          {sshError ? <InlineError>{sshError}</InlineError> : null}
          {!sshConfig && !sshError ? <InlineLoading label='正在读取本机 SSH 配置…' /> : null}
          {sshConfig && discovered.length === 0 ? (
            <EmptyState inline icon='server' title='没有发现可用的 SSH 主机' description='本机标准 SSH 配置里还没有主机别名；可以手动填写地址添加，或先在系统 SSH 配置中准备好主机。'>
              <Button icon='plus' disabled={anyBusy} onClick={openAdd}>手动添加主机</Button>
            </EmptyState>
          ) : null}
          {discovered.length > 0 ? (
            <div className='cs-remoteConfigList'>
              {discovered.map((entry: { alias: string; hostName?: string; user?: string; port?: number }) => {
                const saved = savedHosts.some(item => item.host.mode === 'managed' && item.host.sshAlias === entry.alias);
                return (
                  <div className='cs-remoteConfigHost' key={entry.alias}>
                    <div className='cs-remoteConfigHostMain'>
                      <div className='cs-remoteConfigHostName'>
                        <span>{entry.alias}</span>
                        {saved ? <Badge tone='success'>已保存</Badge> : null}
                      </div>
                      <div className='cs-remoteConfigHostMeta'>{sshEntrySummary(entry)}</div>
                    </div>
                    <div className='cs-remoteConfigActions'>
                      {!saved ? <Button size='sm' icon='plus' loading={savingAlias === entry.alias} disabled={anyBusy || (!!savingAlias && savingAlias !== entry.alias)} aria-label={`添加此主机：${entry.alias}`} onClick={() => addDiscovered(entry)}>添加此主机</Button> : null}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}
        </Card>
        {currentHost && ready ? (
          <Card as='section' className='cs-remoteConfigCard' aria-label='远端 Bot 运行副本'>
            <SectionHeader title='远端 Bot 运行副本' actions={<div className='cs-remoteConfigActions'>
              <Button size='sm' icon='refresh' loading={snapshotBusy} disabled={snapshotBusy || anyBusy} onClick={() => setSnapshotKey(key => key + 1)}>刷新远端 Bot</Button>
              <Button size='sm' icon='upload' disabled={snapshotBusy || anyBusy || !!deploymentPending} onClick={openSource}>从本机模板部署</Button>
            </div>} />
            <p className='cs-remoteConfigHint'>仅提供运行副本与版本查看；本机模板不会自动同步，已有会话组成保持固定。</p>
            {deployNotice ? <Notice tone={deploymentPending ? 'warn' : 'info'}>{deployNotice}</Notice> : null}
            {snapshotError ? <InlineError>{snapshotError}</InlineError> : null}
            {snapshotBusy && !snapshot ? <InlineLoading label='正在读取远端 Bot 列表…' /> : null}
            {snapshot && roles.length === 0 ? <EmptyState inline icon='role' title='远端还没有 Bot' description='从本机模板显式部署一个 Bot 到远端后，会显示在这里。' /> : null}
            <div className='cs-remoteConfigBots'>
              {roles.map((role: any) => {
                const deployment = snapshot?.deployments?.[role.id];
                return (
                  <div className='cs-remoteConfigBot' key={role.id}>
                    <div className='cs-remoteConfigBotName'>{role.name}</div>
                    {role.description ? <div className='cs-remoteConfigBotMeta'>{role.description}</div> : null}
                    <div className='cs-remoteConfigBotMeta'>模型：{role.model?.label || '远端 DSH 默认'} · Agent：{role.execution?.agentId || '远端默认'}</div>
                    {deployment ? <div className='cs-remoteConfigBotMeta'>来源版本 v{deployment.roleRevision} · 内容 {deployment.hash.slice(0, 12)} · Skill：{deployment.skills.map((skill: any) => `${skill.name} v${skill.version}`).join(' · ') || '无'}</div> : null}
                  </div>
                );
              })}
            </div>
          </Card>
        ) : null}
        {isActive && addOpen ? (
          <Modal
            title='添加远端主机'
            subtitle='只保存到雕龙阁自己的配置；使用系统 SSH，严格校验主机密钥，不保存密码。'
            busy={addBusy}
            onClose={closeAdd}
            footer={<>
              <Button disabled={addBusy} onClick={closeAdd}>取消</Button>
              <Button variant='primary' loading={addBusy} loadingLabel='正在保存…' onClick={submitAdd}>保存并设为当前主机</Button>
            </>}
          >
            <FieldGroup label='接入方式'>
              <SegmentedControl
                ariaLabel='接入方式'
                value={addMode}
                onChange={(value: string) => { setAddMode(value === 'external' ? 'external' : 'managed'); setFormError(''); }}
                items={[{ value: 'managed', label: 'SSH 主机' }, { value: 'external', label: '已有受信服务' }]}
              />
            </FieldGroup>
            {addMode === 'managed' ? <>
              <FormGrid>
                <Field label='显示名称'><TextInput aria-label='显示名称' value={addForm.name} maxLength={80} disabled={addBusy} onChange={(event: any) => setAddForm({ ...addForm, name: event.target.value })} /></Field>
                <Field label='主机地址'><TextInput aria-label='主机地址' value={addForm.host} disabled={addBusy} placeholder='例如 192.168.1.10 或 host.example.com' onChange={(event: any) => setAddForm({ ...addForm, host: event.target.value })} /></Field>
              </FormGrid>
              <FormGrid>
                <Field label='用户名' hint='留空使用系统 SSH 默认用户。'><TextInput aria-label='用户名' value={addForm.user} disabled={addBusy} onChange={(event: any) => setAddForm({ ...addForm, user: event.target.value })} /></Field>
                <Field label='端口' hint='1–65535，默认 22。'><TextInput aria-label='端口' inputMode='numeric' value={addForm.port} disabled={addBusy} onChange={(event: any) => setAddForm({ ...addForm, port: event.target.value })} /></Field>
              </FormGrid>
              <Field label='身份文件（可选）' hint='只保存路径引用，不读取私钥内容；留空使用系统 SSH 默认身份。'>
                <TextInput aria-label='身份文件' value={addForm.identityFile} disabled={addBusy} placeholder='例如 ~/.ssh/id_ed25519' onChange={(event: any) => setAddForm({ ...addForm, identityFile: event.target.value })} />
              </Field>
            </> : <>
              <Field label='显示名称'><TextInput aria-label='显示名称' value={addForm.name} maxLength={80} disabled={addBusy} onChange={(event: any) => setAddForm({ ...addForm, name: event.target.value })} /></Field>
              <Field label='受信服务地址' hint='已授权的远端 DSH Web 地址（http:// 或 https://）。'>
                <TextInput aria-label='受信服务地址' value={addForm.url} disabled={addBusy} placeholder='https://remote.example.com' onChange={(event: any) => setAddForm({ ...addForm, url: event.target.value })} />
              </Field>
              <Field label='访问令牌' hint='仅送至本地 Host 安全保存，已保存令牌不回显。'>
                <TextInput aria-label='访问令牌' type='password' autoComplete='new-password' value={addForm.token} disabled={addBusy} onChange={(event: any) => setAddForm({ ...addForm, token: event.target.value })} />
              </Field>
            </>}
            {formError ? <InlineError>{formError}</InlineError> : null}
          </Modal>
        ) : null}
        {isActive && sourceOpen ? (
          <Modal
            title='从本机模板部署 Bot'
            subtitle='仅读取所选本机 Bot 及其绑定的 stable Skill；本机库读取失败只影响这个区域。'
            busy={confirmBusy}
            onClose={closeSource}
            footer={<>
              <Button disabled={confirmBusy} onClick={closeSource}>取消</Button>
              <Button variant='primary' disabled={!sourceChoice || sourceLoading || !!sourceError || confirmBusy} onClick={() => setConfirm({ type: 'deploy', roleId: sourceChoice, name: selectedSource?.name || '' })}>部署到远端</Button>
            </>}
          >
            {sourceLoading ? <InlineLoading label='正在读取本机 Bot 模板…' /> : null}
            {sourceError ? <>
              <InlineError>{sourceError}</InlineError>
              <div className='cs-remoteConfigActions'><Button size='sm' icon='refresh' disabled={sourceLoading} onClick={() => loadSources()}>重试读取本机模板</Button></div>
            </> : null}
            {!sourceLoading && !sourceError ? (
              <Field label='本机 Bot 模板' hint='只列出本机已保存的 Bot；部署不会自动同步或覆盖已有远端会话。'>
                <Select aria-label='本机 Bot 模板' value={sourceChoice} disabled={confirmBusy} onChange={(event: any) => setSourceChoice(event.target.value)}>
                  <option value=''>选择本机 Bot</option>
                  {(sources || []).map(source => <option key={source.id} value={source.id}>{source.name} · v{source.revision}</option>)}
                </Select>
              </Field>
            ) : null}
          </Modal>
        ) : null}
        {isActive && modelSourceOpen ? (
          <Modal
            title='同步本机模型到远端'
            subtitle='选择一个本机 DSH 模型服务，确认后显式同步；只发送所选服务，不会复制其他模型服务或远端会话，也不会显示 API Key。'
            busy={modelSyncBusy}
            wide
            onClose={closeModelSources}
            footer={<>
              <Button disabled={modelSyncBusy} onClick={closeModelSources}>取消</Button>
              <Button variant='primary' icon='upload' loading={modelSyncBusy} loadingLabel='正在同步…' disabled={!modelSourceChoice || modelSourceLoading || !!modelSourceError || modelSyncBusy || !selectedModelSource} onClick={() => { void syncSelectedModel(); }}>
                {!selectedModelSource ? '同步到远端' : syncCredential ? '同步配置与凭据' : '仅同步模型配置'}
              </Button>
            </>}
          >
            {modelSourceLoading ? <InlineLoading label='正在读取本机模型服务…' /> : null}
            {modelSourceError ? <>
              <InlineError>{modelSourceError}</InlineError>
              <div className='cs-remoteConfigActions'><Button size='sm' icon='refresh' disabled={modelSourceLoading} onClick={() => { void loadModelSources(); }}>重试读取本机模型</Button></div>
            </> : null}
            {!modelSourceLoading && !modelSourceError ? (
              (modelSources || []).length ? (
                <>
                  <FieldGroup label='选择本机模型服务'>
                    <div className='cs-remoteModelSources'>
                      {(modelSources || []).map((source: any) => {
                        const selected = source.id === modelSourceChoice;
                        return (
                          <Button
                            key={source.id}
                            variant='quiet'
                            icon={selected ? 'check' : 'server'}
                            className={`cs-remoteModelSource${selected ? ' cs-remoteModelSource--current' : ''}`}
                            aria-pressed={selected}
                            aria-label={`选择本机模型服务：${source.displayName}`}
                            disabled={modelSyncBusy}
                            onClick={() => chooseModelSource(source)}
                          >
                            <span className='cs-remoteModelSourceText'>
                              <span className='cs-remoteModelSourceHead'>
                                <span className='cs-remoteModelSourceName'>{source.displayName}</span>
                                {source.displayName !== source.id ? <span className='cs-remoteModelSourceId'>{source.id}</span> : null}
                                <Badge tone={source.credentialConfigured ? 'success' : 'warning'}>{source.credentialConfigured ? '本机凭据已配置' : '本机无凭据'}</Badge>
                              </span>
                              <span className='cs-remoteModelSourceMeta'>{source.id} · {source.models?.length || 0} 个模型{source.baseURL ? ` · ${source.baseURL}` : ''}</span>
                            </span>
                          </Button>
                        );
                      })}
                    </div>
                  </FieldGroup>
                  {selectedModelSource ? (
                    <section className='cs-remoteModelPreview' aria-label='同步预览'>
                      <div className='cs-remoteModelPreviewHead'>
                        <div className='cs-remoteModelPreviewTitle'>将同步到远端</div>
                        <Badge tone={remoteSelectedProvider ? 'info' : 'brand'}>{remoteSelectedProvider ? '更新已有模型服务' : '新增模型服务'}</Badge>
                      </div>
                      {remoteSelectedProvider ? <Notice tone='info' icon='info'>远端已有同名模型服务（{remoteSelectedProvider.models?.length || 0} 个模型）；本次会更新该服务的配置，不会影响其他模型服务或会话。</Notice> : null}
                      <dl className='cs-remoteModelPreviewMeta'>
                        <dt>模型服务</dt>
                        <dd>{selectedModelSource.displayName}{selectedModelSource.displayName !== selectedModelSource.id ? `（${selectedModelSource.id}）` : ''}</dd>
                        <dt>模型</dt>
                        <dd>
                          {selectedModelSource.models?.length || 0} 个
                          {selectedModelSource.models?.length ? (
                            <div className='cs-remoteModelChips'>
                              {selectedModelSource.models.map((model: any) => <Chip key={model.id} small title={model.id}>{model.name || model.id}</Chip>)}
                            </div>
                          ) : null}
                        </dd>
                        <dt>接口地址</dt>
                        <dd>{selectedModelSource.baseURL || '使用 DSH 默认'}</dd>
                        <dt>API 类型</dt>
                        <dd>{selectedModelSource.api || '由 DSH 推断'}</dd>
                      </dl>
                      {canSyncCredential ? (
                        <div className='cs-remoteModelCredential'>
                          <Switch checked={modelCredentialSync} onChange={setModelCredentialSync} label='同时同步本机凭据' disabled={modelSyncBusy} />
                          <p className='cs-remoteConfigHint'>凭据只发送到远端 DSH，不显示、不回显；关闭后只同步模型配置。{remoteSelectedProvider?.apiKeyEnv && modelCredentialSync ? '远端已有的同名凭据会被本次同步的本机凭据更新。' : ''}</p>
                        </div>
                      ) : (
                        <Notice tone='warn' icon='alert'>本机模型服务「{selectedModelSource.displayName}」没有可用凭据；只会同步模型配置，远端仍需配置凭据后才能使用。</Notice>
                      )}
                      {canSyncCredential && !modelCredentialSync ? <Notice tone='warn' icon='alert'>本次不会发送凭据；远端若没有可用凭据，需要另行配置后才能使用。</Notice> : null}
                      {modelSyncError ? <InlineError>{modelSyncError}</InlineError> : null}
                    </section>
                  ) : null}
                </>
              ) : (
                <EmptyState inline icon='sparkle' title='本机没有可同步的模型服务' description='请先在本机 DSH 的模型设置中配置模型服务，再回来同步。' />
              )
            ) : null}
          </Modal>
        ) : null}
        {isActive && confirm && confirm.type === 'defaultModel' ? (
          <Modal
            title={confirmTitle()}
            busy={confirmBusy}
            onClose={() => { if (!confirmBusy) { setConfirm(null); setConfirmError(''); } }}
            footer={<>
              <Button disabled={confirmBusy} onClick={() => { if (!confirmBusy) { setConfirm(null); setConfirmError(''); } }}>取消</Button>
              <Button variant='primary' loading={confirmBusy} loadingLabel='正在保存…' onClick={handleConfirm}>设为默认</Button>
            </>}
          >
            <p className='cs-remoteConfigHint'>新对话未指定模型时将使用「{confirm.modelLabel}」；不会修改现有会话、Bot 默认或已配置的模型服务。</p>
            {confirmError ? <InlineError>{confirmError}</InlineError> : null}
          </Modal>
        ) : isActive && confirm ? (
          <ConfirmDialog
            title={confirmTitle()}
            message={confirmMessage()}
            confirmLabel={confirmLabel()}
            busy={confirmBusy}
            onCancel={() => { if (!confirmBusy) { setConfirm(null); setConfirmError(''); } }}
            onConfirm={handleConfirm}
          />
        ) : null}
      </section>
    );
  }

  function RemoteConfigPage(props: any) {
    return (
      <ErrorBoundary
        resetKey={props.store}
        fallback={(error: unknown, reset: () => void) => (
          <div className='cs-page cs-remoteConfigPage'>
            <Notice tone='warn'>远端配置页暂不可用：{messageOf(error, '页面渲染失败。')}</Notice>
            <div className='cs-remoteConfigActions'><Button onClick={reset}>重试显示</Button></div>
          </div>
        )}
      >
        <RemoteConfigInner {...props} />
      </ErrorBoundary>
    );
  }

  return { RemoteConfigPage };
}
