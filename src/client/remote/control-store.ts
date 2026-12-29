import { RemoteApiError } from './api';
import type { RemoteApi } from './api';
import { REMOTE_PREPARE_SERVER_STEPS } from '../../shared/remote';
import type { RuntimeCatalog, RuntimeInfo } from '../../shared/types';
import type {
  RemoteDeploymentResult,
  RemoteHostConfig,
  RemoteHostsView,
  RemoteRuntimeSnapshot,
  RemoteSshConfigView,
  RemoteView,
  LocalModelSource,
  RemoteModelConfigView,
  RemotePrepareProgress,
  RemotePrepareStepKey,
} from '../../shared/remote';

/** Safe default before the first status read: it never implies a connected host. */
const SAFE_VIEW: RemoteView = { host: null, phase: 'unconfigured' };

/** Automatic connection is deliberately bounded: three attempts per burst. */
export const AUTO_CONNECT_MAX_ATTEMPTS = 3;
/** Delay before the second and third attempt; the first attempt is immediate. */
export const AUTO_CONNECT_RETRY_DELAYS_MS: readonly number[] = [1500, 4000];
/** Low-frequency health / recovery probe while the page is open and visible. */
export const AUTO_RECOVERY_INTERVAL_MS = 30000;

export type PrepareConnectStepStatus = 'pending' | 'active' | 'done' | 'skipped' | 'error';
export interface PrepareConnectStep { key: string; label: string; status: PrepareConnectStepStatus; detail: string; }
export interface PrepareConnectState {
  status: 'idle' | 'running' | 'done' | 'error';
  mode: 'prepare' | 'upgrade';
  connectAfter: boolean;
  ignoreUnknown: boolean;
  hostId: string;
  steps: PrepareConnectStep[];
  currentKey: string | null;
  error: string;
  startedAt: number | null;
  finishedAt: number | null;
}
export interface RuntimePrepareState {
  status: 'idle' | 'running' | 'done' | 'error';
  runtime: string;
  name: string;
  hostId: string;
  message: string;
  startedAt: number | null;
  finishedAt: number | null;
}
function idleRuntimePrepareState(): RuntimePrepareState {
  return { status: 'idle', runtime: '', name: '', hostId: '', message: '', startedAt: null, finishedAt: null };
}
const PREPARE_STEP_DEFS = [
  { key: 'verify', label: '检查运行包与远端环境', detail: '校验雕龙阁运行包，并探测远端专用目录与现有环境' },
  { key: 'node', label: '准备 Node 运行时', detail: '下载 Node 24.22.3 并校验 SHA-256（首次需要一些时间）' },
  { key: 'upload', label: '上传雕龙阁运行时', detail: '上传运行包到远端专用目录并校验 SHA-256' },
  { key: 'install', label: '安装 DSH 与雕龙阁插件', detail: '下载并安装 DSH 0.4.0-rc.1 与雕龙阁插件，校验版本与完整性' },
  { key: 'start', label: '启动远端服务', detail: '激活专用 profile，启动 supervisor 并等待服务健康' },
  { key: 'connect', label: '连接并预检', detail: '建立 SSH 隧道，读取远端能力与快照' },
] as const;
function prepareConnectSteps(): PrepareConnectStep[] {
  return PREPARE_STEP_DEFS.map(step => ({ ...step, status: 'pending' }));
}
function idlePrepareConnectState(): PrepareConnectState {
  return { status: 'idle', mode: 'prepare', connectAfter: true, ignoreUnknown: false, hostId: '', steps: prepareConnectSteps(), currentKey: null, error: '', startedAt: null, finishedAt: null };
}
function prepareErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

/** Errors that need a user or configuration change; retrying cannot fix them. */
const NON_RETRYABLE_CONNECT_CODES = new Set([
  'AUTH_REQUIRED', 'INCOMPATIBLE', 'HOST_IDENTITY', 'INVALID_CONFIG',
  'NOT_PREPARED', 'CONFIRMATION_REQUIRED', 'CORRUPT_CONFIG', 'CLOSED',
  'LIMIT', 'FORBIDDEN', 'NOT_FOUND', 'PAYLOAD_TOO_LARGE', 'VALIDATION_ERROR',
]);

function connectErrorCode(error: unknown): string {
  if (error instanceof RemoteApiError) return error.code;
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    if (typeof code === 'string') return code;
  }
  return '';
}

export function isRetryableConnectError(error: unknown): boolean {
  return !NON_RETRYABLE_CONNECT_CODES.has(connectErrorCode(error));
}

function connectFailurePhase(error: unknown): RemoteView['phase'] {
  switch (connectErrorCode(error)) {
    case 'AUTH_REQUIRED': return 'auth-required';
    case 'INCOMPATIBLE': return 'incompatible';
    default: return 'error';
  }
}

export function connectFailureMessage(
  error: unknown,
  mode: 'final' | 'retry' | 'paused',
  attempt = 0,
  max = AUTO_CONNECT_MAX_ATTEMPTS,
): string {
  const code = connectErrorCode(error);
  if (mode !== 'final') {
    const network = code === 'NETWORK_ERROR' || code === 'TIMEOUT' || code === 'DISCONNECTED';
    const subject = network ? '网络暂时不可用' : '远端暂时无法连接';
    if (mode === 'retry') return `${subject}，正在自动重试（${attempt}/${max}）…`;
    return `${subject}，自动连接已暂停；${network ? '网络恢复后' : '远端恢复后'}会自动继续。`;
  }
  switch (code) {
    case 'AUTH_REQUIRED': return '远端需要重新授权，请在远端配置中更新访问令牌。';
    case 'INCOMPATIBLE': return '远端运行时版本不兼容，请更新并连接。';
    case 'HOST_IDENTITY': return '远端主机身份不匹配，请确认主机配置。';
    case 'INVALID_CONFIG': return '远端主机配置无效，请检查 SSH 或地址设置。';
    case 'NOT_PREPARED': return '远端环境尚未准备，请在远端配置页准备并连接。';
    case 'CONFIRMATION_REQUIRED': return '该操作需要确认，请前往远端配置页处理。';
    case 'CORRUPT_CONFIG': return '远端主机配置已损坏，请在远端配置页重新保存。';
    case 'CLOSED': return '远端连接已关闭。';
    case 'LIMIT': return '远端数据超过传输限额，请检查远端会话大小。';
    case 'NETWORK_ERROR': return '网络暂时不可用，请检查网络后重试。';
    case 'TIMEOUT': return '连接远端超时，请检查网络后重试。';
    case 'DISCONNECTED': return '远端连接已断开，请重新连接。';
    default:
      return error instanceof Error && error.message
        ? error.message
        : '连接远端失败，请检查网络或远端配置。';
  }
}

/**
 * Local observation state shared by the work-location picker, the remote config
 * page and the remote creation shell. It only holds local Host data: init()
 * reads status + hosts and never connects, prepares or starts anything.
 *
 * Explicit connect() is a single user action. Automatic paths use autoConnect(),
 * which retries a bounded number of times, then keeps a low-frequency supervisor
 * alive so online / visible / focused / recovered networks resume without user
 * action. Page navigation never calls either method.
 */
export class RemoteControlStore {
  private listeners = new Set<() => void>();
  private revision = 0;
  private currentView: RemoteView = { ...SAFE_VIEW };
  private currentHosts: RemoteHostsView | null = null;
  private currentSshConfig: RemoteSshConfigView | null = null;
  private initializing: Promise<void> | null = null;
  private sshLoading: Promise<RemoteSshConfigView> | null = null;
  private sshGeneration = 0;
  private prepareConnectState: PrepareConnectState = idlePrepareConnectState();
  private prepareConnectRun: Promise<RemoteView | null> | null = null;
  private prepareJob = 0;
  private runtimePrepareState: RuntimePrepareState = idleRuntimePrepareState();
  private runtimePrepareRun: Promise<RuntimeInfo | null> | null = null;
  private runtimePrepareJob = 0;
  private connectRun: Promise<RemoteView> | null = null;
  private connectGeneration = 0;
  private autoRecoveryActive = false;
  private autoConnectSuppressed = false;
  private recoveryTimer: ReturnType<typeof setInterval> | null = null;
  private recoveryListenersAttached = false;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private retryResolve: (() => void) | null = null;
  private disposed = false;

  constructor(readonly api: RemoteApi) {}

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  version = (): number => this.revision;

  get view(): RemoteView { return this.currentView; }
  get hosts(): RemoteHostsView | null { return this.currentHosts; }
  get sshConfig(): RemoteSshConfigView | null { return this.currentSshConfig; }
  get prepareConnect(): PrepareConnectState { return this.prepareConnectState; }
  get runtimePrepare(): RuntimePrepareState { return this.runtimePrepareState; }

  private emit(): void {
    this.revision++;
    for (const listener of [...this.listeners]) listener();
  }

  private async loadStatusAndHosts(): Promise<void> {
    const [view, hosts] = await Promise.all([this.api.status(), this.api.hosts()]);
    this.currentView = view;
    this.currentHosts = hosts;
    this.emit();
  }

  /**
   * Load local Host status + hosts exactly once. Concurrent callers share the
   * in-flight promise; a rejected load is forgotten so a later call can retry.
   */
  init(): Promise<void> {
    if (this.initializing) return this.initializing;
    let run: Promise<void>;
    run = this.loadStatusAndHosts().then(
      () => undefined,
      (error) => {
        if (this.initializing === run) this.initializing = null;
        throw error;
      },
    );
    this.initializing = run;
    return run;
  }

  /** Re-read status + hosts and notify subscribers. */
  async refresh(): Promise<void> {
    try {
      await this.loadStatusAndHosts();
      this.initializing = Promise.resolve();
    } catch (error) {
      this.initializing = null;
      throw error;
    }
  }

  /**
   * Read the standard local SSH config through the Host (cache unless force).
   * The Host only parses host aliases; it never reads private keys or modifies
   * ~/.ssh/config. Failures are thrown for the caller to display.
   */
  loadSshConfig(force = false): Promise<RemoteSshConfigView> {
    if (!force && this.currentSshConfig) return Promise.resolve(this.currentSshConfig);
    if (!force && this.sshLoading) return this.sshLoading;
    const generation = ++this.sshGeneration;
    const run = this.api.sshConfig().then((config) => {
      if (generation === this.sshGeneration) {
        this.currentSshConfig = config;
        this.emit();
      }
      return config;
    });
    this.sshLoading = run;
    const clear = () => { if (this.sshLoading === run) this.sshLoading = null; };
    run.then(clear, clear);
    return run;
  }

  private async commitView(view: RemoteView): Promise<RemoteView> {
    this.currentView = view;
    if (this.prepareConnectState.status !== 'running' && this.prepareConnectState.hostId && this.prepareConnectState.hostId !== (view.host?.id ?? '')) {
      this.prepareConnectState = idlePrepareConnectState();
    }
    if (this.runtimePrepareState.hostId && this.runtimePrepareState.hostId !== (view.host?.id ?? '')) {
      this.runtimePrepareJob += 1;
      this.runtimePrepareState = idleRuntimePrepareState();
      this.runtimePrepareRun = null;
    }
    this.emit();
    const hosts = await this.api.hosts();
    this.currentHosts = hosts;
    this.emit();
    return view;
  }

  private setFailure(error: unknown): void {
    this.currentView = {
      ...this.currentView,
      phase: connectFailurePhase(error),
      message: connectFailureMessage(error, 'final'),
      capabilities: undefined,
    };
    this.emit();
  }

  private waitForRetry(ms: number): Promise<void> {
    return new Promise((resolve) => {
      this.retryResolve = resolve;
      this.retryTimer = setTimeout(() => {
        this.retryTimer = null;
        this.retryResolve = null;
        resolve();
      }, ms);
    });
  }

  private cancelRetryWait(): void {
    if (this.retryTimer !== null) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    const resolve = this.retryResolve;
    this.retryResolve = null;
    if (resolve) resolve();
  }

  private handleOnline = (): void => { this.resumeFromEnvironment(); };
  private handleFocus = (): void => { this.resumeFromEnvironment(); };
  private handleVisibility = (): void => {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') this.resumeFromEnvironment();
  };

  private startAutoRecovery(): void {
    if (this.disposed || this.autoRecoveryActive) return;
    this.autoRecoveryActive = true;
    if (typeof window !== 'undefined') {
      window.addEventListener('online', this.handleOnline);
      window.addEventListener('focus', this.handleFocus);
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibility);
    }
    this.recoveryListenersAttached = true;
    this.recoveryTimer = setInterval(() => { void this.recoverTick(); }, AUTO_RECOVERY_INTERVAL_MS);
  }

  private stopAutoRecovery(): void {
    if (this.recoveryTimer !== null) {
      clearInterval(this.recoveryTimer);
      this.recoveryTimer = null;
    }
    if (this.recoveryListenersAttached) {
      if (typeof window !== 'undefined') {
        window.removeEventListener('online', this.handleOnline);
        window.removeEventListener('focus', this.handleFocus);
      }
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', this.handleVisibility);
      }
      this.recoveryListenersAttached = false;
    }
    this.autoRecoveryActive = false;
  }

  /** Stop the supervisor and fence any in-flight automatic result. */
  private suspendAutoRecovery(): void {
    this.autoConnectSuppressed = true;
    this.connectGeneration++;
    this.cancelRetryWait();
    this.stopAutoRecovery();
    this.connectRun = null;
  }

  private resumeFromEnvironment(): void {
    if (this.disposed || !this.autoRecoveryActive || this.autoConnectSuppressed) return;
    if (!this.currentView.host) return;
    const phase = this.currentView.phase;
    if (phase === 'ready' || phase === 'needs-update' || phase === 'connecting' || phase === 'auth-required' || phase === 'incompatible') return;
    void this.autoConnect(false).catch(() => {});
  }

  private async applyAutoConnectedView(view: RemoteView, generation: number): Promise<RemoteView | null> {
    if (this.disposed || generation !== this.connectGeneration) return null;
    this.currentView = view;
    this.emit();
    try {
      const hosts = await this.api.hosts();
      if (this.disposed || generation !== this.connectGeneration) return null;
      this.currentHosts = hosts;
      this.emit();
    } catch {
      // A successful connection must not be discarded because the host list read failed.
    }
    if (this.disposed || generation !== this.connectGeneration) return null;
    this.startAutoRecovery();
    return view;
  }

  private async probeOnce(): Promise<void> {
    if (this.disposed || this.autoConnectSuppressed || this.connectRun || !this.currentView.host) return;
    const generation = ++this.connectGeneration;
    try {
      const view = await this.api.connect();
      await this.applyAutoConnectedView(view, generation);
    } catch (error) {
      if (this.disposed || generation !== this.connectGeneration) return;
      if (this.currentView.phase === 'ready') return;
      if (!isRetryableConnectError(error)) {
        this.setFailure(error);
        this.stopAutoRecovery();
      }
    }
  }

  private async checkHostHealth(): Promise<void> {
    try {
      const status = await this.api.status();
      if (this.disposed || this.autoConnectSuppressed || this.connectRun) return;
      if (!status.host) {
        this.currentView = status;
        this.emit();
        this.stopAutoRecovery();
        return;
      }
      if (status.phase === this.currentView.phase) return;
      // A Host auto-reconnect is already in progress: keep the live workspace
      // visible and let the observation stream report reconnecting/ready.
      if (status.phase === 'connecting' && (this.currentView.phase === 'ready' || this.currentView.phase === 'needs-update')) return;
      this.currentView = status;
      this.emit();
      if (status.phase === 'disconnected' || status.phase === 'error') {
        void this.autoConnect(false).catch(() => {});
        return;
      }
      if (status.phase !== 'ready' && status.phase !== 'connecting') this.stopAutoRecovery();
    } catch {
      // Health probes are best effort; the observation stream still reports live status.
    }
  }

  private async recoverTick(): Promise<void> {
    if (this.disposed || this.autoConnectSuppressed || !this.currentView.host) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    if (this.connectRun) return;
    const phase = this.currentView.phase;
    if (phase === 'ready' || phase === 'needs-update' || phase === 'connecting') {
      await this.checkHostHealth();
      return;
    }
    if (phase === 'auth-required' || phase === 'incompatible') return;
    await this.probeOnce();
  }

  private async runAutoConnect(generation: number): Promise<RemoteView> {
    let lastError: unknown;
    for (let attempt = 1; attempt <= AUTO_CONNECT_MAX_ATTEMPTS; attempt++) {
      if (this.disposed || generation !== this.connectGeneration || this.autoConnectSuppressed) {
        return this.currentView;
      }
      this.currentView = {
        ...this.currentView,
        phase: 'connecting',
        message: attempt === 1
          ? '正在连接远端…'
          : connectFailureMessage(lastError, 'retry', attempt),
      };
      this.emit();
      try {
        const view = await this.api.connect();
        const applied = await this.applyAutoConnectedView(view, generation);
        return applied ?? this.currentView;
      } catch (error) {
        lastError = error;
        if (this.disposed || generation !== this.connectGeneration || this.autoConnectSuppressed) {
          return this.currentView;
        }
        if (!isRetryableConnectError(error)) {
          this.setFailure(error);
          this.stopAutoRecovery();
          throw new RemoteApiError(
            connectFailureMessage(error, 'final'),
            connectErrorCode(error) || 'REMOTE_ERROR',
          );
        }
        if (attempt < AUTO_CONNECT_MAX_ATTEMPTS) {
          this.currentView = {
            ...this.currentView,
            phase: 'connecting',
            message: connectFailureMessage(error, 'retry', attempt + 1),
          };
          this.emit();
          await this.waitForRetry(AUTO_CONNECT_RETRY_DELAYS_MS[Math.min(attempt - 1, AUTO_CONNECT_RETRY_DELAYS_MS.length - 1)]);
          continue;
        }
        this.currentView = {
          ...this.currentView,
          phase: 'disconnected',
          message: connectFailureMessage(error, 'paused'),
          capabilities: undefined,
        };
        this.emit();
        this.startAutoRecovery();
        return this.currentView;
      }
    }
    return this.currentView;
  }

  /**
   * Automatic path: at most three attempts per burst, then a low-frequency
   * supervisor that resumes on online / visible / focused / next probe.
   * A transient outage resolves with a paused view (no toast / thrown error);
   * only errors that require configuration reject.
   */
  autoConnect(clearSuppression = false): Promise<RemoteView> {
    if (clearSuppression) this.autoConnectSuppressed = false;
    if (this.disposed || this.autoConnectSuppressed) return Promise.resolve(this.currentView);
    if (this.connectRun) return this.connectRun;
    const phase = this.currentView.phase;
    if (phase === 'ready' || phase === 'needs-update' || phase === 'connecting') {
      this.startAutoRecovery();
      return Promise.resolve(this.currentView);
    }
    if (phase === 'auth-required' || phase === 'incompatible') {
      this.stopAutoRecovery();
      return Promise.resolve(this.currentView);
    }
    if (!this.currentView.host) return Promise.resolve(this.currentView);
    const generation = ++this.connectGeneration;
    let tracked: Promise<RemoteView>;
    tracked = this.runAutoConnect(generation).finally(() => {
      if (this.connectRun === tracked) this.connectRun = null;
    });
    this.connectRun = tracked;
    return tracked;
  }

  /** Explicit single user-initiated connect; failures keep their original error. */
  async connect(): Promise<RemoteView> {
    if (this.disposed) return this.currentView;
    this.autoConnectSuppressed = false;
    if (this.connectRun) {
      // A user click during an automatic backoff retries now instead of waiting.
      this.cancelRetryWait();
      return this.connectRun;
    }
    const generation = ++this.connectGeneration;
    const run = (async (): Promise<RemoteView> => {
      try {
        const view = await this.api.connect();
        if (this.disposed || generation !== this.connectGeneration) return this.currentView;
        const committed = await this.commitView(view);
        if (this.disposed || generation !== this.connectGeneration) return this.currentView;
        if (this.autoRecoveryActive) this.startAutoRecovery();
        return committed;
      } catch (error) {
        // Explicit connect keeps the existing view: the config page shows the
        // error inline and offers the same retry action.
        throw error;
      }
    })();
    this.connectRun = run;
    try {
      return await run;
    } finally {
      if (this.connectRun === run) this.connectRun = null;
    }
  }

  async disconnect(): Promise<RemoteView> {
    this.suspendAutoRecovery();
    const view = await this.api.disconnect();
    if (this.disposed) return this.currentView;
    return this.commitView(view);
  }

  async saveHost(host: RemoteHostConfig, token?: string): Promise<RemoteView> {
    this.suspendAutoRecovery();
    // Secrets travel only in the dedicated token argument, never inside the host config.
    const { token: _ignored, ...config } = host as RemoteHostConfig & { token?: string };
    const view = await this.api.saveHost(config, token || undefined);
    return this.commitView(view);
  }

  async activateHost(id: string): Promise<RemoteView> {
    this.suspendAutoRecovery();
    return this.commitView(await this.api.activateHost(id));
  }

  async removeHost(id: string): Promise<RemoteView> {
    this.suspendAutoRecovery();
    return this.commitView(await this.api.removeHost(id));
  }

  private async runLifecycle(run: () => Promise<unknown>): Promise<unknown> {
    this.suspendAutoRecovery();
    const result = await run();
    await this.refresh();
    return result;
  }

  prepare(): Promise<unknown> { return this.runLifecycle(() => this.api.prepare()); }
  start(): Promise<unknown> { return this.runLifecycle(() => this.api.start()); }

  /**
   * Run prepare → start → connect as one background job held by the shared store.
   * The config page can unmount / switch pages while the job and its progress stay alive.
   */
  startPrepareConnect(): Promise<RemoteView | null> {
    if (this.disposed) return Promise.resolve(null);
    if (this.prepareConnectRun) return this.prepareConnectRun;
    const hostId = this.currentView.host?.id ?? '';
    if (!hostId) return Promise.resolve(null);
    const job = ++this.prepareJob;
    this.prepareConnectState = {
      status: 'running',
      mode: 'prepare',
      connectAfter: true,
      ignoreUnknown: false,
      hostId,
      steps: prepareConnectSteps(),
      currentKey: 'verify',
      error: '',
      startedAt: Date.now(),
      finishedAt: null,
    };
    this.emit();
    let run: Promise<RemoteView | null>;
    run = this.runPrepareConnect(job).finally(() => {
      if (this.prepareConnectRun === run) this.prepareConnectRun = null;
    });
    this.prepareConnectRun = run;
    return run;
  }

  dismissPrepareConnect(): void {
    if (this.prepareConnectState.status === 'running') return;
    this.prepareConnectState = idlePrepareConnectState();
    this.emit();
  }

  private updatePrepareStep(key: string, status: PrepareConnectStepStatus, detail?: string): void {
    if (this.disposed) return;
    this.prepareConnectState = {
      ...this.prepareConnectState,
      steps: this.prepareConnectState.steps.map(step => step.key === key ? { ...step, status, ...(detail ? { detail } : {}) } : step),
      currentKey: status === 'active' ? key : this.prepareConnectState.currentKey,
    };
    this.emit();
  }

  private applyPrepareProgress(progress: RemotePrepareProgress, job: number): void {
    if (job !== this.prepareJob || this.disposed) return;
    const steps = this.prepareConnectState.steps.map(step => {
      if (!REMOTE_PREPARE_SERVER_STEPS.includes(step.key as RemotePrepareStepKey)) return step;
      const serverStep = progress.steps?.[step.key as RemotePrepareStepKey];
      return serverStep ? { ...step, status: serverStep.status, detail: serverStep.detail ?? step.detail } : step;
    });
    const failed = steps.find(step => step.status === 'error');
    const active = steps.find(step => step.status === 'active');
    this.prepareConnectState = {
      ...this.prepareConnectState,
      steps,
      currentKey: failed?.key ?? active?.key ?? this.prepareConnectState.currentKey,
      ...(progress.error ? { error: progress.error } : {}),
    };
    this.emit();
  }

  private async pollPrepareProgress(job: number, final = false): Promise<void> {
    if (typeof this.api.prepareProgress !== 'function') return;
    try {
      const progress = await this.api.prepareProgress();
      if (job !== this.prepareJob || this.disposed) return;
      const meaningful = progress.running || Boolean(progress.error) || Boolean(progress.finishedAt)
        || REMOTE_PREPARE_SERVER_STEPS.some(key => progress.steps?.[key]?.status && progress.steps[key].status !== 'pending');
      if (!meaningful) return;
      if (!final && !progress.running) return;
      this.applyPrepareProgress(progress, job);
    } catch {
      // Progress polling is best-effort; the prepare request remains authoritative.
    }
  }

  private async runPrepareConnect(job: number): Promise<RemoteView | null> {
    let timer: ReturnType<typeof setInterval> | null = null;
    try {
      const preparePromise = this.prepare();
      timer = setInterval(() => { void this.pollPrepareProgress(job); }, 500);
      void this.pollPrepareProgress(job);
      await preparePromise;
      if (timer) { clearInterval(timer); timer = null; }
      if (job !== this.prepareJob || this.disposed) return null;
      await this.pollPrepareProgress(job, true);
      if (job !== this.prepareJob || this.disposed) return null;
      const serverSteps = this.prepareConnectState.steps.filter(step => REMOTE_PREPARE_SERVER_STEPS.includes(step.key as RemotePrepareStepKey));
      if (!serverSteps.some(step => step.status === 'error')) {
        for (const key of REMOTE_PREPARE_SERVER_STEPS) {
          const step = this.prepareConnectState.steps.find(item => item.key === key);
          if (step && (step.status === 'pending' || step.status === 'active')) {
            this.prepareConnectState = {
              ...this.prepareConnectState,
              steps: this.prepareConnectState.steps.map(item => item.key === key ? { ...item, status: 'done' as const, detail: item.detail || '已完成' } : item),
            };
          }
        }
        this.emit();
      }
      this.updatePrepareStep('start', 'active', '激活专用 profile，启动 supervisor 并等待服务健康');
      await this.start();
      if (job !== this.prepareJob || this.disposed) return null;
      this.updatePrepareStep('start', 'done', '专用服务已启动');
      this.updatePrepareStep('connect', 'active', '建立 SSH 隧道，读取远端能力与快照');
      const view = await this.connect();
      if (job !== this.prepareJob || this.disposed) return null;
      this.updatePrepareStep('connect', 'done', '已连接并完成预检');
      this.prepareConnectState = { ...this.prepareConnectState, status: 'done', currentKey: null, error: '', finishedAt: Date.now() };
      this.emit();
      return view;
    } catch (error) {
      if (timer) { clearInterval(timer); timer = null; }
      if (job !== this.prepareJob || this.disposed) return null;
      await this.pollPrepareProgress(job, true);
      if (job !== this.prepareJob || this.disposed) return null;
      this.failPrepareConnect(error, job);
      return null;
    } finally {
      if (timer) clearInterval(timer);
    }
  }

  /**
   * Run upgrade (and optional reconnect) as one background job using the same
   * progress panel as prepare-connect. The confirmation modal closes immediately.
   */
  startUpgrade(ignoreUnknown = false, connectAfter = true): Promise<RemoteView | null> {
    if (this.disposed) return Promise.resolve(null);
    if (this.prepareConnectRun) return this.prepareConnectRun;
    const hostId = this.currentView.host?.id ?? '';
    if (!hostId) return Promise.resolve(null);
    const job = ++this.prepareJob;
    this.prepareConnectState = {
      status: 'running',
      mode: 'upgrade',
      connectAfter,
      ignoreUnknown,
      hostId,
      steps: prepareConnectSteps(),
      currentKey: 'verify',
      error: '',
      startedAt: Date.now(),
      finishedAt: null,
    };
    this.emit();
    let run: Promise<RemoteView | null>;
    run = this.runUpgrade(job, ignoreUnknown).finally(() => {
      if (this.prepareConnectRun === run) this.prepareConnectRun = null;
    });
    this.prepareConnectRun = run;
    return run;
  }

  private async runUpgrade(job: number, ignoreUnknown: boolean): Promise<RemoteView | null> {
    let timer: ReturnType<typeof setInterval> | null = null;
    try {
      this.suspendAutoRecovery();
      const upgradePromise = this.api.upgrade(ignoreUnknown);
      timer = setInterval(() => { void this.pollPrepareProgress(job); }, 500);
      void this.pollPrepareProgress(job);
      const result = await upgradePromise as any;
      if (timer) { clearInterval(timer); timer = null; }
      if (job !== this.prepareJob || this.disposed) return null;
      await this.pollPrepareProgress(job, true);
      if (job !== this.prepareJob || this.disposed) return null;
      await this.refresh();
      if (job !== this.prepareJob || this.disposed) return null;
      const deferred = result?.deferred === true || result?.upgradePending === true || this.currentView.upgradePending === true;
      if (deferred) throw new Error(this.currentView.message || result?.message || '更新已延期：远端存在运行中或状态未知的工作。');
      const serverSteps = this.prepareConnectState.steps.filter(step => REMOTE_PREPARE_SERVER_STEPS.includes(step.key as RemotePrepareStepKey));
      if (!serverSteps.some(step => step.status === 'error')) {
        for (const key of REMOTE_PREPARE_SERVER_STEPS) {
          const step = this.prepareConnectState.steps.find(item => item.key === key);
          if (step && (step.status === 'pending' || step.status === 'active')) {
            this.prepareConnectState = {
              ...this.prepareConnectState,
              steps: this.prepareConnectState.steps.map(item => item.key === key ? { ...item, status: 'done' as const, detail: item.detail || '已完成' } : item),
            };
          }
        }
        this.emit();
      }
      this.updatePrepareStep('start', 'done', '远端服务已启动');
      if (this.prepareConnectState.connectAfter) {
        this.updatePrepareStep('connect', 'active', '建立 SSH 隧道，读取远端能力与快照');
        const view = await this.connect();
        if (job !== this.prepareJob || this.disposed) return null;
        this.updatePrepareStep('connect', 'done', '已连接并完成预检');
        this.prepareConnectState = { ...this.prepareConnectState, status: 'done', currentKey: null, error: '', finishedAt: Date.now() };
        this.emit();
        return view;
      }
      this.updatePrepareStep('connect', 'skipped', '未请求自动重连；请手动连接');
      this.prepareConnectState = { ...this.prepareConnectState, status: 'done', currentKey: null, error: '', finishedAt: Date.now() };
      this.emit();
      return this.currentView;
    } catch (error) {
      if (timer) { clearInterval(timer); timer = null; }
      if (job !== this.prepareJob || this.disposed) return null;
      await this.pollPrepareProgress(job, true);
      if (job !== this.prepareJob || this.disposed) return null;
      await this.refresh().catch(() => undefined);
      if (job !== this.prepareJob || this.disposed) return null;
      this.failPrepareConnect(error, job);
      return null;
    } finally {
      if (timer) clearInterval(timer);
    }
  }

  private failPrepareConnect(error: unknown, job: number): void {
    if (job !== this.prepareJob || this.disposed) return;
    const message = prepareErrorMessage(error, '请稍后重试。');
    const fallbackLabel = this.prepareConnectState.mode === 'upgrade' ? '远端更新' : '环境准备';
    const failed = this.prepareConnectState.steps.find(step => step.status === 'error')
      ?? this.prepareConnectState.steps.find(step => step.status === 'active')
      ?? this.prepareConnectState.steps.find(step => step.key === this.prepareConnectState.currentKey);
    const stepDetail = this.prepareConnectState.mode === 'upgrade' ? '更新未完成，请查看下方说明。' : message;
    const steps = this.prepareConnectState.steps.map(step => step === failed ? { ...step, status: 'error' as const, detail: stepDetail } : step);
    this.prepareConnectState = {
      ...this.prepareConnectState,
      status: 'error',
      currentKey: failed?.key ?? null,
      error: `${failed?.label ?? fallbackLabel}失败：${message}`,
      finishedAt: Date.now(),
      steps,
    };
    this.emit();
  }
  upgrade(ignoreUnknown = false): Promise<unknown> { return this.runLifecycle(() => this.api.upgrade(ignoreUnknown)); }

  deploy(roleId: string): Promise<RemoteDeploymentResult> {
    return this.api.deploy(roleId) as Promise<RemoteDeploymentResult>;
  }

  loadSources(): Promise<any[]> {
    return this.api.deploySources();
  }

  snapshot(conversationId?: string): Promise<RemoteRuntimeSnapshot> {
    return this.api.snapshot(conversationId);
  }

  modelSources(): Promise<LocalModelSource[]> { return this.api.modelSources(); }
  modelConfig(): Promise<RemoteModelConfigView> { return this.api.modelConfig(); }
  syncModel(providerId: string, includeCredential = true): Promise<RemoteModelConfigView> { return this.api.syncModel(providerId, includeCredential); }
  setDefaultModel(provider: string, model: string): Promise<RemoteModelConfigView> { return this.api.setDefaultModel(provider, model); }
  runtimes(): Promise<RuntimeCatalog> {
    if (typeof this.api.runtimes !== 'function') return Promise.reject(new RemoteApiError('当前远端连接不支持执行运行时检查。', 'REMOTE_ERROR'));
    return this.api.runtimes();
  }
  prepareRuntime(runtime: string): Promise<RuntimeInfo> {
    if (typeof this.api.prepareRuntime !== 'function') return Promise.reject(new RemoteApiError('当前远端连接不支持准备执行运行时。', 'REMOTE_ERROR'));
    return this.api.prepareRuntime(runtime);
  }

  /** Run runtime preparation in the background; state survives page switches via the shared store. */
  startPrepareRuntime(runtime: string, name?: string): Promise<RuntimeInfo | null> {
    if (this.disposed) return Promise.resolve(null);
    const hostId = this.currentView.host?.id ?? '';
    if (this.runtimePrepareRun && this.runtimePrepareState.status === 'running' && this.runtimePrepareState.hostId === hostId) {
      return this.runtimePrepareRun;
    }
    if (typeof this.api.prepareRuntime !== 'function') {
      this.runtimePrepareState = { status: 'error', runtime, name: name || runtime, hostId, message: '当前远端连接不支持准备执行运行时。', startedAt: Date.now(), finishedAt: Date.now() };
      this.emit();
      return Promise.resolve(null);
    }
    const label = name || (runtime === 'codex' ? 'Codex' : runtime === 'claude-code' ? 'Claude Code' : runtime);
    const job = ++this.runtimePrepareJob;
    this.runtimePrepareState = { status: 'running', runtime, name: label, hostId, message: '', startedAt: Date.now(), finishedAt: null };
    this.emit();
    const run = (async (): Promise<RuntimeInfo | null> => {
      try {
        const info = await this.prepareRuntime(runtime);
        if (job !== this.runtimePrepareJob || this.disposed) return null;
        const message = `${info.name} 运行时已准备${info.available ? '，可以在新对话中使用。' : `，但当前仍不可用：${info.message || '请检查远端 CLI 配置。'}`}`;
        this.runtimePrepareState = { ...this.runtimePrepareState, status: 'done', message, finishedAt: Date.now() };
        this.emit();
        return info;
      } catch (error) {
        if (job !== this.runtimePrepareJob || this.disposed) return null;
        this.runtimePrepareState = { ...this.runtimePrepareState, status: 'error', message: `准备运行时失败：${prepareErrorMessage(error, '请稍后重试。')}`, finishedAt: Date.now() };
        this.emit();
        return null;
      } finally {
        if (this.runtimePrepareJob === job) this.runtimePrepareRun = null;
      }
    })();
    this.runtimePrepareRun = run;
    return run;
  }

  /** Release timers and listeners when the plugin view unmounts. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.prepareJob += 1;
    this.runtimePrepareJob += 1;
    this.runtimePrepareState = idleRuntimePrepareState();
    this.runtimePrepareRun = null;
    this.suspendAutoRecovery();
    this.listeners.clear();
  }
}