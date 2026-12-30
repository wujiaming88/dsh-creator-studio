import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const read = (file: string) => readFile(path.join(root, file), 'utf8');

const kitExports = [
  'VisibilityScope',
  'Icon', 'Spinner', 'Button', 'ButtonLink', 'IconButton', 'Card', 'Badge', 'Chip',
  'RoleAvatar', 'Switch', 'PageHeading', 'Field', 'FieldGroup', 'FormGrid', 'TextInput',
  'TextArea', 'Select', 'MultiSelect', 'FileInput', 'SegmentedControl', 'Tooltip', 'InfoTip', 'Stat', 'Tabs', 'TabPanel', 'Notice', 'Toast', 'InlineError',
  'InlineLoading', 'EmptyState', 'SectionHeader', 'Modal', 'ConfirmDialog', 'Drawer', 'Markdown',
];

describe('UI kit contracts · v0.13.2', () => {
  it('keeps one UI kit source and exposes it through createCore', async () => {
    const [kit, core] = await Promise.all([read('src/client/ui-kit.tsx'), read('src/client/core.tsx')]);
    expect(kit).toContain('export function createUiKit(React: any)');
    for (const name of kitExports) expect(kit).toContain(`function ${name}(`);
    expect(core).toContain("from './ui-kit'");
    expect(core).toContain('createUiKit(React)');
    expect(core).toContain('...ui');
    // Data helpers stay in core; the visual kit must not import data / host modules.
    expect(kit).not.toContain("from '../host");
    expect(kit).not.toContain("from '../shared");
  });

  it('keeps generic atomic controls out of pages; only field-specific compositions stay there', async () => {
    const pages = ['src/client/pages-create.tsx', 'src/client/pages-studio.tsx'];
    const forbiddenTokens = [
      'cs-btn', 'cs-iconBtn', 'cs-iconButton', 'cs-input', 'cs-textarea', 'cs-select', 'cs-fileInput',
      'cs-createModes', 'cs-createMode', 'cs-recordFilters', 'cs-recordFilter',
      'cs-briefTabs', 'cs-briefTab', 'cs-inlineNotice', 'cs-empty', 'cs-formGrid', 'cs-field"',
    ];
    for (const file of pages) {
      const source = await read(file);
      for (const token of forbiddenTokens) expect(source, `${file} should not hand-assemble ${token}`).not.toContain(token);
      expect(source, `${file} must use TextArea`).not.toMatch(/<textarea\b/);
      expect(source, `${file} must use Select`).not.toMatch(/<select\b/);
      const rawInputs = source.match(/<input\b[\s\S]*?\/>/g) ?? [];
      // The Skill picker's native checkbox is intentionally a bespoke multi-select card; all other inputs go through kit.
      expect(rawInputs.every(tag => tag.includes('type="checkbox"')), `${file} has a raw non-checkbox input`).toBe(true);
      // Buttons that remain are field-specific list items / file tree / upload cards; they must not reuse generic button classes.
      expect(source).not.toMatch(/<button[^>]*className="[^"]*cs-btn/);
    }
    const factory = await read('src/client/factory.tsx');
    expect(factory).not.toContain('cs-btn');
    expect(factory).not.toContain('cs-spinner');
  });

  it('keeps the catalog, design rules and contributor guidance linked together', async () => {
    const [kit, design, agents, readme, components] = await Promise.all([
      read('src/client/ui-kit.tsx'), read('DESIGN.md'), read('AGENTS.md'), read('README.md'), read('docs/COMPONENTS.md'),
    ]);
    expect(design).toContain('docs/COMPONENTS.md');
    expect(design).toContain('src/client/ui-kit.tsx');
    expect(agents).toContain('docs/COMPONENTS.md');
    expect(agents).toContain('src/client/ui-kit.tsx');
    expect(readme).toContain('docs/COMPONENTS.md');
    expect(components).toContain('组件目录');
    expect(components).toContain('上下文修饰类');
    expect(components).toContain('扩展组件检查清单');
    for (const name of ['Button', 'ButtonLink', 'IconButton', 'Card', 'Field', 'TextInput', 'TextArea', 'Select', 'MultiSelect', 'FileInput', 'SegmentedControl', 'Tooltip', 'InfoTip', 'Stat', 'Tabs', 'TabPanel', 'Notice', 'Toast', 'EmptyState', 'ConfirmDialog', 'Modal', 'Drawer', 'Markdown']) {
      expect(components).toContain(name);
      expect(kit).toContain(`function ${name}(`);
    }
    expect(components).not.toContain('lable 必须可见');
    expect(components).toContain('aria-label');
    expect(components).toContain('loadingLabel');
  });

  it('keeps one local Lucide icon registry and never hand-draws page SVG icons', async () => {
    const [icons, kit] = await Promise.all([read('src/client/icons.ts'), read('src/client/ui-kit.tsx')]);
    expect(icons).toContain("from 'lucide-react'");
    expect(icons).toContain('export const ICONS');
    expect(icons).toContain('export const ICON_NAMES');
    expect(kit).toContain("from './icons'");
    expect(kit).not.toContain('ICON_PATHS');
    expect(kit).not.toMatch(/<svg[\s>]/);
  });

  it('bases dialogs, confirmations and switches on Radix while keeping Select native for option children', async () => {
    const kit = await read('src/client/ui-kit.tsx');
    expect(kit).toContain("import * as RadixDialog from 'radix-ui/dialog'");
    expect(kit).toContain("import * as RadixAlertDialog from 'radix-ui/alert-dialog'");
    expect(kit).toContain("import * as RadixSwitch from 'radix-ui/switch'");
    expect(kit).toContain("import * as RadixTabs from 'radix-ui/tabs'");
    expect(kit).toContain("import * as RadixTooltip from 'radix-ui/tooltip'");
    expect(kit).toContain('<RadixTabs.Root');
    expect(kit).toContain('<RadixTooltip.Root');
    expect(kit).toContain('<RadixSwitch.Root');
    expect(kit).toContain('<Part.Root open');
    expect(kit).toContain('<Part.Portal container={container}>');
    expect(kit).toContain('<ModalFrame kind="dialog" {...props} />');
    expect(kit).toContain('function Drawer');
    expect(kit).toContain('<RadixDialog.Overlay');
    expect(kit).toContain('cs-drawerBackdrop');
    expect(kit).toContain('function Markdown');
    expect(kit).toContain("from './markdown'");
    expect(kit).toContain('function MultiSelect');
    expect(kit).toContain('role="listbox"');
    expect(kit).toContain('aria-multiselectable="true"');
    const markdown = await read('src/client/markdown.ts');
    expect(markdown).not.toContain('dangerouslySetInnerHTML');
    expect(kit).not.toContain('dangerouslySetInnerHTML');
    expect(kit).toContain('kind="alert"');
    // Select stays a native <select>: pages pass <option> children and rely on
    // the native change event / always-present option semantics.
    const selectSource = kit.slice(kit.indexOf('function Select('), kit.indexOf('function FileInput('));
    expect(selectSource).toContain('<select');
    expect(selectSource).toContain('{children}</select>');
    expect(selectSource).not.toContain('Radix');
    expect(kit).not.toContain('aria-checked={checked}');
  });
});
