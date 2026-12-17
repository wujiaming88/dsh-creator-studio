import type { ChannelPack, CreationRecord, RoleProfile } from '../shared/types';
import { relativeTime } from './format';

function stageOf(creation: CreationRecord): { label: string; tone: string } {
  if (creation.executionSessionId) return { label: '执行会话已启动', tone: 'success' };
  if (creation.brief) return { label: '任务书待确认', tone: 'warning' };
  return { label: '任务书生成中', tone: 'info' };
}

function excerpt(text: string, max = 48): string {
  const oneLine = text.replace(/\s+/g, ' ').trim();
  return oneLine.length > max ? `${oneLine.slice(0, max)}…` : oneLine;
}

export function createCreatePages(React: any, core: any) {
  const { useState, useEffect } = React;
  const { Icon, Badge, RoleAvatar, ChannelChip, PageHeading } = core;

  function BriefReview({ creation, channels, modelReady, runAction, onOpenSession, onNavigate }: any) {
    const brief = creation.brief;
    const [title, setTitle] = useState(brief?.title ?? '');
    const [content, setContent] = useState(brief?.content ?? '');
    const [executing, setExecuting] = useState(false);

    useEffect(() => {
      setTitle(brief?.title ?? '');
      setContent(brief?.content ?? '');
      setExecuting(false);
    }, [creation.id, brief?.submittedAt]);

    const canConfirm = Boolean(title.trim() && content.trim() && modelReady && !executing);

    async function confirm() {
      if (!canConfirm) return;
      setExecuting(true);
      const response = await runAction('creation.execute', { creationId: creation.id, title, content });
      const sessionId = response?.result?.sessionId;
      if (typeof sessionId === 'string') {
        await onOpenSession(sessionId);
      }
      setExecuting(false);
    }

    return (
      <section className="cs-briefReview" id="cs-brief-review" aria-label="待确认任务书">
        <div className="cs-briefTop">
          <div className="cs-briefIntro">
            <div className="cs-eyebrow">待确认 · 任务书</div>
            <h2 className="cs-briefTitle">先确认这次要做什么</h2>
            <p className="cs-briefSub">这是任务书会话的产出。你可以直接修改；确认后才会启动执行会话，并带上 Bot 设定、stable Skill 与渠道上下文。</p>
          </div>
          <div className="cs-briefWho">
            <RoleAvatar role={{ name: creation.roleName }} />
            <div>
              <div className="cs-briefRoleName">{creation.roleName}</div>
              <div className="cs-briefChannels">
                {creation.channelIds.map((id: string, index: number) => {
                  const channel = channels.find((item: ChannelPack) => item.id === id);
                  return channel
                    ? <ChannelChip key={id} channel={channel} small />
                    : <span className="cs-chip cs-chip--sm" key={id}>{creation.channelNames[index] ?? '渠道'}</span>;
                })}
              </div>
            </div>
          </div>
        </div>

        {!modelReady ? (
          <div className="cs-inlineNotice cs-inlineNotice--warn" role="status">
            <Icon name="alert" size={15} />
            <span>还没有选择 DSH 文本模型，确认任务书前需要先选择。</span>
            <button type="button" className="cs-btn cs-btn--sm" onClick={() => onNavigate?.('capabilities')}>去选择模型</button>
          </div>
        ) : null}

        <label className="cs-field">
          <span className="cs-fieldLabel">任务标题</span>
          <input
            className="cs-input cs-briefTitleInput"
            value={title}
            onChange={(event: any) => setTitle(event.target.value)}
            aria-label="任务书标题"
            maxLength={120}
            placeholder="这次创作要解决的核心问题"
          />
        </label>

        <label className="cs-field">
          <span className="cs-fieldLabel">任务书</span>
          <textarea
            className="cs-textarea cs-briefEditor"
            value={content}
            onChange={(event: any) => setContent(event.target.value)}
            aria-label="任务书正文"
            placeholder="任务书正文"
          />
        </label>

        <details className="cs-briefIdea">
          <summary>查看我最初的想法与背景</summary>
          <p>{creation.idea}</p>
        </details>

        <div className="cs-briefFoot">
          <div className="cs-briefHint">
            {title.trim() && content.trim()
              ? '确认后启动执行会话；之后的创作、自审与定稿确认都在该会话里完成。'
              : '标题和任务书正文不能为空。'}
          </div>
          <div className="cs-briefActions">
            <button
              type="button"
              className="cs-btn"
              onClick={() => { void onOpenSession(creation.briefSessionId); }}
              disabled={executing}
            >
              <Icon name="flow" size={14} /> 继续和 Agent 修改
            </button>
            <button
              type="button"
              className="cs-btn cs-btn--primary"
              onClick={() => { void confirm(); }}
              disabled={!canConfirm}
            >
              {executing ? <span className="cs-spinner" style={{ width: 14, height: 14 }} /> : <Icon name="play" size={14} />}
              {executing ? '正在启动执行会话…' : '确认并开始创作'}
            </button>
          </div>
        </div>
      </section>
    );
  }

  function CreatePage({ snapshot, runAction, onOpenSession, onNavigate }: any) {
    const roles = snapshot.roles as RoleProfile[];
    const channels = snapshot.channels as ChannelPack[];
    const creations = snapshot.creations as CreationRecord[];
    const modelReady = Boolean(snapshot.settings?.textModel);
    const [roleId, setRoleId] = useState(roles[0]?.id ?? '');
    const [channelIds, setChannelIds] = useState([] as string[]);
    const [idea, setIdea] = useState('');
    const [working, setWorking] = useState(false);
    const [selectedBriefId, setSelectedBriefId] = useState(null as string | null);
    const role = roles.find(item => item.id === roleId) ?? roles[0] ?? null;
    const selectedChannelIds = channelIds.filter(id => channels.some(channel => channel.id === id));
    const pending = creations.filter(item => Boolean(item.brief) && !item.executionSessionId);
    const selectedPending = pending.find(item => item.id === selectedBriefId) ?? pending[0] ?? null;
    const waiting = creations.find(item => !item.brief && !item.executionSessionId) ?? null;
    const canStart = Boolean(role && idea.trim() && selectedChannelIds.length && modelReady && !working);

    function toggleChannel(id: string) {
      setChannelIds(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
    }

    async function start(event?: any) {
      event?.preventDefault?.();
      if (!canStart || !role) return;
      setWorking(true);
      const response = await runAction('creation.start', {
        idea: idea.trim(),
        roleId: role.id,
        channelIds: selectedChannelIds,
      });
      setWorking(false);
      const sessionId = response?.result?.sessionId;
      if (typeof sessionId === 'string') {
        setIdea('');
        await onOpenSession(sessionId);
      }
    }

    function reviewBrief(id: string) {
      setSelectedBriefId(id);
      if (typeof document !== 'undefined') {
        const element = document.getElementById('cs-brief-review');
        if (element && typeof (element as any).scrollIntoView === 'function') {
          (element as any).scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    }

    const roleSkills = role
      ? role.skillIds.map((id: string) => snapshot.skills.find((skill: any) => skill.id === id)).filter(Boolean)
      : [];

    return (
      <div className="cs-page">
        <PageHeading
          eyebrow="会话式创作"
          title="创作"
          subtitle="写下你的想法、背景、诉求和方向，选一个 Bot 来协作。它会先产出任务书，等你确认或修改后，再启动真正的创作会话。"
        />

        {pending.length ? (
          <div className="cs-briefArea">
            {pending.length > 1 ? (
              <div className="cs-briefTabs" role="group" aria-label="待确认任务书列表">
                {pending.map(item => (
                  <button
                    type="button"
                    key={item.id}
                    className={`cs-briefTab${selectedPending?.id === item.id ? ' cs-briefTab--active' : ''}`}
                    aria-pressed={selectedPending?.id === item.id}
                    onClick={() => setSelectedBriefId(item.id)}
                  >
                    {excerpt(item.brief?.title ?? '', 26)}
                  </button>
                ))}
              </div>
            ) : null}
            {selectedPending ? (
              <BriefReview
                key={selectedPending.id}
                creation={selectedPending}
                channels={channels}
                modelReady={modelReady}
                runAction={runAction}
                onOpenSession={onOpenSession}
                onNavigate={onNavigate}
              />
            ) : null}
          </div>
        ) : null}

        {waiting ? (
          <div className="cs-waitingStrip" role="status">
            <span className="cs-waitingIcon"><Icon name="flow" size={16} /></span>
            <div className="cs-waitingText">
              <div className="cs-waitingTitle">任务书正在由「{waiting.roleName}」生成</div>
              <div className="cs-waitingSub">{excerpt(waiting.idea, 72)}</div>
            </div>
            <button type="button" className="cs-btn cs-btn--sm" onClick={() => { void onOpenSession(waiting.briefSessionId); }}>
              打开任务书会话
            </button>
          </div>
        ) : null}

        <form className="cs-composer" onSubmit={start}>
          <label className="cs-srOnly" htmlFor="cs-creation-idea">创作想法、背景、诉求与方向</label>
          <textarea
            id="cs-creation-idea"
            className="cs-composerInput"
            value={idea}
            onChange={(event: any) => setIdea(event.target.value)}
            onKeyDown={(event: any) => {
              if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                void start();
              }
            }}
            placeholder={'写下你的想法，并补充背景、诉求和方向…\n\n比如：我想写一篇关于……，面向……，核心想表达……，希望……，不要……。'}
            aria-label="创作想法"
            maxLength={8000}
            rows={6}
          />
          <div className="cs-composerBar">
            <div className="cs-composerControls">
              <label className="cs-composerField">
                <span className="cs-composerLabel"><Icon name="role" size={14} /> Bot</span>
                <select
                  className="cs-composerSelect"
                  aria-label="选择 Bot"
                  value={role?.id ?? ''}
                  onChange={(event: any) => setRoleId(event.target.value)}
                  disabled={!roles.length}
                >
                  {roles.length ? roles.map(item => <option key={item.id} value={item.id}>{item.name}</option>) : <option value="">还没有 Bot</option>}
                </select>
              </label>
              <div className="cs-composerField">
                <span className="cs-composerLabel"><Icon name="file" size={14} /> 渠道</span>
                <div className="cs-channelPicker" role="group" aria-label="选择交付渠道">
                  {channels.map(channel => {
                    const active = selectedChannelIds.includes(channel.id);
                    return (
                      <button
                        type="button"
                        key={channel.id}
                        className={`cs-channelPick${active ? ' cs-channelPick--active' : ''}`}
                        style={{ '--cs-tone': channel.color } as any}
                        aria-pressed={active}
                        onClick={() => toggleChannel(channel.id)}
                      >
                        <span className="cs-channelDot" /> {channel.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <button type="submit" className="cs-btn cs-btn--primary cs-composerSend" disabled={!canStart}>
              {working ? <span className="cs-spinner" style={{ width: 14, height: 14 }} /> : <Icon name="play" size={15} />}
              <span>{working ? '正在启动…' : '生成任务书'}</span>
              {!working ? <Icon name="arrowRight" size={15} /> : null}
            </button>
          </div>
        </form>

        {role ? (
          <div className="cs-roleHint">
            <RoleAvatar role={role} />
            <div className="cs-roleHintMain">
              <div className="cs-roleHintName">{role.name}</div>
              <div className="cs-roleHintDesc">{role.description || role.instructions.split('\n')[0]}</div>
            </div>
            <div className="cs-roleHintSkills" aria-label="绑定 Skill">
              {roleSkills.slice(0, 4).map((skill: any) => (
                <span className="cs-chip cs-chip--sm" key={skill.id}>
                  <span className="cs-chipIcon" style={{ background: skill.color }} /> {skill.name}
                </span>
              ))}
              {roleSkills.length > 4 ? <span className="cs-chip cs-chip--sm">+{roleSkills.length - 4}</span> : null}
              {!roleSkills.length ? <span className="cs-chip cs-chip--sm">未绑定 Skill</span> : null}
            </div>
          </div>
        ) : null}

        {!modelReady ? (
          <div className="cs-inlineNotice cs-inlineNotice--warn" role="status">
            <Icon name="alert" size={15} />
            <span>还没有选择 DSH 文本模型。任务书会话和执行会话都需要它。</span>
            <button type="button" className="cs-btn cs-btn--sm" onClick={() => onNavigate?.('capabilities')}>去选择模型</button>
          </div>
        ) : null}

        <div className="cs-composerNote">
          <span><strong>先出任务书</strong>：Agent 会基于你的输入整理结构、角度、渠道交付与核查清单。</span>
          <span><strong>确认后再执行</strong>：你可以直接改任务书，确认后才会启动执行会话。</span>
        </div>

        <section className="cs-recent" aria-label="最近会话">
          <div className="cs-sectionHead">
            <h2 className="cs-sectionTitle">最近会话</h2>
            <span className="cs-sectionMeta">{creations.length} 项</span>
          </div>
          {creations.length ? (
            <div className="cs-sessionList">
              {creations.map(creation => {
                const stage = stageOf(creation);
                return (
                  <article className="cs-sessionRow" key={creation.id}>
                    <RoleAvatar role={{ name: creation.roleName }} />
                    <div className="cs-sessionMain">
                      <div className="cs-sessionTitleRow">
                        <span className="cs-sessionTitle">{creation.brief?.title || excerpt(creation.idea, 30)}</span>
                        <Badge tone={stage.tone}>{stage.label}</Badge>
                      </div>
                      <div className="cs-sessionMeta">
                        <span>{creation.roleName}</span>
                        <span>{creation.channelNames.join(' · ')}</span>
                        <span>{relativeTime(creation.createdAt)}</span>
                      </div>
                    </div>
                    <div className="cs-sessionActions">
                      {creation.brief && !creation.executionSessionId ? (
                        <button type="button" className="cs-btn cs-btn--sm" onClick={() => reviewBrief(creation.id)}>审阅任务书</button>
                      ) : null}
                      {creation.executionSessionId ? (
                        <button type="button" className="cs-btn cs-btn--sm cs-btn--primary" onClick={() => { void onOpenSession(creation.executionSessionId!); }}>
                          打开执行会话
                        </button>
                      ) : creation.brief ? (
                        <button type="button" className="cs-btn cs-btn--sm" onClick={() => { void onOpenSession(creation.briefSessionId); }}>
                          任务书会话
                        </button>
                      ) : (
                        <button type="button" className="cs-btn cs-btn--sm" onClick={() => { void onOpenSession(creation.briefSessionId); }}>
                          打开任务书会话
                        </button>
                      )}
                      {creation.executionSessionId ? (
                        <button type="button" className="cs-btn cs-btn--sm" onClick={() => { void onOpenSession(creation.briefSessionId); }}>
                          任务书会话
                        </button>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="cs-empty cs-empty--inline">
              <span className="cs-emptyIcon"><Icon name="flow" size={22} /></span>
              <div className="cs-emptyTitle">还没有创作会话</div>
              <div className="cs-emptyText">在上面写下想法并生成任务书；会话会出现在这里，方便你回来继续。</div>
            </div>
          )}
        </section>
      </div>
    );
  }

  return { CreatePage, BriefReview };
}
