<template>
  <div>
    <section class="relative z-10 max-w-3xl mx-auto px-8 pt-20 pb-28">
      <div class="flex items-center gap-3 mb-8">
        <Button
          variant="ghost"
          size="icon"
          class="-ml-2"
          aria-label="Back to home"
          @click="goToHome"
        >
          <ChevronLeft class="w-4 h-4" />
        </Button>
        <Badge
          variant="outline"
          class="font-mono text-xs tracking-widest uppercase"
        >
          MCP
        </Badge>
      </div>

      <h1 class="text-4xl sm:text-5xl font-bold tracking-tight leading-[1.08] mb-6">
        Connect your AI<br>
        <span class="text-primary">coding tools.</span>
      </h1>

      <p class="text-muted-foreground text-base leading-relaxed max-w-xl mb-10">
        Give your coding agent access to the Man-Hours Calculator's PERT math over MCP:
        three-point estimates, project totals, on-time probability, and required deadlines.
        No API key, account, or sign-in is required. The server is stateless — it only
        calculates from the values you provide.
      </p>

      <Card class="bg-card border-border mb-14">
        <CardHeader class="pb-3">
          <p class="font-mono text-xs tracking-widest uppercase text-muted-foreground">
            MCP server URL
          </p>
          <CardAction class="flex flex-wrap items-center gap-2">
            <Badge
              variant="secondary"
              class="gap-1.5 font-mono text-[10px] tracking-widest uppercase text-muted-foreground"
            >
              <DatabaseZap class="w-3 h-3" />
              Stateless
            </Badge>
            <Badge
              variant="secondary"
              class="gap-1.5 font-mono text-[10px] tracking-widest uppercase text-muted-foreground"
            >
              <KeyRound class="w-3 h-3" />
              No API key
            </Badge>
          </CardAction>
        </CardHeader>
        <CardContent class="flex flex-col sm:flex-row sm:items-center gap-3">
          <Input
            :model-value="MCP_URL"
            readonly
            aria-label="MCP server URL"
            class="flex-1 min-w-0 font-mono text-xs sm:text-sm bg-muted/50 select-all"
          />
          <Button
            variant="outline"
            class="gap-2 font-mono shrink-0"
            @click="copyText('url', MCP_URL, 'MCP server URL copied')"
          >
            <Check
              v-if="copiedId === 'url'"
              class="w-4 h-4 text-primary"
            />
            <Copy
              v-else
              class="w-4 h-4"
            />
            Copy URL
          </Button>
        </CardContent>
      </Card>

      <section class="mb-16">
        <p class="font-mono text-xs tracking-widest uppercase text-muted-foreground mb-8">
          Set it up
        </p>

        <Tabs v-model="activeClient">
          <TabsList class="h-auto w-full flex-wrap">
            <TabsTrigger
              v-for="client in clients"
              :key="client.id"
              :value="client.id"
            >
              <svg
                viewBox="0 0 24 24"
                class="size-3.5"
                fill="currentColor"
                aria-hidden="true"
              >
                <path :d="client.iconPath" />
              </svg>
              {{ client.name }}
            </TabsTrigger>
          </TabsList>

          <TabsContent
            v-for="client in clients"
            :key="client.id"
            :value="client.id"
            class="mt-5"
          >
            <Card class="bg-card border-border">
              <CardHeader class="pb-4">
                <CardTitle class="text-base font-semibold">
                  {{ client.name }}
                </CardTitle>
                <CardDescription class="text-xs leading-relaxed">
                  {{ client.summary }}
                </CardDescription>
              </CardHeader>
              <CardContent class="space-y-6">
                <ol class="space-y-2 text-sm text-muted-foreground leading-relaxed list-decimal list-inside">
                  <li
                    v-for="step in client.steps"
                    :key="step"
                  >
                    {{ step }}
                  </li>
                </ol>

                <div
                  v-for="(snippet, i) in client.snippets"
                  :key="snippet.label"
                  class="space-y-2"
                >
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-mono text-[10px] tracking-widest uppercase text-muted-foreground">
                      {{ snippet.label }}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      class="h-7 gap-1.5 px-2 font-mono text-xs"
                      @click="copyText(`${client.id}-${i}`, snippet.code, 'Snippet copied')"
                    >
                      <Check
                        v-if="copiedId === `${client.id}-${i}`"
                        class="w-3.5 h-3.5 text-primary"
                      />
                      <Copy
                        v-else
                        class="w-3.5 h-3.5"
                      />
                      Copy
                    </Button>
                  </div>
                  <pre class="overflow-x-auto rounded-md border border-border bg-muted/40 p-3 font-mono text-xs leading-relaxed text-foreground"><code>{{ snippet.code }}</code></pre>
                </div>

                <Button
                  variant="link"
                  as="a"
                  :href="client.docsUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="h-auto gap-1.5 p-0 text-xs font-medium"
                >
                  Official docs
                  <ArrowUpRight class="w-3.5 h-3.5" />
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </section>

      <section>
        <p class="font-mono text-xs tracking-widest uppercase text-muted-foreground mb-2">
          Things to ask
        </p>
        <p class="text-sm text-muted-foreground leading-relaxed mb-6">
          Try prompts like these and the agent picks the matching tool.
        </p>

        <div class="flex flex-col">
          <template
            v-for="(item, i) in askExamples"
            :key="item.tool"
          >
            <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 py-4">
              <p class="text-sm text-foreground leading-relaxed">
                {{ item.prompt }}
              </p>
              <code class="font-mono text-xs text-primary bg-primary/10 border border-primary/20 px-1.5 py-0.5 rounded-sm w-fit shrink-0">
                {{ item.tool }}
              </code>
            </div>
            <Separator v-if="i < askExamples.length - 1" />
          </template>
        </div>

        <p class="text-xs text-muted-foreground leading-relaxed mt-6">
          These tools only calculate from values you supply. They never invent estimates and don't save project data.
        </p>
      </section>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'
import { ArrowUpRight, Check, ChevronLeft, Copy, DatabaseZap, KeyRound } from 'lucide-vue-next'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

interface ClientSnippet {
  label: string
  code: string
}

interface McpClient {
  id: string
  name: string
  summary: string
  iconPath: string
  steps: string[]
  snippets: ClientSnippet[]
  docsUrl: string
}

const MCP_URL = 'https://man-hours-calculator.vercel.app/mcp'

const router = useRouter()
const goToHome = () => router.push('/')

const activeClient = ref('codex')
const copiedId = ref<string | null>(null)

const copyText = async (id: string, text: string, message: string) => {
  try {
    await navigator.clipboard.writeText(text)
    copiedId.value = id
    toast.success(message)
    window.setTimeout(() => {
      if (copiedId.value === id) copiedId.value = null
    }, 2000)
  } catch {
    toast.error('Could not copy to clipboard.')
  }
}

const clients: McpClient[] = [
  {
    id: 'codex',
    name: 'Codex',
    summary: 'Codex CLI, IDE extension, and ChatGPT desktop app',
    iconPath:
      'M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z',
    steps: [
      'Run the command below to add the remote server to Codex.',
      'Or add the config.toml entry to ~/.codex/config.toml (project-scoped .codex/config.toml also works).',
      'Run codex mcp list to confirm the server is configured.',
    ],
    snippets: [
      {
        label: 'Terminal',
        code: `codex mcp add man-hours-calculator --url ${MCP_URL}`,
      },
      {
        label: '~/.codex/config.toml',
        code: `[mcp_servers.man-hours-calculator]\nurl = "${MCP_URL}"`,
      },
    ],
    docsUrl: 'https://developers.openai.com/codex/mcp',
  },
  {
    id: 'cursor',
    name: 'Cursor',
    summary: 'Cursor editor agent and CLI',
    iconPath:
      'M11.503.131 1.891 5.678a.84.84 0 0 0-.42.726v11.188c0 .3.162.575.42.724l9.609 5.55a1 1 0 0 0 .998 0l9.61-5.55a.84.84 0 0 0 .42-.724V6.404a.84.84 0 0 0-.42-.726L12.497.131a1.01 1.01 0 0 0-.996 0M2.657 6.338h18.55c.263 0 .43.287.297.515L12.23 22.918c-.062.107-.229.064-.229-.06V12.335a.59.59 0 0 0-.295-.51l-9.11-5.257c-.109-.063-.064-.23.061-.23',
    steps: [
      'Open Cursor Settings → MCP and add a new MCP server.',
      'Choose the HTTP (Streamable HTTP) transport and enter the server URL.',
      'Or add this entry to .cursor/mcp.json in your project (or ~/.cursor/mcp.json globally).',
    ],
    snippets: [
      {
        label: '.cursor/mcp.json',
        code: `{\n  "mcpServers": {\n    "man-hours-calculator": {\n      "url": "${MCP_URL}"\n    }\n  }\n}`,
      },
    ],
    docsUrl: 'https://cursor.com/docs/context/mcp',
  },
  {
    id: 'vscode',
    name: 'VS Code',
    summary: 'GitHub Copilot in VS Code',
    iconPath:
      'M23.15 2.587L18.21.21a1.494 1.494 0 0 0-1.705.29l-9.46 8.63-4.12-3.128a.999.999 0 0 0-1.276.057L.327 7.261A1 1 0 0 0 .326 8.74L3.899 12 .326 15.26a1 1 0 0 0 .001 1.479L1.65 17.94a.999.999 0 0 0 1.276.057l4.12-3.128 9.46 8.63a1.492 1.492 0 0 0 1.704.29l4.942-2.377A1.5 1.5 0 0 0 24 20.06V3.939a1.5 1.5 0 0 0-.85-1.352zm-5.146 14.861L10.826 12l7.178-5.448v10.896z',
    steps: [
      'Open the Command Palette and run "Chat: Open Customizations".',
      'Select MCP Servers → Add Server, choose HTTP, then paste the server URL.',
      'Or add this file as .vscode/mcp.json in your workspace.',
    ],
    snippets: [
      {
        label: '.vscode/mcp.json',
        code: `{\n  "servers": {\n    "man-hours-calculator": {\n      "type": "http",\n      "url": "${MCP_URL}"\n    }\n  }\n}`,
      },
    ],
    docsUrl: 'https://code.visualstudio.com/docs/agent-customization/mcp-servers',
  },
  {
    id: 'opencode',
    name: 'OpenCode',
    summary: 'OpenCode terminal agent',
    iconPath:
      'M22 24H2V0h20zM17 4.8H7v14.4h10z',
    steps: [
      'Run the command below from the project where you want the server available.',
      'Or add the server under mcp.servers in opencode.jsonc.',
      'Run opencode mcp list to check the connection.',
    ],
    snippets: [
      {
        label: 'Terminal',
        code: `opencode mcp add man-hours-calculator --url ${MCP_URL}`,
      },
      {
        label: 'opencode.jsonc',
        code: `{\n  "$schema": "https://opencode.ai/config.json",\n  "mcp": {\n    "servers": {\n      "man-hours-calculator": {\n        "type": "remote",\n        "url": "${MCP_URL}"\n      }\n    }\n  }\n}`,
      },
    ],
    docsUrl: 'https://opencode.ai/docs/mcp-servers',
  },
]

const askExamples = [
  {
    prompt: 'Estimate a task with optimistic 2, most likely 5, and pessimistic 14.',
    tool: 'estimate_task',
  },
  {
    prompt: 'Summarize these project tasks: API integration 2/5/14, UI polish 3/3/9.',
    tool: 'estimate_project',
  },
  {
    prompt: "What's the chance the project finishes within 12 days?",
    tool: 'on_time_probability',
  },
  {
    prompt: 'How many days do we need for a 90% chance of finishing on time?',
    tool: 'deadline_for_probability',
  },
  {
    prompt: 'Explain the PERT formulas, assumptions, and which tool to use.',
    tool: 'get_pert_guide',
  },
]
</script>
