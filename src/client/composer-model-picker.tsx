import type { Conversation, RoleProfile, RuntimeInfo, TextModelSelection } from '../shared/types';

/**
 * The per-conversation model control inside the composer, modelled after DSH's
 * own composer picker: a quiet trigger showing the effective route, a root menu
 * for model / reasoning, and drill-down panes for the catalog's provider /
 * model / effort choices. Choices are saved before the first message.
 */
export function createConversationModelPicker(React: any, core: any) {
  const { useState, useEffect, useRef, useId } = React;
  const { Icon, Button, Spinner } = core;

  function effectiveModel(conversation: Conversation, role: RoleProfile): TextModelSelection | null {
    const override = conversation.modelOverride;
    if (!override) return role.model;
    return override.mode === 'default' ? null : override.model;
  }

  function modelLabel(selection: TextModelSelection | null): string {
    if (!selection) return '跟随 DSH 默认模型';
    const base = selection.label || selection.model;
    const effort = selection.reasoningLabel || selection.reasoningEffort || '';
    return effort ? `${base} · ${effort}` : base;
  }

  return function ConversationModelPicker({ conversation, role, runAction, busy = false }: any) {
    const [open, setOpen] = useState(false);
    const [pane, setPane] = useState('root' as 'root' | 'model' | 'effort');
    const [catalog, setCatalog] = useState(null as any);
    const [loading, setLoading] = useState(false);
    const [reload, setReload] = useState(0);
    const [saving, setSaving] = useState(false);
    const rootRef = useRef(null);
    const triggerRef = useRef(null);
    const menuId = useId();
    const current = effectiveModel(conversation, role);
    const botDefault = role.model;
    const hasOverride = Boolean(conversation.modelOverride);
    const groups: any[] = Array.isArray(catalog?.providers) ? catalog.providers : [];
    const activeGroup = current ? groups.find((group: any) => group?.id === current.provider) : undefined;
    const activeModels = !current ? [] : (activeGroup?.models?.length
      ? activeGroup.models
      : [{ id: current.model, name: current.label || current.model }]);
    const activeModel = current ? activeModels.find((item: any) => item?.id === current.model) : undefined;
    const efforts: any[] = Array.isArray(activeModel?.reasoning?.efforts) ? activeModel.reasoning.efforts : [];
    const baseLabel = current ? (current.label || current.model) : '跟随 DSH 默认模型';
    const effortLabel = current ? (current.reasoningLabel || current.reasoningEffort || '') : '';
    const displayLabel = effortLabel ? `${baseLabel} · ${effortLabel}` : baseLabel;
    const locked = Boolean(busy) || saving || Boolean(conversation.sessionId);
    const modelGroups: any[] = groups
      .filter((group: any) => group?.id)
      .map((group: any) => ({
        id: group.id,
        name: group.name ?? group.id,
        models: (Array.isArray(group.models) && group.models.length
          ? group.models
          : (current && current.provider === group.id ? [{ id: current.model, name: current.label || current.model }] : []))
          .filter((item: any) => item?.id),
      }))
      .filter((group: any) => group.models.length > 0);
    const currentInCatalog = Boolean(current && modelGroups.some((group: any) =>
      group.id === current.provider && group.models.some((item: any) => item.id === current.model)));
    if (current && !currentInCatalog) {
      modelGroups.push({
        id: current.provider,
        name: '当前配置',
        models: [{ id: current.model, name: current.label || current.model }],
      });
    }
    const hasCatalogModels = groups.some((group: any) => Array.isArray(group?.models) && group.models.length > 0);

    useEffect(() => {
      if (!open) return;
      let alive = true;
      setLoading(true);
      (async () => {
        let next: any;
        try {
          const response = await runAction('model.catalog');
          const raw = response?.result;
          next = raw && typeof raw.available === 'boolean' && Array.isArray(raw.providers)
            ? raw
            : { available: false, providers: [], default: null, failures: [] };
        } catch {
          next = { available: false, providers: [], default: null, failures: [] };
        }
        if (!alive) return;
        setCatalog(next);
        setLoading(false);
      })();
      return () => { alive = false; };
    }, [open, reload]);

    useEffect(() => {
      if (!open) return;
      function handleOutside(event: any) {
        if (rootRef.current && !rootRef.current.contains(event.target)) {
          setOpen(false);
          setPane('root');
        }
      }
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('touchstart', handleOutside);
      return () => {
        document.removeEventListener('mousedown', handleOutside);
        document.removeEventListener('touchstart', handleOutside);
      };
    }, [open]);

    function closeMenu(returnFocus = false) {
      setOpen(false);
      setPane('root');
      if (returnFocus) (triggerRef.current as any).focus();
    }

    async function saveModel(model: TextModelSelection | null | undefined) {
      if (saving) return;
      setSaving(true);
      try {
        const payload: Record<string, unknown> = { conversationId: conversation.id };
        if (model !== undefined) payload.model = model;
        const response = await runAction('conversation.model.set', payload, '本次会话模型已更新。');
        if (response) closeMenu();
      } finally {
        setSaving(false);
      }
    }

    function chooseModel(group: any, item: any) {
      if (current?.provider === group.id && current?.model === item.id) {
        closeMenu();
        return;
      }
      void saveModel({ provider: group.id, model: item.id, label: item.name || item.id });
    }

    function chooseDefault() {
      if (!current) closeMenu();
      else void saveModel(null);
    }

    function chooseEffort(effort: string) {
      const active = current!;
      if ((active.reasoningEffort ?? '') === effort) {
        closeMenu();
        return;
      }
      const level = efforts.find((item: any) => item.id === effort);
      void saveModel({
        provider: active.provider,
        model: active.model,
        label: active.label || active.model,
        ...(effort ? { reasoningEffort: effort, reasoningLabel: level?.name || effort } : {}),
      });
    }

    function onKeyDown(event: any) {
      if (!open) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (pane === 'root') closeMenu(true);
        else {
          setPane('root');
          (triggerRef.current as any).focus();
        }
        return;
      }
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      const items = (Array.from((rootRef.current as any).querySelectorAll('[role="menuitem"], [role="menuitemradio"]')) as HTMLElement[])
        .filter(item => !(item as HTMLButtonElement).disabled);
      if (!items.length) return;
      event.preventDefault();
      const at = items.indexOf(document.activeElement as HTMLElement);
      const next = at < 0
        ? (event.key === 'ArrowDown' ? 0 : items.length - 1)
        : (at + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items[next]?.focus();
    }

    const groupList = modelGroups.map((group: any, groupIndex: number) => (
      <div key={`${group.id}:${groupIndex}`} className="cs-composerModelGroup" role="group" aria-label={group.name}>
        <div className="cs-composerModelGroupLabel">{group.name}</div>
        {group.models.map((item: any) => {
          const selected = current?.provider === group.id && current?.model === item.id;
          return (
            <button
              type="button"
              key={item.id}
              className={`cs-composerModelOption${selected ? ' cs-composerModelOption--active' : ''}`}
              role="menuitemradio"
              aria-checked={selected}
              onClick={() => chooseModel(group, item)}
              disabled={locked}
            >
              <span className="cs-composerModelOptionCheck" aria-hidden="true">{selected ? <Icon name="check" size={13} /> : null}</span>
              <span className="cs-composerModelOptionName">{item.name ?? item.id}</span>
            </button>
          );
        })}
      </div>
    ));

    const lockedHint = conversation?.sessionId
      ? '对话已开始，模型已锁定；如需更换模型，请新建对话。'
      : displayLabel;

    return (
      <div ref={rootRef} className="cs-composerModelPicker" onKeyDown={onKeyDown}>
        <button
          type="button"
          ref={triggerRef}
          className="cs-composerModelTrigger"
          aria-label={`本次会话模型：${displayLabel}`}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          aria-busy={saving}
          title={`本次会话模型：${lockedHint}`}
          disabled={locked}
          onClick={() => {
            if (open) closeMenu();
            else {
              setPane('root');
              setOpen(true);
            }
          }}
        >
          <span className="cs-composerModelTriggerIcon">{saving ? <Spinner size={13} /> : <Icon name="sparkle" size={14} />}</span>
          <span className="cs-composerModelTriggerName">{baseLabel}</span>
          {effortLabel ? <span className="cs-composerModelTriggerEffort">{effortLabel}</span> : null}
          <span className={`cs-composerModelChevron${open ? ' cs-composerModelChevron--open' : ''}`}><Icon name="chevronDown" size={12} /></span>
        </button>
        {open ? (
          <div className="cs-composerModelMenu" id={menuId} role="menu" aria-label="本次会话模型设置">
            {pane === 'root' ? (
              <>
                <button type="button" role="menuitem" className="cs-composerModelMenuRow" onClick={() => setPane('model')} disabled={locked}>
                  <span className="cs-composerModelMenuLabel">模型</span>
                  <span className="cs-composerModelMenuValue">{baseLabel}</span>
                  <span className="cs-composerModelChevronRight"><Icon name="chevronRight" size={13} /></span>
                </button>
                {efforts.length ? (
                  <button type="button" role="menuitem" className="cs-composerModelMenuRow" onClick={() => setPane('effort')} disabled={locked}>
                    <span className="cs-composerModelMenuLabel">推理等级</span>
                    <span className="cs-composerModelMenuValue">{effortLabel || '模型默认'}</span>
                    <span className="cs-composerModelChevronRight"><Icon name="chevronRight" size={13} /></span>
                  </button>
                ) : null}
                <div className="cs-composerModelMenuHint cs-composerModelMenuBotDefault">
                  <span>Bot 默认：{modelLabel(botDefault)}</span>
                  {hasOverride ? (
                    <button type="button" className="cs-composerModelMenuReset" onClick={() => { void saveModel(undefined); }} disabled={locked}>
                      使用 Bot 默认
                    </button>
                  ) : null}
                </div>
              </>
            ) : (
              <>
                <div className="cs-composerModelMenuHead">
                  <button
                    type="button"
                    role="menuitem"
                    className="cs-composerModelMenuBack"
                    aria-label="返回模型设置"
                    onClick={() => setPane('root')}
                  >
                    <Icon name="arrowLeft" size={13} />
                  </button>
                  <span className="cs-composerModelMenuTitle">{pane === 'model' ? '模型' : '推理等级'}</span>
                </div>
                {pane === 'model' ? (
                  <>
                    <button
                      type="button"
                      role="menuitemradio"
                      aria-checked={!current}
                      className={`cs-composerModelOption${!current ? ' cs-composerModelOption--active' : ''}`}
                      onClick={chooseDefault}
                      disabled={locked}
                    >
                      <span className="cs-composerModelOptionCheck" aria-hidden="true">{!current ? <Icon name="check" size={13} /> : null}</span>
                      <span className="cs-composerModelOptionName">跟随 DSH 默认模型</span>
                    </button>
                    {groupList}
                    {loading ? <div className="cs-composerModelMenuHint" role="status"><Spinner size={12} /> 读取模型目录…</div> : null}
                    {!loading && catalog && !catalog.available ? (
                      <div className="cs-composerModelMenuError" role="status">
                        <span>
                          无法读取 DSH 模型目录。{catalog.failures?.[0] ? ` ${catalog.failures[0].name}：${catalog.failures[0].message}` : ''}仍可选择跟随 DSH 默认模型。
                        </span>
                        <Button size="sm" variant="quiet" onClick={() => setReload(value => value + 1)} disabled={locked}>重试</Button>
                      </div>
                    ) : null}
                    {!loading && catalog?.available && !hasCatalogModels ? (
                      <div className="cs-composerModelMenuHint" role="status">DSH 当前没有可用模型。仍可选择跟随 DSH 默认模型。</div>
                    ) : null}
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      role="menuitemradio"
                      aria-checked={!current?.reasoningEffort}
                      className={`cs-composerModelOption${!current?.reasoningEffort ? ' cs-composerModelOption--active' : ''}`}
                      onClick={() => chooseEffort('')}
                      disabled={locked}
                    >
                      <span className="cs-composerModelOptionCheck" aria-hidden="true">{!current?.reasoningEffort ? <Icon name="check" size={13} /> : null}</span>
                      <span className="cs-composerModelOptionName">模型默认推理等级</span>
                    </button>
                    {efforts.map((level: any) => {
                      const selected = current?.reasoningEffort === level.id;
                      return (
                        <button
                          type="button"
                          key={level.id}
                          className={`cs-composerModelOption${selected ? ' cs-composerModelOption--active' : ''}`}
                          role="menuitemradio"
                          aria-checked={selected}
                          onClick={() => chooseEffort(level.id)}
                          disabled={locked}
                        >
                          <span className="cs-composerModelOptionCheck" aria-hidden="true">{selected ? <Icon name="check" size={13} /> : null}</span>
                          <span className="cs-composerModelOptionName">{level.name ?? level.id}</span>
                        </button>
                      );
                    })}
                  </>
                )}
              </>
            )}
          </div>
        ) : null}
      </div>
    );
  };
}

/** Session-level ACP runtime model / reasoning picker. */
export function createRuntimeModelPicker(React: any, core: any) {
  const { useState, useEffect, useRef, useId } = React;
  const { Icon, Spinner } = core;

  return function RuntimeModelPicker({ conversation, runtimeInfo, runAction, busy = false }: any) {
    const [open, setOpen] = useState(false);
    const [pane, setPane] = useState('root' as 'root' | 'model' | 'effort');
    const [saving, setSaving] = useState(false);
    const rootRef = useRef(null);
    const triggerRef = useRef(null);
    const menuId = useId();
    const runtime = conversation?.runtime;
    const config = conversation?.runtimeConfig || {};
    const models: any[] = Array.isArray(runtimeInfo?.models) ? runtimeInfo.models : [];
    const efforts: any[] = Array.isArray(runtimeInfo?.efforts) ? runtimeInfo.efforts : [];
    const currentModel = config.model || runtimeInfo?.defaultModelId || models[0]?.id || '';
    const currentEffort = config.reasoningEffort || runtimeInfo?.defaultEffort || efforts[0]?.id || '';
    const currentMode = config.mode || runtimeInfo?.defaultMode;
    const modelLabel = models.find((item: any) => item.id === currentModel)?.name || currentModel || '运行时默认';
    const effortLabel = efforts.find((item: any) => item.id === currentEffort)?.name || currentEffort || '';
    const displayLabel = effortLabel ? `${modelLabel} · ${effortLabel}` : modelLabel;
    const locked = Boolean(busy) || saving || Boolean(conversation?.sessionId);
    const available = runtimeInfo?.available !== false;

    useEffect(() => {
      if (!open) return;
      function handleOutside(event: any) {
        if (rootRef.current && !rootRef.current.contains(event.target)) { setOpen(false); setPane('root'); }
      }
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('touchstart', handleOutside);
      return () => { document.removeEventListener('mousedown', handleOutside); document.removeEventListener('touchstart', handleOutside); };
    }, [open]);

    function closeMenu(returnFocus = false) { setOpen(false); setPane('root'); if (returnFocus) (triggerRef.current as any)?.focus?.(); }
    async function saveModel(model: string, reasoningEffort: string) {
      if (saving || locked) return;
      setSaving(true);
      try {
        const response = await runAction('conversation.runtime.set', {
          conversationId: conversation.id, runtime, model, reasoningEffort, ...(currentMode ? { mode: currentMode } : {}),
        }, '本次会话模型已更新。');
        if (response) closeMenu();
      } finally { setSaving(false); }
    }
    function chooseModel(id: string) { if (id === currentModel) { closeMenu(); return; } void saveModel(id, currentEffort); }
    function chooseEffort(id: string) { if (id === currentEffort) { closeMenu(); return; } void saveModel(currentModel, id); }

    const lockedHint = conversation?.sessionId ? '对话已开始，模型已锁定；如需更换模型，请新建对话。' : displayLabel;
    if (!available) {
      return (
        <button type="button" className="cs-composerModelTrigger" disabled title={runtimeInfo?.message || '运行时当前不可用'}>
          <span className="cs-composerModelTriggerIcon"><Icon name="sparkle" size={14} /></span>
          <span className="cs-composerModelTriggerName">运行时不可用</span>
        </button>
      );
    }
    return (
      <div ref={rootRef} className="cs-composerModelPicker">
        <button
          type="button" ref={triggerRef} className="cs-composerModelTrigger"
          aria-label={`本次会话模型：${displayLabel}`} aria-haspopup="menu" aria-expanded={open}
          aria-controls={open ? menuId : undefined} aria-busy={saving}
          title={`本次会话模型：${lockedHint}`} disabled={locked}
          onClick={() => { if (open) closeMenu(); else { setPane('root'); setOpen(true); } }}
        >
          <span className="cs-composerModelTriggerIcon">{saving ? <Spinner size={13} /> : <Icon name="sparkle" size={14} />}</span>
          <span className="cs-composerModelTriggerName">{modelLabel}</span>
          {effortLabel ? <span className="cs-composerModelTriggerEffort">{effortLabel}</span> : null}
          <span className={`cs-composerModelChevron${open ? ' cs-composerModelChevron--open' : ''}`}><Icon name="chevronDown" size={12} /></span>
        </button>
        {open ? (
          <div className="cs-composerModelMenu" id={menuId} role="menu" aria-label={`${runtimeInfo?.name || '运行时'} 会话模型设置`}>
            {pane === 'root' ? (
              <>
                <button type="button" role="menuitem" className="cs-composerModelMenuRow" onClick={() => setPane('model')} disabled={locked}>
                  <span className="cs-composerModelMenuLabel">模型</span>
                  <span className="cs-composerModelMenuValue">{modelLabel}</span>
                  <span className="cs-composerModelChevronRight"><Icon name="chevronRight" size={13} /></span>
                </button>
                {efforts.length ? (
                  <button type="button" role="menuitem" className="cs-composerModelMenuRow" onClick={() => setPane('effort')} disabled={locked}>
                    <span className="cs-composerModelMenuLabel">推理等级</span>
                    <span className="cs-composerModelMenuValue">{effortLabel || '运行时默认'}</span>
                    <span className="cs-composerModelChevronRight"><Icon name="chevronRight" size={13} /></span>
                  </button>
                ) : null}
                <div className="cs-composerModelMenuHint cs-composerModelMenuBotDefault"><span>{runtimeInfo?.name || 'ACP'} 运行时提供</span></div>
              </>
            ) : (
              <>
                <div className="cs-composerModelMenuHead">
                  <button type="button" role="menuitem" className="cs-composerModelMenuBack" aria-label="返回模型设置" onClick={() => setPane('root')}><Icon name="arrowLeft" size={13} /></button>
                  <span className="cs-composerModelMenuTitle">{pane === 'model' ? '模型' : '推理等级'}</span>
                </div>
                {pane === 'model' ? models.map((item: any) => {
                  const selected = currentModel === item.id;
                  return (
                    <button type="button" role="menuitemradio" key={item.id} aria-checked={selected} className={`cs-composerModelOption${selected ? ' cs-composerModelOption--active' : ''}`} onClick={() => chooseModel(item.id)} disabled={locked}>
                      <span className="cs-composerModelOptionCheck" aria-hidden="true">{selected ? <Icon name="check" size={13} /> : null}</span>
                      <span className="cs-composerModelOptionName">{item.name || item.id}</span>
                    </button>
                  );
                }) : efforts.map((item: any) => {
                  const selected = currentEffort === item.id;
                  return (
                    <button type="button" role="menuitemradio" key={item.id} aria-checked={selected} className={`cs-composerModelOption${selected ? ' cs-composerModelOption--active' : ''}`} onClick={() => chooseEffort(item.id)} disabled={locked}>
                      <span className="cs-composerModelOptionCheck" aria-hidden="true">{selected ? <Icon name="check" size={13} /> : null}</span>
                      <span className="cs-composerModelOptionName">{item.name || item.id}</span>
                    </button>
                  );
                })}
                {!models.length && pane === 'model' ? <div className="cs-composerModelMenuHint">运行时没有提供模型选项。</div> : null}
                {!efforts.length && pane === 'effort' ? <div className="cs-composerModelMenuHint">运行时没有提供推理等级选项。</div> : null}
              </>
            )}
          </div>
        ) : null}
      </div>
    );
  };
}