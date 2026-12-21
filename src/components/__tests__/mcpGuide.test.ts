import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import McpGuide from '../../McpGuide.vue'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
}))

const mountGuide = () => mount(McpGuide)

describe('McpGuide', () => {
  it('shows the MCP server URL', () => {
    const wrapper = mountGuide()
    const input = wrapper.find<HTMLInputElement>('input[aria-label="MCP server URL"]')

    expect(input.exists()).toBe(true)
    expect(input.element.value).toBe('https://man-hours-calculator.vercel.app/mcp')
    expect(input.attributes('readonly')).toBeDefined()
  })

  it('notes in the description that the server is stateless and needs no API key', () => {
    const text = mountGuide().text()

    expect(text).toContain('No API key, account, or sign-in is required.')
    expect(text).toContain('The server is stateless')
  })

  it('shows the stateless and no-API-key badges in the MCP server URL card header', () => {
    const wrapper = mountGuide()
    const header = wrapper.find('[data-slot="card-header"]')

    expect(header.find('[data-slot="card-action"]').exists()).toBe(true)
    expect(header.text()).toContain('MCP server URL')
    expect(header.text()).toContain('Stateless')
    expect(header.text()).toContain('No API key')
  })

  it('renders one tab per supported coding tool', () => {
    const wrapper = mountGuide()
    const triggers = wrapper.findAll('[data-slot="tabs-trigger"]')

    expect(triggers.map((trigger) => trigger.text())).toEqual([
      'Codex',
      'Cursor',
      'VS Code',
      'OpenCode',
    ])
  })

  it('shows setup steps and a docs link for the active client', () => {
    const wrapper = mountGuide()

    expect(wrapper.text()).toContain('codex mcp add man-hours-calculator --url')
    expect(wrapper.find('a[href="https://developers.openai.com/codex/mcp"]').exists()).toBe(true)
  })

  it('lists the MCP tools with when-to-use guidance', () => {
    const reference = mountGuide().find('[data-testid="tool-reference"]')

    expect(reference.exists()).toBe(true)
    expect(reference.text()).toContain('Five tools are exposed over MCP.')
    for (const tool of [
      'estimate_task',
      'estimate_project',
      'on_time_probability',
      'deadline_for_probability',
      'get_pert_guide',
    ]) {
      expect(reference.text()).toContain(tool)
    }
    expect(reference.text()).toContain('Chance the whole project finishes within a desiredTime.')
    expect(reference.text()).toContain('This static reference.')
  })

  it('lists example prompts without tool keys', () => {
    const wrapper = mountGuide()
    const examples = wrapper.find('[data-testid="ask-examples"]')

    expect(examples.exists()).toBe(true)
    expect(examples.text()).toContain('Things to ask')
    expect(examples.text()).toContain('Estimate a task with optimistic 2, most likely 5, and pessimistic 14.')
    for (const tool of [
      'estimate_task',
      'estimate_project',
      'on_time_probability',
      'deadline_for_probability',
      'get_pert_guide',
    ]) {
      expect(examples.text()).not.toContain(tool)
    }
  })
})
