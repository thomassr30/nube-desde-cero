// Nube desde cero: simple pages for services StackPort doesn't list (Budgets,
// Organizations, Config), so what their forms create can be seen.
import { useCallback, useEffect, useState } from 'react'
import Box from '@cloudscape-design/components/box'
import Button from '@cloudscape-design/components/button'
import Header from '@cloudscape-design/components/header'
import SpaceBetween from '@cloudscape-design/components/space-between'
import Table from '@cloudscape-design/components/table'
import { useEndpoint } from '@/hooks/useEndpoint'
import { runExplorerOperation } from '@/lib/api'
import type { ExplorerRunRequest } from '@/lib/types'
import type { Call } from './types'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any
type Row = Record<string, string>

interface Section {
  title: string
  columns: string[]
  load: (call: Call) => Promise<Row[]>
  empty: string
}

function ExplorerView({ sections }: { sections: Section[] }) {
  const { activeEndpoint } = useEndpoint()
  const call: Call = useCallback(
    async (service, operation, params = {}) => {
      const out = await runExplorerOperation(
        service,
        operation,
        { params: params as ExplorerRunRequest['params'], paginate: false, maxPages: 1 },
        activeEndpoint,
      )
      return out.responses?.[0]?.body ?? {}
    },
    [activeEndpoint],
  )
  const [rows, setRows] = useState<Record<string, Row[] | string>>({})
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    const found: Record<string, Row[] | string> = {}
    for (const section of sections) {
      try {
        found[section.title] = await section.load(call)
      } catch (err) {
        found[section.title] = err instanceof Error ? err.message : String(err)
      }
    }
    setRows(found)
    setLoading(false)
  }, [sections, call])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <SpaceBetween size="l">
      {sections.map((section) => {
        const value = rows[section.title]
        const items = Array.isArray(value) ? value : []
        return (
          <Table
            key={section.title}
            variant="container"
            loading={loading}
            loadingText="Loading"
            items={items}
            header={
              <Header
                counter={Array.isArray(value) ? `(${items.length})` : undefined}
                actions={<Button iconName="refresh" variant="icon" ariaLabel={`Refresh ${section.title}`} onClick={() => void load()} />}
              >
                {section.title}
              </Header>
            }
            columnDefinitions={section.columns.map((column) => ({ id: column, header: column, cell: (row: Row) => row[column] ?? '—' }))}
            empty={<Box textAlign="center" color="inherit">{typeof value === 'string' ? value : section.empty}</Box>}
          />
        )
      })}
    </SpaceBetween>
  )
}

const account = async (call: Call) => (await call('sts', 'GetCallerIdentity')).Account as string

const BUDGETS: Section[] = [
  {
    title: 'Budgets',
    columns: ['Name', 'Limit', 'Period', 'Actual spend', 'Alerts'],
    empty: 'No budgets yet',
    load: async (call) => {
      const id = await account(call)
      const out = await call('budgets', 'DescribeBudgets', { AccountId: id })
      return Promise.all(
        (out.Budgets ?? []).map(async (budget: Any) => {
          let alerts = '—'
          try {
            const notes = await call('budgets', 'DescribeNotificationsForBudget', { AccountId: id, BudgetName: budget.BudgetName })
            alerts =
              (notes.Notifications ?? [])
                .map((n: Any) => `${n.NotificationType} ${n.ComparisonOperator === 'GREATER_THAN' ? '>' : n.ComparisonOperator} ${n.Threshold}${n.ThresholdType === 'PERCENTAGE' ? '%' : ''}`)
                .join(', ') || '—'
          } catch {
            alerts = '—'
          }
          return {
            Name: budget.BudgetName,
            Limit: `${budget.BudgetLimit?.Amount ?? ''} ${budget.BudgetLimit?.Unit ?? ''}`,
            Period: budget.TimeUnit,
            'Actual spend': budget.CalculatedSpend?.ActualSpend ? `${budget.CalculatedSpend.ActualSpend.Amount} ${budget.CalculatedSpend.ActualSpend.Unit}` : '—',
            Alerts: alerts,
          }
        }),
      )
    },
  },
]

const ORGANIZATIONS: Section[] = [
  {
    title: 'Organization',
    columns: ['ID', 'Management account', 'Feature set'],
    empty: 'This account is not in an organization yet',
    load: async (call) => {
      try {
        const out = await call('organizations', 'DescribeOrganization')
        const org = out.Organization ?? {}
        return [{ ID: org.Id, 'Management account': org.MasterAccountId, 'Feature set': org.FeatureSet }]
      } catch {
        return []
      }
    },
  },
  {
    title: 'Organizational units',
    columns: ['Name', 'ID', 'Parent'],
    empty: 'No organizational units yet',
    load: async (call) => {
      let roots: Any[] = []
      try {
        roots = (await call('organizations', 'ListRoots')).Roots ?? []
      } catch {
        return []
      }
      const found: Row[] = []
      for (const root of roots) {
        const units = await call('organizations', 'ListOrganizationalUnitsForParent', { ParentId: root.Id })
        for (const unit of units.OrganizationalUnits ?? []) found.push({ Name: unit.Name, ID: unit.Id, Parent: root.Id })
      }
      return found
    },
  },
  {
    title: 'Accounts',
    columns: ['Name', 'ID', 'Email', 'Status'],
    empty: 'No accounts',
    load: async (call) => {
      try {
        const out = await call('organizations', 'ListAccounts')
        return (out.Accounts ?? []).map((a: Any) => ({ Name: a.Name, ID: a.Id, Email: a.Email, Status: a.Status }))
      } catch {
        return []
      }
    },
  },
]

const CONFIG: Section[] = [
  {
    title: 'Recorders',
    columns: ['Name', 'Recording', 'Last status'],
    empty: 'Recording is not set up',
    load: async (call) => {
      const out = await call('config', 'DescribeConfigurationRecorderStatus')
      return (out.ConfigurationRecordersStatus ?? []).map((r: Any) => ({ Name: r.name, Recording: r.recording ? 'Yes' : 'No', 'Last status': r.lastStatus ?? '—' }))
    },
  },
  {
    title: 'Rules',
    columns: ['Name', 'Managed rule', 'Compliance'],
    empty: 'No rules yet',
    load: async (call) => {
      const out = await call('config', 'DescribeConfigRules')
      const compliance = await call('config', 'DescribeComplianceByConfigRule').catch(() => ({}))
      const byRule = new Map<string, string>(
        (compliance.ComplianceByConfigRules ?? []).map((c: Any) => [c.ConfigRuleName, c.Compliance?.ComplianceType ?? '—']),
      )
      return (out.ConfigRules ?? []).map((r: Any) => ({
        Name: r.ConfigRuleName,
        'Managed rule': r.Source?.SourceIdentifier ?? '—',
        Compliance: byRule.get(r.ConfigRuleName) ?? '—',
      }))
    },
  },
  {
    title: 'Non-compliant resources',
    columns: ['Rule', 'Resource', 'Type'],
    empty: 'None found',
    load: async (call) => {
      const out = await call('config', 'DescribeConfigRules')
      const found: Row[] = []
      for (const rule of out.ConfigRules ?? []) {
        const details = await call('config', 'GetComplianceDetailsByConfigRule', { ConfigRuleName: rule.ConfigRuleName, ComplianceTypes: ['NON_COMPLIANT'] })
        for (const result of details.EvaluationResults ?? []) {
          const q = result.EvaluationResultIdentifier?.EvaluationResultQualifier ?? {}
          found.push({ Rule: rule.ConfigRuleName, Resource: q.ResourceId, Type: q.ResourceType })
        }
      }
      return found
    },
  },
]

export const BudgetsView = () => <ExplorerView sections={BUDGETS} />
export const OrganizationsView = () => <ExplorerView sections={ORGANIZATIONS} />
export const ConfigView = () => <ExplorerView sections={CONFIG} />

/** Services that get a page from these views, shown in the side navigation too. */
export const EXTRA_SERVICES = ['budgets', 'config', 'organizations']
