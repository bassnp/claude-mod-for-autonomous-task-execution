// The redact rule: secret-shaped text never enters a record. The table of cases
// (host/redact.cases.mjs) is run against it, and it is held to the table's list of never-touched
// keys.
//
// A shape is an exact pattern with a left boundary and a least length; a match is replaced by [REDACTED]. The
// boundary: the character before is not a letter (A to Z, in either case), a digit or "_". So a dash before a token
// is a boundary, as a removed line of a diff has it; and so is a line break or a tab written as two characters
// (\n, \r, \t), as a quoted text has them. A bare prefix with a short run after it is not a secret and stays.
// The rule is applied to the WHOLE text before any cut: a cut made first can leave the front of a secret, which is no
// listed shape. Prefixes are written in parts, so that this file holds no text a token scan would stop on.
const MARK = '[REDACTED]'
// Token characters, the characters of a name, and the left boundary every shape has.
const T = '[A-Za-z0-9_-]'
const W = '[A-Za-z0-9_]'
const B = `(?:(?<!${W})|(?<=\\\\[nrt]))`
const BEGIN_KEY = '-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----'
const END_KEY = '-----END (?:[A-Z0-9]+ )*PRIVATE KEY-----'

// The name shape of a credential (rule 6b), in any letter case: the name holds one of these words, has KEY as a whole
// part between underscores or at an end, or ends in _DSN.
const NAME_WORDS = ['TOKEN', 'SECRET', 'PASS', 'CREDENTIAL', 'COOKIE', 'APIKEY', 'API_KEY', 'ACCESSKEY', 'ACCESS_KEY', 'PRIVATEKEY', 'PRIVATE_KEY',
  'SESSIONKEY', 'SESSION_KEY']
export function credentialName(name: string): boolean {
  const upper = name.toUpperCase()
  return NAME_WORDS.some(word => upper.includes(word)) || /(?:^|_)KEY(?:_|$)/.test(upper) || upper.endsWith('_DSN')
}

// The shapes, in the order they are applied. A private key comes first (it runs over lines); a signed web token comes
// before Bearer, which would otherwise take only its first part.
const WHOLE = [
  // A private key's BEGIN line through its END line, or to the end of the text.
  `${BEGIN_KEY}[\\s\\S]*?(?:${END_KEY}|$)`,
  // Three dot-joined parts of at least 10 base64url characters, the first two starting eyJ.
  `eyJ${T}{7,}\\.eyJ${T}{7,}\\.${T}{10,}`,
  `${'sk-'}${'ant-'}${T}{20,}`,
  `sk-${T}{32,}`,
  'gh[pousr]_[A-Za-z0-9]{30,}',
  `${'github_'}${'pat_'}${T}{30,}`,
  `xox[abprs]-${T}{10,}`,
  'AKIA[A-Z0-9]{16}(?![A-Z0-9])',
  `AIza${T}{35}(?!${T})`,
  // Bearer in any letter case, blanks, and a token of at least 20 of these characters: the whole run goes.
  '[Bb][Ee][Aa][Rr][Ee][Rr][ \\t]+[A-Za-z0-9_.~+/=-]{20,}',
].map(shape => new RegExp(B + shape, 'g'))
// A URL with a password (scheme://user:password@, the user may be empty): the password is replaced. It runs to the
// last @ before the next slash or blank, so a password that holds an @ goes whole. The pattern starts at the "://"
// and looks back for the scheme from there, so that its time grows with the text's length and no faster.
const URL_PASSWORD = new RegExp(`(://)(?<=${B}[A-Za-z][A-Za-z0-9+.-]*://)([^\\s/:@]*:)[^\\s/]+@`, 'g')
// A name and its value: the name has a credential's shape, in any letter case, and may stand in quotes; "=" or ":"
// follows, with or without blanks; the value has at least 8 characters and may stand in quotes (a quoted value may
// hold blanks): the value is replaced, and its quotes stay, so that what follows them is not read as part of the
// value when the rule is applied again. The name is the whole run of name characters.
const NAME_VALUE = new RegExp(`${B}(${W}+)(["']?[ \\t]*[=:][ \\t]*)(?:(")[^"\\n]{8,}"|(')[^'\\n]{8,}'|[^\\s"']{8,})`, 'g')
// Behind a line break written as two characters a name is read from its letter and from the character after it:
// either reading that has a credential's shape counts.
const namesCredential = (name: string, before: string | undefined) =>
  credentialName(name) || (before === '\\' && /^[nrt]./.test(name) && credentialName(name.slice(1)))
// A check's verdict word is no credential's name: `PASS` in capitals, alone and unquoted before a colon, as a check
// report writes it (`toy-check: PASS: out/two.txt holds two`), behind a line break written as two characters too. A
// PASS before "=", in quotes, in small letters or as a part of a longer name is a name still.
const verdictWord = (name: string, sign: string, before: string | undefined) =>
  /^[ \t]*:/.test(sign) && (name === 'PASS' || (before === '\\' && /^[nrt]PASS$/.test(name)))

// The text with every listed shape replaced.
export function redact(text: string): string {
  let out = text
  for (const shape of WHOLE) out = out.replace(shape, MARK)
  out = out.replace(URL_PASSWORD, `$1$2${MARK}@`)
  return out.replace(NAME_VALUE, (match: string, name: string, sign: string, double: string | undefined, single: string | undefined, at: number, whole: string) => {
    const quote = double ?? single ?? ''
    return namesCredential(name, whole[at - 1]) && !verdictWord(name, sign, whole[at - 1]) ? `${name}${sign}${quote}${MARK}${quote}` : match
  })
}

// The values of these keys of a record are never touched, with everything below them: they name things that are read
// back (the design note, rule 8a); version, plugins, mcpServers, tools, skills, commands and model are kept as written too.
export const NEVER_TOUCHED = ['event', 'kind', 'gate', 'gateId', 'agentId', 'sessionId', 'owner', 'ledgerPath', 'dir', 'path', 'name', 'names', 'reserved',
  'index', 'prints', 'version', 'plugins', 'mcpServers', 'tools', 'skills', 'commands', 'model']

const redactValue = (value: unknown): unknown => {
  if (typeof value === 'string') return redact(value)
  if (Array.isArray(value)) return value.map(redactValue)
  if (value !== null && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, each]) => [key, redactValue(each)]))
  return value
}

// A record with every string value redacted, at any depth, but for the record's own never-touched keys. The list
// names the record's own fields only: a value that came from a model, a file or a tool can hold any key, so a key of
// such a name deeper in the record is redacted like any other. The record handed in is not changed.
export function redactRecord<T extends object>(record: T): T {
  return Object.fromEntries(Object.entries(record).map(([key, value]) => [key, NEVER_TOUCHED.includes(key) ? value : redactValue(value)])) as T
}
