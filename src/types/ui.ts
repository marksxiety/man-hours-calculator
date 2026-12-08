export type Appearance = 'light' | 'dark' | 'system'

export type ResolvedAppearance = 'light' | 'dark'

export interface Theme {
    appearance: Appearance
    icon: string
}

export interface HelpTable {
    columns: string[]
    rows: string[][]
}

export interface HelpStep {
    label: string
    expression: string
}

export interface HelpContent {
    title: string
    description: string
    unit?: string
    table?: HelpTable
    steps?: HelpStep[]
    footnote?: string
}
