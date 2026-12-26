// The site derives these commands from the entry's own fields, which keeps the download small.
const DERIVED_INSTALL = new Set(['role', 'subagent', 'skill', 'plugin', 'mod'])

export const slim = agent => {
  const { install, packages, ...rest } = agent
  const kept = Object.fromEntries(Object.entries(rest).filter(([, value]) => value !== null && value !== undefined && !(Array.isArray(value) && value.length === 0)))

  if ((!DERIVED_INSTALL.has(agent.kind) || agent.clawhub) && install?.length) kept.install = install
  if (packages?.npm || packages?.pypi) kept.packages = Object.fromEntries(Object.entries(packages).filter(([, value]) => value))

  return kept
}
