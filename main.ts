import { Notice, Plugin, PluginSettingTab, Setting, SuggestModal, TFile, moment, normalizePath, requestUrl } from 'obsidian';
import type { App, SettingDefinitionItem } from 'obsidian';

import type { Book } from './src/book.ts';
import { joinPath, makeFileName } from './src/filename.ts';
import { bookProperties, defaultNote, planMerge } from './src/frontmatter.ts';
import { BOOK_SEARCH_DATA, parseBookSearchData } from './src/import.ts';
import { parseIsbn } from './src/isbn.ts';
import { addDetails, searchBooks, SearchError } from './src/search.ts';
import type { HttpGet, Provider, SearchOptions } from './src/search.ts';
import { renderTemplate } from './src/template.ts';
import type { DateFormatter } from './src/template.ts';
import { t } from './src/i18n.ts';
import { moreDefinitions, renderMore } from './src/more-link.ts';

/** The part of moment this plugin uses, typed here: the directory's review has no types for `moment`. */
interface Moment {
  add(amount: number, unit: string): Moment;
  format(format: string): string;
}
const now = moment as unknown as () => Moment;

interface BookNotesSettings {
  provider: Provider;
  googleApiKey: string;
  googleLanguage: string;
  folder: string;
  fileNameFormat: string;
  templateFile: string;
  openAfterCreate: boolean;
  saveCover: boolean;
  coverFolder: string;
  overwriteExisting: boolean;
}

const DEFAULT_SETTINGS: BookNotesSettings = {
  provider: 'openlibrary',
  googleApiKey: '',
  googleLanguage: '',
  folder: '',
  fileNameFormat: '{{title}} - {{author}}',
  templateFile: '',
  openAfterCreate: true,
  saveCover: false,
  coverFolder: 'Covers',
  overwriteExisting: false,
};

const PROVIDERS: Record<Provider, string> = {
  openlibrary: t('provider.openlibrary'),
  google: 'Google Books',
};

const IMAGE_TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };

/** Names and descriptions shared by the declarative settings tab and the older `display()`. */
const TEXT = {
  provider: { name: t('setting.provider.name'), desc: t('setting.provider.desc') },
  googleApiKey: { name: t('setting.googleApiKey.name'), desc: t('setting.googleApiKey.desc') },
  googleLanguage: { name: t('setting.googleLanguage.name'), desc: t('setting.googleLanguage.desc') },
  folder: { name: t('setting.folder.name'), desc: t('setting.folder.desc') },
  fileNameFormat: {
    name: t('setting.fileNameFormat.name'),
    desc: t('setting.fileNameFormat.desc', { title: '{{title}}', author: '{{author}}', publishDate: '{{publishDate}}', year: '{{DATE:YYYY}}' }),
  },
  templateFile: { name: t('setting.templateFile.name'), desc: t('setting.templateFile.desc', { variables: '{{variables}}' }) },
  openAfterCreate: { name: t('setting.openAfterCreate.name'), desc: t('setting.openAfterCreate.desc') },
  saveCover: { name: t('setting.saveCover.name'), desc: t('setting.saveCover.desc', { localCoverImage: '{{localCoverImage}}' }) },
  coverFolder: { name: t('setting.coverFolder.name'), desc: t('setting.coverFolder.desc') },
  overwriteExisting: { name: t('setting.overwriteExisting.name'), desc: t('setting.overwriteExisting.desc', { command: t('command.insertMetadata') }) },
  importSettings: { name: t('setting.importSettings.name'), desc: t('setting.importSettings.desc') },
} as const;

export default class BookNotesPlugin extends Plugin {
  settings: BookNotesSettings = { ...DEFAULT_SETTINGS };

  /**
   * Every request to Open Library and Google Books goes through here. A property, so the end-to-end tests
   * can replace it and run without a network.
   */
  http: HttpGet = async (url) => {
    const res = await requestUrl({ url, throw: false });
    let json: unknown = null;
    try {
      json = res.json;
    } catch {
      // Not JSON (an HTML error page): the status says enough.
    }
    return { status: res.status, json };
  };

  /** Image downloads, a property for the same reason as `http`. */
  fetchImage = async (url: string): Promise<{ status: number; contentType: string; data: ArrayBuffer }> => {
    const res = await requestUrl({ url, throw: false });
    const type = res.headers['content-type'] ?? res.headers['Content-Type'] ?? '';
    return { status: res.status, contentType: type.split(';')[0].trim().toLowerCase(), data: res.arrayBuffer };
  };

  async onload() {
    await this.loadSettings();
    this.addSettingTab(new BookNotesSettingTab(this.app, this));

    this.addCommand({
      id: 'create-book-note',
      name: t('command.create'),
      icon: 'book-plus',
      callback: () => this.pickBook('', (book) => this.createNote(book)),
    });
    this.addCommand({
      id: 'insert-book-metadata',
      name: t('command.insertMetadata'),
      icon: 'book-down',
      checkCallback: (checking) => {
        const file = this.app.workspace.getActiveFile();
        if (!(file instanceof TFile) || file.extension !== 'md') return false;
        if (!checking) this.pickBook(file.basename, (book) => this.fillNote(file, book));
        return true;
      },
    });
  }

  async loadSettings() {
    const data = (await this.loadData()) as Partial<BookNotesSettings> | null;
    this.settings = { ...DEFAULT_SETTINGS, ...(data ?? {}) };
    if (!(this.settings.provider in PROVIDERS)) this.settings.provider = DEFAULT_SETTINGS.provider;
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  searchOptions(): SearchOptions {
    const s = this.settings;
    return { provider: s.provider, googleApiKey: s.googleApiKey, googleLanguage: s.googleLanguage };
  }

  private pickBook(initialQuery: string, onPick: (book: Book) => Promise<unknown>) {
    new BookSearchModal(this, initialQuery, (book) => {
      onPick(book).catch((error: unknown) => {
        console.error('Book Lookup:', error);
        new Notice(`Book Lookup: ${error instanceof Error ? error.message : String(error)}`);
      });
    }).open();
  }

  private formatDate: DateFormatter = (format, offset, unit) =>
    now().add(offset, unit === 'q' ? 'Q' : unit).format(format);

  /** Creates the note for a book, or opens it when one with that name exists. */
  async createNote(picked: Book): Promise<TFile> {
    const s = this.settings;
    const book = await addDetails(picked, this.searchOptions(), this.http);
    const name = makeFileName(book, s.fileNameFormat, this.formatDate);
    const path = normalizePath(joinPath(s.folder, name));

    const existing = this.app.vault.getAbstractFileByPath(path);
    if (existing instanceof TFile) {
      new Notice(t('notice.exists', { name: existing.basename }));
      await this.app.workspace.getLeaf(false).openFile(existing);
      return existing;
    }

    if (s.saveCover) book.localCoverImage = await this.saveCoverImage(book, name);
    const content = await this.render(book);
    await this.ensureFolder(path.split('/').slice(0, -1).join('/'));
    const file = await this.app.vault.create(path, content);
    if (s.openAfterCreate) await this.app.workspace.getLeaf(false).openFile(file);
    return file;
  }

  /** Fills the missing properties of a note from a book. */
  async fillNote(file: TFile, picked: Book): Promise<{ added: string[]; skipped: string[] }> {
    const s = this.settings;
    const book = await addDetails(picked, this.searchOptions(), this.http);
    if (s.saveCover) {
      book.localCoverImage = await this.saveCoverImage(book, makeFileName(book, s.fileNameFormat, this.formatDate));
    }
    const incoming = bookProperties(book);
    let added: string[] = [];
    let skipped: string[] = [];
    await this.app.fileManager.processFrontMatter(file, (fm: Record<string, unknown>) => {
      const plan = planMerge(fm, incoming, s.overwriteExisting);
      Object.assign(fm, plan.set);
      added = Object.keys(plan.set);
      skipped = plan.skipped;
    });
    const text = added.length === 0 ? t('notice.nothingToAdd') : t(added.length === 1 ? 'notice.added.one' : 'notice.added.other', { count: added.length, name: file.basename });
    new Notice(skipped.length && added.length ? t('notice.kept', { text, count: skipped.length }) : text);
    return { added, skipped };
  }

  private async render(book: Book): Promise<string> {
    const path = this.settings.templateFile.trim();
    if (path) {
      const template = this.app.metadataCache.getFirstLinkpathDest(normalizePath(path), '');
      if (template) return renderTemplate(await this.app.vault.cachedRead(template), book, this.formatDate);
      new Notice(t('notice.templateMissing', { path }));
    }
    return defaultNote(book);
  }

  private async ensureFolder(folder: string) {
    if (!folder || this.app.vault.getAbstractFileByPath(folder)) return;
    await this.app.vault.createFolder(folder);
  }

  /** Downloads the cover into the vault; returns its path, or '' when there is none or it failed. */
  private async saveCoverImage(book: Book, name: string): Promise<string> {
    const url = book.coverLargeUrl || book.coverUrl || book.coverSmallUrl;
    if (!url) return '';
    try {
      const res = await this.fetchImage(url);
      if (res.status !== 200 || res.data.byteLength === 0) throw new Error(`status ${res.status}`);
      const path = normalizePath(joinPath(this.settings.coverFolder, name, IMAGE_TYPES[res.contentType] ?? 'jpg'));
      if (this.app.vault.getAbstractFileByPath(path)) return path;
      await this.ensureFolder(path.split('/').slice(0, -1).join('/'));
      await this.app.vault.createBinary(path, res.data);
      return path;
    } catch (error) {
      console.warn('Book Lookup: could not save the cover', error);
      new Notice(t('notice.coverFailed'));
      return '';
    }
  }

  /** Copies the shared settings of Book Search. Returns the names of what changed, or null if it is not there. */
  async importBookSearch(): Promise<string[] | null> {
    const path = normalizePath(`${this.app.vault.configDir}/${BOOK_SEARCH_DATA}`);
    if (!(await this.app.vault.adapter.exists(path))) return null;
    const imported = parseBookSearchData(await this.app.vault.adapter.read(path));
    if (!imported) return null;
    Object.assign(this.settings, imported);
    await this.saveSettings();
    return Object.keys(imported);
  }
}

/** Type to search; Enter picks. Waits for a pause in typing before asking the provider. */
class BookSearchModal extends SuggestModal<Book> {
  private latest = 0;
  private shown: Book[] = [];

  constructor(
    private plugin: BookNotesPlugin,
    initialQuery: string,
    private onPick: (book: Book) => void,
  ) {
    super(plugin.app);
    this.setPlaceholder(t('picker.placeholder'));
    this.emptyStateText = t('picker.short');
    this.limit = 20;
    this.initialQuery = initialQuery;
  }

  private initialQuery: string;

  /** The note's name as the first search, selected so typing replaces it. */
  async onOpen() {
    await super.onOpen();
    if (!this.initialQuery) return;
    this.inputEl.value = this.initialQuery;
    this.inputEl.select();
    this.inputEl.dispatchEvent(new Event('input'));
  }

  async getSuggestions(query: string): Promise<Book[]> {
    const ticket = ++this.latest;
    const text = query.trim();
    if (text.length < 3 && !parseIsbn(text)) {
      this.emptyStateText = t('picker.short');
      return (this.shown = []);
    }
    await new Promise((resolve) => window.setTimeout(resolve, 350));
    if (ticket !== this.latest) return this.shown;
    try {
      this.emptyStateText = t('picker.noBooks');
      this.shown = await searchBooks(text, this.plugin.searchOptions(), this.plugin.http);
    } catch (error) {
      console.warn('Book Lookup: search failed', error);
      this.emptyStateText = error instanceof SearchError ? error.message : t('picker.failed');
      this.shown = [];
    }
    return this.shown;
  }

  renderSuggestion(book: Book, el: HTMLElement) {
    el.addClass('book-lookup-suggestion');
    const cover = book.coverSmallUrl || book.coverUrl;
    const img = el.createEl('img', { cls: 'book-lookup-thumb', attr: { alt: '', loading: 'lazy' } });
    if (cover) {
      img.src = cover;
      img.addEventListener('error', () => img.addClass('is-empty'));
    } else {
      img.addClass('is-empty');
    }
    const text = el.createDiv({ cls: 'book-lookup-text' });
    text.createDiv({ cls: 'book-lookup-title', text: book.title });
    const year = /\b\d{4}\b/.exec(book.publishDate)?.[0];
    const meta = [book.author, year].filter(Boolean).join(' · ');
    if (meta) text.createDiv({ cls: 'book-lookup-meta', text: meta });
  }

  onChooseSuggestion(book: Book) {
    this.onPick(book);
  }
}

type Key = keyof BookNotesSettings;

class BookNotesSettingTab extends PluginSettingTab {
  constructor(
    app: App,
    private plugin: BookNotesPlugin,
  ) {
    super(app, plugin);
  }

  /**
   * The settings of Obsidian 1.13 and later: it renders this itself and indexes it for the settings
   * search. Older versions ignore it and call `display()`.
   */
  getSettingDefinitions(): SettingDefinitionItem[] {
    const s = this.plugin.settings;
    return [
      {
        type: 'group',
        heading: t('heading.search'),
        items: [
          { ...TEXT.provider, control: { type: 'dropdown', key: 'provider', options: PROVIDERS, defaultValue: DEFAULT_SETTINGS.provider } },
          { ...TEXT.googleApiKey, visible: () => s.provider === 'google', control: { type: 'text', key: 'googleApiKey', placeholder: 'AIza...' } },
          { ...TEXT.googleLanguage, visible: () => s.provider === 'google', control: { type: 'text', key: 'googleLanguage', placeholder: 'en' } },
        ],
      },
      {
        type: 'group',
        heading: t('heading.newNotes'),
        items: [
          { ...TEXT.folder, control: { type: 'folder', key: 'folder', placeholder: 'Books' } },
          { ...TEXT.fileNameFormat, control: { type: 'text', key: 'fileNameFormat', placeholder: DEFAULT_SETTINGS.fileNameFormat, defaultValue: DEFAULT_SETTINGS.fileNameFormat } },
          { ...TEXT.templateFile, control: { type: 'file', key: 'templateFile', placeholder: 'Templates/Book' } },
          { ...TEXT.openAfterCreate, control: { type: 'toggle', key: 'openAfterCreate', defaultValue: true } },
          { ...TEXT.overwriteExisting, control: { type: 'toggle', key: 'overwriteExisting', defaultValue: false } },
        ],
      },
      {
        type: 'group',
        heading: t('heading.covers'),
        items: [
          { ...TEXT.saveCover, control: { type: 'toggle', key: 'saveCover', defaultValue: false } },
          { ...TEXT.coverFolder, visible: () => s.saveCover, control: { type: 'folder', key: 'coverFolder', placeholder: 'Covers', defaultValue: 'Covers' } },
        ],
      },
      { ...TEXT.importSettings, action: () => void this.importSettings() },
      ...(moreDefinitions() as SettingDefinitionItem[]),
    ];
  }

  getControlValue(key: string): unknown {
    return (this.plugin.settings as unknown as Record<string, unknown>)[key];
  }

  async setControlValue(key: string, value: unknown): Promise<void> {
    Object.assign(this.plugin.settings, { [key]: value });
    await this.plugin.saveSettings();
    // Obsidian 1.13's re-check of `visible`, looked up because older versions lack it.
    if (key === 'provider' || key === 'saveCover') (this as unknown as { refreshDomState?: () => void }).refreshDomState?.();
  }

  private async importSettings() {
    const changed = await this.plugin.importBookSearch();
    if (changed) {
      new Notice(t(changed.length === 1 ? 'notice.imported.one' : 'notice.imported.other', { count: changed.length }));
      this.refresh();
    } else {
      new Notice(t('notice.importNone'));
    }
  }

  private refresh() {
    const update = (this as unknown as { update?: () => void }).update;
    if (update) update.call(this);
    else if (this.legacy) this.draw();
  }

  private legacy = false;

  /** The pre-1.13 rendering, from the same text. Obsidian skips it once `getSettingDefinitions()` returns anything. */
  display(): void {
    this.legacy = true;
    this.draw();
    renderMore(this.containerEl, (el) => new Setting(el));
  }

  private draw(): void {
    const { containerEl } = this;
    const s = this.plugin.settings;
    containerEl.empty();
    new Setting(containerEl).setName(t('heading.search')).setHeading();
    new Setting(containerEl)
      .setName(TEXT.provider.name)
      .setDesc(TEXT.provider.desc)
      .addDropdown((d) =>
        d
          .addOptions(PROVIDERS)
          .setValue(s.provider)
          .onChange(async (v) => {
            await this.setControlValue('provider', v);
            this.draw();
          }),
      );
    if (s.provider === 'google') {
      this.text('googleApiKey', TEXT.googleApiKey);
      this.text('googleLanguage', TEXT.googleLanguage);
    }
    new Setting(containerEl).setName(t('heading.newNotes')).setHeading();
    this.text('folder', TEXT.folder);
    this.text('fileNameFormat', TEXT.fileNameFormat);
    this.text('templateFile', TEXT.templateFile);
    this.toggle('openAfterCreate', TEXT.openAfterCreate);
    this.toggle('overwriteExisting', TEXT.overwriteExisting);
    new Setting(containerEl).setName(t('heading.covers')).setHeading();
    new Setting(containerEl)
      .setName(TEXT.saveCover.name)
      .setDesc(TEXT.saveCover.desc)
      .addToggle((t) =>
        t.setValue(s.saveCover).onChange(async (v) => {
          await this.setControlValue('saveCover', v);
          this.draw();
        }),
      );
    if (s.saveCover) this.text('coverFolder', TEXT.coverFolder);
    new Setting(containerEl)
      .setName(TEXT.importSettings.name)
      .setDesc(TEXT.importSettings.desc)
      .addButton((b) => b.setButtonText(t('setting.importSettings.button')).onClick(() => void this.importSettings()));
  }

  private text(key: Key, text: { name: string; desc: string }) {
    new Setting(this.containerEl)
      .setName(text.name)
      .setDesc(text.desc)
      .addText((t) => t.setValue(String(this.plugin.settings[key])).onChange((v) => this.setControlValue(key, v)));
  }

  private toggle(key: Key, text: { name: string; desc: string }) {
    new Setting(this.containerEl)
      .setName(text.name)
      .setDesc(text.desc)
      .addToggle((t) => t.setValue(Boolean(this.plugin.settings[key])).onChange((v) => this.setControlValue(key, v)));
  }
}
