// Nube desde cero: simple pages for services StackPort doesn't list (Budgets, Organizations,
// Config, SageMaker, Aurora DSQL, Payment Cryptography), and tables for the resources it
// leaves out of the pages it does have, so what the forms create can be seen.
import { useCallback, useEffect, useState } from 'react'
import Box from '@cloudscape-design/components/box'
import Button from '@cloudscape-design/components/button'
import Header from '@cloudscape-design/components/header'
import SpaceBetween from '@cloudscape-design/components/space-between'
import Table from '@cloudscape-design/components/table'
import { more } from './catalog/more'
import type { Call } from './types'
import { useCall } from './useCall'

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
  const call = useCall()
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

const tagged = (tags: Any[] | undefined) => (tags ?? []).find((tag: Any) => tag.Key === 'Name')?.Value ?? '—'

/** A table that reads one list call. */
const table = (title: string, columns: string[], service: string, operation: string, key: string, read: (item: Any) => Row, params?: Record<string, unknown>): Section => ({
  title,
  columns,
  empty: 'Nothing here yet',
  load: async (call) => ((await call(service, operation, params))[key] ?? []).map(read),
})

const EC2_NETWORK: Section[] = [
  table('Subnets', ['Name', 'ID', 'VPC', 'CIDR', 'Zone', 'Public IP on launch'], 'ec2', 'DescribeSubnets', 'Subnets', (s) => ({
    Name: tagged(s.Tags),
    ID: s.SubnetId,
    VPC: s.VpcId,
    CIDR: s.CidrBlock,
    Zone: s.AvailabilityZone,
    'Public IP on launch': s.MapPublicIpOnLaunch ? 'Yes' : 'No',
  })),
  table('Internet gateways', ['Name', 'ID', 'VPC'], 'ec2', 'DescribeInternetGateways', 'InternetGateways', (g) => ({
    Name: tagged(g.Tags),
    ID: g.InternetGatewayId,
    VPC: (g.Attachments ?? []).map((a: Any) => a.VpcId).join(', ') || 'Not attached',
  })),
  table('Route tables', ['Name', 'ID', 'VPC', 'Routes', 'Subnets'], 'ec2', 'DescribeRouteTables', 'RouteTables', (t) => ({
    Name: tagged(t.Tags),
    ID: t.RouteTableId,
    VPC: t.VpcId,
    Routes: (t.Routes ?? []).map((r: Any) => `${r.DestinationCidrBlock} → ${r.GatewayId ?? r.NatGatewayId ?? r.InstanceId ?? '—'}`).join(', '),
    Subnets: (t.Associations ?? []).map((a: Any) => (a.Main ? 'Main' : a.SubnetId)).filter(Boolean).join(', ') || '—',
  })),
  table('Volumes', ['Name', 'ID', 'Size', 'Type', 'State', 'Zone', 'Attached to'], 'ec2', 'DescribeVolumes', 'Volumes', (d) => ({
    Name: tagged(d.Tags),
    ID: d.VolumeId,
    Size: `${d.Size} GiB`,
    Type: d.VolumeType,
    State: d.State,
    Zone: d.AvailabilityZone,
    'Attached to': (d.Attachments ?? []).map((a: Any) => a.InstanceId).join(', ') || '—',
  })),
  table('Snapshots', ['ID', 'Volume', 'State', 'Description'], 'ec2', 'DescribeSnapshots', 'Snapshots', (s) => ({ ID: s.SnapshotId, Volume: s.VolumeId, State: s.State, Description: s.Description || '—' }), {
    OwnerIds: ['self'],
  }),
  table('Launch templates', ['Name', 'ID', 'Latest version'], 'ec2', 'DescribeLaunchTemplates', 'LaunchTemplates', (t) => ({
    Name: t.LaunchTemplateName,
    ID: t.LaunchTemplateId,
    'Latest version': `${t.LatestVersionNumber ?? '—'}`,
  })),
  table('Key pairs', ['Name', 'ID', 'Type'], 'ec2', 'DescribeKeyPairs', 'KeyPairs', (k) => ({ Name: k.KeyName, ID: k.KeyPairId, Type: k.KeyType ?? '—' })),
  table('Elastic IP addresses', ['Address', 'ID', 'Instance'], 'ec2', 'DescribeAddresses', 'Addresses', (a) => ({ Address: a.PublicIp, ID: a.AllocationId, Instance: a.InstanceId || 'Not associated' })),
]

const ELB_EXTRA: Section[] = [
  table('Target groups', ['Name', 'Protocol', 'VPC'], 'elbv2', 'DescribeTargetGroups', 'TargetGroups', (g) => ({ Name: g.TargetGroupName, Protocol: `${g.Protocol}:${g.Port}`, VPC: g.VpcId })),
]

const ECS_EXTRA: Section[] = [
  {
    title: 'Services',
    columns: ['Name', 'Cluster', 'Running', 'Desired', 'Status'],
    empty: 'No services yet',
    load: async (call) => {
      const found: Row[] = []
      for (const cluster of await more.ecsClusters(call)) {
        const arns = (await call('ecs', 'ListServices', { cluster: cluster.value })).serviceArns ?? []
        if (!arns.length) continue
        for (const s of (await call('ecs', 'DescribeServices', { cluster: cluster.value, services: arns })).services ?? []) {
          found.push({ Name: s.serviceName, Cluster: cluster.value, Running: `${s.runningCount}`, Desired: `${s.desiredCount}`, Status: s.status })
        }
      }
      return found
    },
  },
  {
    title: 'Tasks',
    columns: ['ID', 'Cluster', 'Task definition', 'Status'],
    empty: 'No tasks running',
    load: async (call) => {
      const found: Row[] = []
      for (const cluster of await more.ecsClusters(call)) {
        const arns = (await call('ecs', 'ListTasks', { cluster: cluster.value })).taskArns ?? []
        if (!arns.length) continue
        for (const t of (await call('ecs', 'DescribeTasks', { cluster: cluster.value, tasks: arns })).tasks ?? []) {
          found.push({ ID: t.taskArn.split('/').pop(), Cluster: cluster.value, 'Task definition': t.taskDefinitionArn?.split('/').pop(), Status: t.lastStatus })
        }
      }
      return found
    },
  },
]

const QUERIES_PER_GROUP = 10
const ATHENA_EXTRA: Section[] = [
  {
    title: 'Recent queries',
    columns: ['SQL', 'Workgroup', 'State', 'Submitted'],
    empty: 'No queries yet',
    load: async (call) => {
      const found: Any[] = []
      for (const group of await more.workGroups(call)) {
        const ids: string[] = (await call('athena', 'ListQueryExecutions', { WorkGroup: group.value })).QueryExecutionIds ?? []
        for (const QueryExecutionId of ids.slice(0, QUERIES_PER_GROUP)) {
          found.push((await call('athena', 'GetQueryExecution', { QueryExecutionId })).QueryExecution)
        }
      }
      const submitted = (query: Any) => new Date(query.Status?.SubmissionDateTime ?? 0).getTime()
      return found
        .sort((a, b) => submitted(b) - submitted(a))
        .map((query) => ({
          SQL: query.Query,
          Workgroup: query.WorkGroup ?? '—',
          State: query.Status?.State,
          Submitted: query.Status?.SubmissionDateTime ? new Date(submitted(query)).toLocaleString() : '—',
        }))
    },
  },
]

const SAGEMAKER: Section[] = [
  table('Models', ['Name', 'ARN'], 'sagemaker', 'ListModels', 'Models', (m) => ({ Name: m.ModelName, ARN: m.ModelArn })),
]
const DSQL: Section[] = [
  {
    title: 'Clusters',
    columns: ['ID', 'Name', 'Status', 'Deletion protection'],
    empty: 'No clusters yet',
    load: async (call) => {
      const out = await call('dsql', 'ListClusters')
      return Promise.all(
        (out.clusters ?? []).map(async ({ identifier }: Any) => {
          const c = await call('dsql', 'GetCluster', { identifier })
          return { ID: identifier, Name: c.tags?.Name ?? '—', Status: c.status, 'Deletion protection': c.deletionProtectionEnabled ? 'On' : 'Off' }
        }),
      )
    },
  },
]
const PAYMENT_CRYPTOGRAPHY: Section[] = [
  table('Keys', ['Use', 'Algorithm', 'State', 'ARN'], 'payment-cryptography', 'ListKeys', 'Keys', (k) => ({
    Use: k.KeyAttributes?.KeyUsage,
    Algorithm: k.KeyAttributes?.KeyAlgorithm,
    State: k.KeyState,
    ARN: k.KeyArn,
  })),
]

/** Tables a service's own page doesn't have, shown below it. */
const EXTRA_TABLES: Record<string, Section[]> = { athena: ATHENA_EXTRA, ec2: EC2_NETWORK, ecs: ECS_EXTRA, elasticloadbalancing: ELB_EXTRA }

export function ExtraTables({ service }: { service: string }) {
  const sections = EXTRA_TABLES[service]
  return sections ? <ExplorerView sections={sections} /> : null
}

export const BudgetsView = () => <ExplorerView sections={BUDGETS} />
export const OrganizationsView = () => <ExplorerView sections={ORGANIZATIONS} />
export const ConfigView = () => <ExplorerView sections={CONFIG} />
export const SageMakerView = () => <ExplorerView sections={SAGEMAKER} />
export const DsqlView = () => <ExplorerView sections={DSQL} />
export const PaymentCryptographyView = () => <ExplorerView sections={PAYMENT_CRYPTOGRAPHY} />

/** Services that get a page from these views, shown in the side navigation too. */
export const EXTRA_SERVICES = ['budgets', 'config', 'dsql', 'organizations', 'payment-cryptography', 'sagemaker']
