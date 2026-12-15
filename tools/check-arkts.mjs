// One-shot client for the DevEco MCP check tool. Invoked by devecocli.cmd.
import { createRequire } from 'node:module'
import { realpathSync, statSync } from 'node:fs'
import { isAbsolute, relative, resolve } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

async function check() {
  const { PROJECT_PATH: root, CLI_JS: cli } = process.env
  const files = process.argv.slice(3).map(input => {
    const path = realpathSync.native(resolve(root, input))
    const name = relative(root, path)
    if (isAbsolute(name) || name.startsWith('..') || !/\.ets$/i.test(name) || !statSync(path).isFile()) {
      throw Error('Expected an .ets file inside Rainling')
    }
    return name.replaceAll('\\', '/')
  })
  if (!files.length) throw Error('Usage: tools\\devecocli.cmd check-arkts entry/src/main/ets/pages/RigCanvas.ets')
  // Use the SDK that ships with the locally installed CLI.
  const require = createRequire(cli)
  const { Client } = require('@modelcontextprotocol/sdk/client/index.js')
  const { StdioClientTransport } = require('@modelcontextprotocol/sdk/client/stdio.js')
  const client = new Client({name: 'rainling-check', version: '1.0.0'})
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) =>
    /^(PROJECT_PATH|JAVA_HOME|DEVECO_PATH|DEVECO_SDK_HOME|DEVECO_CLI_(DISABLE_UPDATE|SKIP_VERSION_CHECK|DISABLE_TELEMETRY))$/i.test(key)))
  try {
    await client.connect(new StdioClientTransport({
      command: process.execPath, args: [cli, 'serve', 'mcp'], cwd: root, env
    }))
    // A cold language server can accept requests before the project has synced.
    const deadline = Date.now() + 150_000
    for (;;) {
      const result = await client.callTool({name: 'check', arguments: {files}}, undefined, {timeout: 150_000})
      const report = result.content.filter(item => item.type === 'text').map(item => item.text).join('\n')
      if (result.isError && /please retry in \d+ seconds/i.test(report) && Date.now() < deadline) {
        await sleep(10_000)
        continue
      }
      if (result.isError || !report) throw Error(report || 'No diagnostics response')
      console.log(report)
      if (/"severity"\s*:\s*(1\b|"error")/i.test(report)) process.exitCode = 1
      return
    }
  } finally {
    await client.close()
  }
}
check().catch(error => { console.error(error.message); process.exitCode = 2 })
