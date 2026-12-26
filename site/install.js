// Names in the commands come from third-party files. Double quotes work in sh, PowerShell and cmd; a name that would act even inside them gives null.
export const shellWord = value => {
  if (/^[\w.:@/-]+$/.test(value)) return value

  return /["`$\\\p{Cc}\p{Cf}]/u.test(value) ? null : `"${value}"`
}

export const installOf = agent => {
  if (agent.kind === 'bot' && agent.install) {
    const folder = agent.install[0].command.split(' ').at(-1)

    return [...agent.install, { label: 'Then start it in Claude Code', command: `claude --append-system-prompt-file ${folder}/SOUL.md` }]
  }

  if (agent.install) return agent.install

  if (agent.kind === 'role') {
    const [, repo, , folder, slug] = /github\.com\/([^/]+\/[^/]+)\/blob\/([^/]+)\/(?:(.*)\/)?agents\/([^/]+)\/AGENTS\.md$/.exec(agent.file) ?? []
    const pack = folder ? `${repo}/${folder}` : repo

    return [
      { label: 'Add it to a Paperclip company you have', command: `npx companies.sh add ${pack} --target existing --agents ${slug}` },
      { label: 'Or start a new company with it', command: `npx companies.sh add ${pack} --target new --agents ${slug}` },
    ]
  }

  if (agent.kind === 'subagent') {
    const raw = agent.file.replace('https://github.com/', 'https://raw.githubusercontent.com/').replace('/blob/', '/')
    const file = decodeURIComponent(agent.file.split('/').at(-1))

    return [
      { label: 'Add it to Claude Code in this project', command: `curl -fsSL --create-dirs -o .claude/agents/${file} ${raw}` },
      { label: 'Or for all your projects', command: `curl -fsSL --create-dirs -o ~/.claude/agents/${file} ${raw}` },
    ]
  }

  if (agent.kind === 'skill') {
    const name = shellWord(agent.slug)

    return name === null ? [] : [
      { label: 'Add it to the agents in this project', command: `npx skills add ${agent.repo} --skill ${name}` },
      { label: 'Or for all your projects', command: `npx skills add ${agent.repo} --skill ${name} -g` },
    ]
  }

  if (isPluginKind(agent.kind)) {
    return [
      { label: 'Add the marketplace in Claude Code', command: `/plugin marketplace add ${agent.repo}` },
      { label: `Then install the ${agent.kind === 'mod' ? 'mod' : 'plugin'}`, command: `/plugin install ${agent.plugin.name}@${agent.plugin.marketplace}` },
    ]
  }

  return []
}

export const isPluginKind = kind => kind === 'plugin' || kind === 'mod'
