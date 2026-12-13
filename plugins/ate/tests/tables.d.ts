// The tables of cases of the add-on's rules (host/*.cases.mjs) are plain
// JavaScript modules, which the compiler settings the engine writes do not read. The type check is told here what
// such an import gives.
declare module '*.cases.mjs' {
  const table: unknown
  export default table
}
