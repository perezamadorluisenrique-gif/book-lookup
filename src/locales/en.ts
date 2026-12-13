// The source of the message keys and the fallback language. Every other file in
// this folder must have exactly these keys and the same {placeholders}; the
// build fails on a missing or extra key and `tests/i18n.test.ts` checks the rest.
// Generated from obsidian-dev/tools/i18n/catalogs/<plugin>.txt by catalogs.mjs.
const en = {
  // Commands
  'command.create': 'Create book note',
  'command.insertMetadata': 'Insert book metadata into this note',

  // Search window
  'picker.placeholder': 'Search for a book',
  'picker.short': 'Type at least 3 characters, or an ISBN.',
  'picker.noBooks': 'No books found.',
  'picker.failed': 'The search failed. Check your connection.',

  // Notices
  'notice.exists': '"{name}" already exists. Opened it instead.',
  'notice.templateMissing': 'Template "{path}" was not found. Used the built-in note.',
  'notice.coverFailed': 'Could not save the cover image. The note was created without it.',
  'notice.nothingToAdd': 'Nothing to add: the properties are already filled.',
  'notice.added.one': 'Added {count} property to "{name}".',
  'notice.added.other': 'Added {count} properties to "{name}".',
  'notice.kept': '{text} Kept {count} existing.',
  'notice.imported.one': 'Imported {count} setting from Book Search.',
  'notice.imported.other': 'Imported {count} settings from Book Search.',
  'notice.importNone': 'Found no settings to import. Is the original installed in this vault?',

  // Errors from the search services
  'error.quota': 'Google Books refused the request (quota). Add an API key in the settings or switch to Open Library.',
  'error.status': '{service} answered {status}.',
  'error.statusDetail': '{service} answered {status}: {detail}.',

  // Settings
  'heading.search': 'Search',
  'heading.newNotes': 'New notes',
  'heading.covers': 'Covers',
  'provider.openlibrary': 'Open Library (no key needed)',
  'setting.provider.name': 'Search provider',
  'setting.provider.desc': 'Open Library needs no key and has no quota. Google Books works without a key but may refuse requests when its shared quota runs out.',
  'setting.googleApiKey.name': 'Google Books API key',
  'setting.googleApiKey.desc': 'Optional. Sent only to Google Books. Leave empty to search without a key.',
  'setting.googleLanguage.name': 'Google Books language',
  'setting.googleLanguage.desc': 'Optional. A two-letter code such as "en" or "es" to restrict Google Books results to one language.',
  'setting.folder.name': 'New note folder',
  'setting.folder.desc': 'Book notes are created here. Empty for the vault root.',
  'setting.fileNameFormat.name': 'File name format',
  'setting.fileNameFormat.desc': 'Variables such as {title}, {author}, {publishDate} and {year}. Characters a file name cannot hold are removed.',
  'setting.templateFile.name': 'Template file',
  'setting.templateFile.desc': 'A note with {variables} used as the content of new book notes. Empty uses the built-in note with properties, a heading, the cover and the description.',
  'setting.openAfterCreate.name': 'Open the new note',
  'setting.openAfterCreate.desc': 'Open a book note right after creating it. An existing note is always opened.',
  'setting.saveCover.name': 'Save cover images in the vault',
  'setting.saveCover.desc': 'Download the cover and make {localCoverImage} (and the cover property) point to the file.',
  'setting.coverFolder.name': 'Cover image folder',
  'setting.coverFolder.desc': 'Where saved covers go.',
  'setting.overwriteExisting.name': 'Overwrite existing properties',
  'setting.overwriteExisting.desc': '"{command}" fills only empty properties. Turn on to replace values that are already there.',
  'setting.importSettings.name': 'Import settings from Book Search',
  'setting.importSettings.desc': 'Copies the folder, file name format, template file, cover and open-after-creating settings from Book Search, if it is installed in this vault. Its API key is not copied.',
  'setting.importSettings.button': 'Import',
} as const;

export default en;
