import type { RemoteApi } from './api';
import type {
  RemoteDeploymentResult,
  RemoteHostConfig,
  RemoteHostsView,
  RemoteRuntimeSnapshot,
  RemoteSshConfigView,
  RemoteView,
  LocalModelSource,
  RemoteModelConfigView,
} from '../../shared/remote';

/** Safe default before the first status read: it never implies a connected host. */
const SAFE_VIEW: RemoteView = { host: null, phase: 'unconfigured' };

/**
 * Local observation state shared by the work-location picker, the remote config
 * page and the remote creation shell. It only holds local Host data: init()
 * reads status + hosts and never connects, prepares or starts anything.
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

  constructor(readonly api: RemoteApi) {}

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  version = (): number => this.revision;

  get view(): RemoteView { return this.currentView; }
  get hosts(): RemoteHostsView | null { return this.currentHosts; }
  get sshConfig(): RemoteSshConfigView | null { return this.currentSshConfig; }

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
    this.emit();
    const hosts = await this.api.hosts();
    this.currentHosts = hosts;
    this.emit();
    return view;
  }

  async connect(): Promise<RemoteView> {
    return this.commitView(await this.api.connect());
  }

  async disconnect(): Promise<RemoteView> {
    return this.commitView(await this.api.disconnect());
  }

  async saveHost(host: RemoteHostConfig, token?: string): Promise<RemoteView> {
    // Secrets travel only in the dedicated token argument, never inside the host config.
    const { token: _ignored, ...config } = host as RemoteHostConfig & { token?: string };
    const view = await this.api.saveHost(config, token || undefined);
    return this.commitView(view);
  }

  async activateHost(id: string): Promise<RemoteView> {
    return this.commitView(await this.api.activateHost(id));
  }

  async removeHost(id: string): Promise<RemoteView> {
    return this.commitView(await this.api.removeHost(id));
  }

  private async runLifecycle(run: () => Promise<unknown>): Promise<unknown> {
    const result = await run();
    await this.refresh();
    return result;
  }

  prepare(): Promise<unknown> { return this.runLifecycle(() => this.api.prepare()); }
  start(): Promise<unknown> { return this.runLifecycle(() => this.api.start()); }
  upgrade(): Promise<unknown> { return this.runLifecycle(() => this.api.upgrade()); }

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
}
