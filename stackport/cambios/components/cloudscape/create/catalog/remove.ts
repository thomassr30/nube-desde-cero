// Nube desde cero: what each service page's "Delete" menu offers, by StackPort's service id.
// SQS, SNS, Secrets Manager and CloudWatch Logs already delete from their own pages.
import type { Call, DeleteAction, Option } from '../types'
import { sources as ec2 } from './ec2'
import { iamSources } from './iam'
import { more } from './more'
import { shared } from './services'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any
type Run = DeleteAction['run']

const one = (label: string, source: DeleteAction['source'], run: Run, warning?: string): DeleteAction => ({
  id: `delete-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
  label,
  source,
  run,
  warning,
})
/** The usual case: one call that takes the resource's identifier. */
const by =
  (service: string, operation: string, param: string, extra?: Record<string, unknown>): Run =>
  (value, call) =>
    call(service, operation, { [param]: value, ...extra })

/** Options whose value carries its parent too, as "parent|child". */
const pair = (parent: string, child: string) => `${parent}|${child}`
const unpair = (value: string): [string, string] => {
  const at = value.indexOf('|')
  return [value.slice(0, at), value.slice(at + 1)]
}
/** The children of every parent, as pairs. */
const nested =
  (parents: (call: Call) => Promise<Option[]>, children: (parent: Option, call: Call) => Promise<Option[]>) =>
  async (call: Call): Promise<Option[]> => {
    const found: Option[] = []
    for (const parent of await parents(call)) {
      for (const child of await children(parent, call)) {
        found.push({ value: pair(parent.value, child.value), label: child.label ?? child.value, description: parent.label ?? parent.value })
      }
    }
    return found
  }
const names = (values: string[] | undefined): Option[] => (values ?? []).map((value) => ({ value }))
const accountId = async (call: Call): Promise<string> => (await call('sts', 'GetCallerIdentity')).Account

// ------------------------------------------------------------------ EC2

const deleteInternetGateway: Run = async (id, call) => {
  const out = await call('ec2', 'DescribeInternetGateways', { InternetGatewayIds: [id] })
  for (const attachment of out.InternetGateways?.[0]?.Attachments ?? []) {
    await call('ec2', 'DetachInternetGateway', { InternetGatewayId: id, VpcId: attachment.VpcId })
  }
  return call('ec2', 'DeleteInternetGateway', { InternetGatewayId: id })
}
const deleteRouteTable: Run = async (id, call) => {
  const out = await call('ec2', 'DescribeRouteTables', { RouteTableIds: [id] })
  for (const association of out.RouteTables?.[0]?.Associations ?? []) {
    if (!association.Main) await call('ec2', 'DisassociateRouteTable', { AssociationId: association.RouteTableAssociationId })
  }
  return call('ec2', 'DeleteRouteTable', { RouteTableId: id })
}
const notDefault = (read: (call: Call) => Promise<Option[]>, skip: (option: Option) => boolean) => async (call: Call) =>
  (await read(call)).filter((option) => !skip(option))

const ec2Deletes: DeleteAction[] = [
  one(
    'Instance',
    notDefault(ec2.instances, (instance) => (instance.description ?? '').endsWith('shutting-down')),
    (id, call) => call('ec2', 'TerminateInstances', { InstanceIds: [id] }),
    'It is terminated and its disk is lost.',
  ),
  one('VPC', ec2.vpcs, by('ec2', 'DeleteVpc', 'VpcId'), 'Delete its subnets, gateways, route tables and security groups first.'),
  one('Subnet', ec2.subnets, by('ec2', 'DeleteSubnet', 'SubnetId')),
  one('Internet gateway', ec2.internetGateways, deleteInternetGateway, 'It is detached from its VPC first.'),
  one('Route table', ec2.routeTables, deleteRouteTable, 'Its subnets go back to the main route table.'),
  one(
    'Security group',
    notDefault(ec2.securityGroups, (group) => (group.label ?? '').startsWith('default (')),
    by('ec2', 'DeleteSecurityGroup', 'GroupId'),
  ),
  one('Volume', ec2.volumes, by('ec2', 'DeleteVolume', 'VolumeId'), 'Its data is lost.'),
  one('Snapshot', ec2.snapshots, by('ec2', 'DeleteSnapshot', 'SnapshotId')),
  one('Key pair', ec2.keyPairs, by('ec2', 'DeleteKeyPair', 'KeyName')),
  one('Elastic IP address', ec2.addresses, by('ec2', 'ReleaseAddress', 'AllocationId')),
  one('Launch template', ec2.launchTemplates, by('ec2', 'DeleteLaunchTemplate', 'LaunchTemplateName')),
  one('Auto Scaling group', ec2.autoScalingGroups, by('autoscaling', 'DeleteAutoScalingGroup', 'AutoScalingGroupName', { ForceDelete: true }), 'Its instances are terminated too.'),
]

// ------------------------------------------------------------------ IAM

const deleteUser: Run = async (UserName, call) => {
  for (const key of (await call('iam', 'ListAccessKeys', { UserName })).AccessKeyMetadata ?? []) {
    await call('iam', 'DeleteAccessKey', { UserName, AccessKeyId: key.AccessKeyId })
  }
  for (const policy of (await call('iam', 'ListAttachedUserPolicies', { UserName })).AttachedPolicies ?? []) {
    await call('iam', 'DetachUserPolicy', { UserName, PolicyArn: policy.PolicyArn })
  }
  for (const PolicyName of (await call('iam', 'ListUserPolicies', { UserName })).PolicyNames ?? []) {
    await call('iam', 'DeleteUserPolicy', { UserName, PolicyName })
  }
  for (const group of (await call('iam', 'ListGroupsForUser', { UserName })).Groups ?? []) {
    await call('iam', 'RemoveUserFromGroup', { UserName, GroupName: group.GroupName })
  }
  await call('iam', 'DeleteLoginProfile', { UserName }).catch(() => undefined) // most users have no password
  return call('iam', 'DeleteUser', { UserName })
}
const deleteGroup: Run = async (GroupName, call) => {
  for (const user of (await call('iam', 'GetGroup', { GroupName })).Users ?? []) {
    await call('iam', 'RemoveUserFromGroup', { GroupName, UserName: user.UserName })
  }
  for (const policy of (await call('iam', 'ListAttachedGroupPolicies', { GroupName })).AttachedPolicies ?? []) {
    await call('iam', 'DetachGroupPolicy', { GroupName, PolicyArn: policy.PolicyArn })
  }
  for (const PolicyName of (await call('iam', 'ListGroupPolicies', { GroupName })).PolicyNames ?? []) {
    await call('iam', 'DeleteGroupPolicy', { GroupName, PolicyName })
  }
  return call('iam', 'DeleteGroup', { GroupName })
}
const deleteRole: Run = async (RoleName, call) => {
  for (const policy of (await call('iam', 'ListAttachedRolePolicies', { RoleName })).AttachedPolicies ?? []) {
    await call('iam', 'DetachRolePolicy', { RoleName, PolicyArn: policy.PolicyArn })
  }
  for (const PolicyName of (await call('iam', 'ListRolePolicies', { RoleName })).PolicyNames ?? []) {
    await call('iam', 'DeleteRolePolicy', { RoleName, PolicyName })
  }
  for (const profile of (await call('iam', 'ListInstanceProfilesForRole', { RoleName })).InstanceProfiles ?? []) {
    await call('iam', 'RemoveRoleFromInstanceProfile', { RoleName, InstanceProfileName: profile.InstanceProfileName })
  }
  return call('iam', 'DeleteRole', { RoleName })
}
const accessKeys = nested(iamSources.users, async (user, call) =>
  ((await call('iam', 'ListAccessKeys', { UserName: user.value })).AccessKeyMetadata ?? []).map((key: Any) => ({ value: key.AccessKeyId, label: `${key.AccessKeyId} (${user.value})` })),
)

// ------------------------------------------------------------------ Everything else

const events = async (call: Call): Promise<Option[]> => ((await call('events', 'ListRules')).Rules ?? []).map((rule: Any) => ({ value: rule.Name, description: rule.Description }))
const deleteRule: Run = async (Rule, call) => {
  const ids = ((await call('events', 'ListTargetsByRule', { Rule })).Targets ?? []).map((target: Any) => target.Id)
  if (ids.length) await call('events', 'RemoveTargets', { Rule, Ids: ids })
  return call('events', 'DeleteRule', { Name: Rule })
}

const hostedZones = async (call: Call): Promise<Option[]> =>
  ((await call('route53', 'ListHostedZones')).HostedZones ?? []).map((zone: Any) => ({ value: zone.Id.replace('/hostedzone/', ''), label: zone.Name, description: zone.Id }))
const ownRecords = async (zone: string, call: Call): Promise<Any[]> =>
  ((await call('route53', 'ListResourceRecordSets', { HostedZoneId: zone })).ResourceRecordSets ?? []).filter((record: Any) => !['NS', 'SOA'].includes(record.Type))
const records = nested(hostedZones, async (zone, call) =>
  (await ownRecords(zone.value, call)).map((record: Any) => ({ value: `${record.Name}|${record.Type}`, label: `${record.Name} ${record.Type}` })),
)
const deleteRecord: Run = async (value, call) => {
  const [zone, key] = unpair(value)
  const record = (await ownRecords(zone, call)).find((r: Any) => `${r.Name}|${r.Type}` === key)
  return call('route53', 'ChangeResourceRecordSets', { HostedZoneId: zone, ChangeBatch: { Changes: [{ Action: 'DELETE', ResourceRecordSet: record }] } })
}

const deleteDistribution: Run = async (Id, call) => {
  const { DistributionConfig, ETag } = await call('cloudfront', 'GetDistributionConfig', { Id })
  let IfMatch = ETag
  if (DistributionConfig.Enabled) {
    const updated = await call('cloudfront', 'UpdateDistribution', { Id, IfMatch: ETag, DistributionConfig: { ...DistributionConfig, Enabled: false } })
    IfMatch = updated.ETag
  }
  return call('cloudfront', 'DeleteDistribution', { Id, IfMatch })
}

const deleteBucket: Run = async (Bucket, call) => {
  const out = await call('s3', 'ListObjectVersions', { Bucket, MaxKeys: 1 })
  if ((out.Versions ?? []).length || (out.DeleteMarkers ?? []).length) {
    throw new Error('The bucket still has objects or old versions. Open it and choose Empty bucket first.')
  }
  return call('s3', 'DeleteBucket', { Bucket })
}

const ecsServices = nested(more.ecsClusters, async (cluster, call) =>
  names((await call('ecs', 'ListServices', { cluster: cluster.value })).serviceArns).map((o) => ({ ...o, label: o.value.split('/').pop() })),
)
const ecsTasks = nested(more.ecsClusters, async (cluster, call) =>
  names((await call('ecs', 'ListTasks', { cluster: cluster.value })).taskArns).map((o) => ({ ...o, label: o.value.split('/').pop() })),
)

const deleteApplication: Run = async (ApplicationId, call) => {
  for (const env of (await call('appconfig', 'ListEnvironments', { ApplicationId })).Items ?? []) {
    await call('appconfig', 'DeleteEnvironment', { ApplicationId, EnvironmentId: env.Id })
  }
  for (const profile of (await call('appconfig', 'ListConfigurationProfiles', { ApplicationId })).Items ?? []) {
    const versions = await call('appconfig', 'ListHostedConfigurationVersions', { ApplicationId, ConfigurationProfileId: profile.Id })
    for (const version of versions.Items ?? []) {
      await call('appconfig', 'DeleteHostedConfigurationVersion', { ApplicationId, ConfigurationProfileId: profile.Id, VersionNumber: version.VersionNumber })
    }
    await call('appconfig', 'DeleteConfigurationProfile', { ApplicationId, ConfigurationProfileId: profile.Id })
  }
  return call('appconfig', 'DeleteApplication', { ApplicationId })
}

const deleteFileSystem: Run = async (FileSystemId, call) => {
  for (const target of (await call('efs', 'DescribeMountTargets', { FileSystemId })).MountTargets ?? []) {
    await call('efs', 'DeleteMountTarget', { MountTargetId: target.MountTargetId })
  }
  return call('efs', 'DeleteFileSystem', { FileSystemId })
}

const deleteSchedule: Run = (value, call) => {
  const at = value.indexOf('/')
  return call('scheduler', 'DeleteSchedule', { GroupName: value.slice(0, at), Name: value.slice(at + 1) })
}

const deleteWebAcl: Run = async (Id, call) => {
  const listed = ((await call('wafv2', 'ListWebACLs', { Scope: 'REGIONAL' })).WebACLs ?? []).find((acl: Any) => acl.Id === Id)
  const { LockToken } = await call('wafv2', 'GetWebACL', { Id, Name: listed.Name, Scope: 'REGIONAL' })
  return call('wafv2', 'DeleteWebACL', { Id, Name: listed.Name, Scope: 'REGIONAL', LockToken })
}

const units = async (call: Call): Promise<Option[]> => {
  const found: Option[] = []
  const walk = async (parent: string): Promise<void> => {
    for (const unit of (await call('organizations', 'ListOrganizationalUnitsForParent', { ParentId: parent })).OrganizationalUnits ?? []) {
      found.push({ value: unit.Id, label: unit.Name, description: unit.Id })
      await walk(unit.Id)
    }
  }
  for (const root of (await call('organizations', 'ListRoots')).Roots ?? []) await walk(root.Id)
  return found
}

/** The customer's own keys that aren't waiting to be deleted already, by alias when they have one. */
const customerKeys = async (call: Call): Promise<Option[]> => {
  const aliases = new Map<string, string>(((await call('kms', 'ListAliases')).Aliases ?? []).map((a: Any) => [a.TargetKeyId, a.AliasName]))
  const found: Option[] = []
  for (const key of (await call('kms', 'ListKeys')).Keys ?? []) {
    const meta = (await call('kms', 'DescribeKey', { KeyId: key.KeyId })).KeyMetadata ?? {}
    if (meta.KeyManager === 'CUSTOMER' && meta.KeyState !== 'PendingDeletion') {
      found.push({ value: key.KeyId, label: aliases.get(key.KeyId) ?? key.KeyId, description: meta.Description || key.KeyId })
    }
  }
  return found
}

const listOf =
  (service: string, operation: string, key: string, read: (item: Any) => Option, params?: Record<string, unknown>) =>
  async (call: Call): Promise<Option[]> =>
    ((await call(service, operation, params))[key] ?? []).map(read)

export const DELETE_ACTIONS: Record<string, DeleteAction[]> = {
  acm: [one('Certificate', more.certificates, by('acm', 'DeleteCertificate', 'CertificateArn'))],
  apigateway: [
    one('HTTP API', more.httpApis, by('apigatewayv2', 'DeleteApi', 'ApiId')),
    one('REST API', more.restApis, by('apigateway', 'DeleteRestApi', 'restApiId')),
  ],
  appconfig: [one('Application', more.applications, deleteApplication, 'Its environments and configurations are deleted too.')],
  appsync: [one('GraphQL API', more.graphqlApis, by('appsync', 'DeleteGraphqlApi', 'apiId'))],
  athena: [
    one(
      'Workgroup',
      notDefault(more.workGroups, (group) => group.value === 'primary'),
      by('athena', 'DeleteWorkGroup', 'WorkGroup', { RecursiveDeleteOption: true }),
      'Its saved queries and its history are deleted too. The results stay in S3.',
    ),
  ],
  batch: [
    one('Job definition', more.jobDefinitions, by('batch', 'DeregisterJobDefinition', 'jobDefinition')),
    one('Job queue', more.jobQueues, async (jobQueue, call) => {
      await call('batch', 'UpdateJobQueue', { jobQueue, state: 'DISABLED' })
      return call('batch', 'DeleteJobQueue', { jobQueue })
    }),
    one(
      'Compute environment',
      more.computeEnvironments,
      async (computeEnvironment, call) => {
        await call('batch', 'UpdateComputeEnvironment', { computeEnvironment, state: 'DISABLED' })
        return call('batch', 'DeleteComputeEnvironment', { computeEnvironment })
      },
      'Delete its job queues first.',
    ),
  ],
  budgets: [
    one(
      'Budget',
      async (call) => ((await call('budgets', 'DescribeBudgets', { AccountId: await accountId(call) })).Budgets ?? []).map((b: Any) => ({ value: b.BudgetName })),
      async (BudgetName, call) => call('budgets', 'DeleteBudget', { AccountId: await accountId(call), BudgetName }),
    ),
  ],
  cloudformation: [
    one(
      'Stack',
      listOf('cloudformation', 'DescribeStacks', 'Stacks', (s) => ({ value: s.StackName, description: s.StackStatus })),
      by('cloudformation', 'DeleteStack', 'StackName'),
      'Every resource it created is deleted too.',
    ),
  ],
  cloudfront: [one('Distribution', more.distributions, deleteDistribution, 'It is disabled first.')],
  cloudtrail: [one('Trail', listOf('cloudtrail', 'DescribeTrails', 'trailList', (t) => ({ value: t.Name, description: t.S3BucketName })), by('cloudtrail', 'DeleteTrail', 'Name'))],
  codebuild: [one('Build project', more.buildProjects, by('codebuild', 'DeleteProject', 'name'))],
  codedeploy: [one('Application', more.deployApplications, by('codedeploy', 'DeleteApplication', 'applicationName'), 'Its deployment groups are deleted too.')],
  codepipeline: [one('Pipeline', more.pipelines, by('codepipeline', 'DeletePipeline', 'name'))],
  'cognito-identity': [one('Identity pool', more.identityPools, by('cognito-identity', 'DeleteIdentityPool', 'IdentityPoolId'))],
  'cognito-idp': [
    one('User pool', more.userPools, by('cognito-idp', 'DeleteUserPool', 'UserPoolId'), 'Its users, groups and app clients are deleted too.'),
    one(
      'User',
      nested(more.userPools, async (pool, call) => ((await call('cognito-idp', 'ListUsers', { UserPoolId: pool.value })).Users ?? []).map((u: Any) => ({ value: u.Username }))),
      (value, call) => {
        const [UserPoolId, Username] = unpair(value)
        return call('cognito-idp', 'AdminDeleteUser', { UserPoolId, Username })
      },
    ),
  ],
  config: [
    one(
      'Rule',
      listOf('config', 'DescribeConfigRules', 'ConfigRules', (r) => ({ value: r.ConfigRuleName, description: r.Source?.SourceIdentifier })),
      by('config', 'DeleteConfigRule', 'ConfigRuleName'),
    ),
    one(
      'Recorder',
      listOf('config', 'DescribeConfigurationRecorders', 'ConfigurationRecorders', (r) => ({ value: r.name })),
      async (ConfigurationRecorderName, call) => {
        await call('config', 'StopConfigurationRecorder', { ConfigurationRecorderName })
        for (const channel of (await call('config', 'DescribeDeliveryChannels')).DeliveryChannels ?? []) {
          await call('config', 'DeleteDeliveryChannel', { DeliveryChannelName: channel.name })
        }
        return call('config', 'DeleteConfigurationRecorder', { ConfigurationRecorderName })
      },
      'Recording stops and its delivery channel is deleted too.',
    ),
  ],
  dsql: [one('Cluster', async (call) => ((await call('dsql', 'ListClusters')).clusters ?? []).map((c: Any) => ({ value: c.identifier })), by('dsql', 'DeleteCluster', 'identifier'), 'Its data is lost.')],
  dynamodb: [one('Table', async (call) => names((await call('dynamodb', 'ListTables')).TableNames), by('dynamodb', 'DeleteTable', 'TableName'), 'All its items are lost.')],
  ec2: ec2Deletes,
  ecr: [one('Repository', more.repositories, by('ecr', 'DeleteRepository', 'repositoryName', { force: true }), 'Its images are deleted too.')],
  ecs: [
    one(
      'Service',
      ecsServices,
      (value, call) => {
        const [cluster, service] = unpair(value)
        return call('ecs', 'DeleteService', { cluster, service, force: true })
      },
      'Its tasks stop.',
    ),
    one('Task', ecsTasks, (value, call) => {
      const [cluster, task] = unpair(value)
      return call('ecs', 'StopTask', { cluster, task })
    }),
    one('Task definition', more.taskDefinitions, by('ecs', 'DeregisterTaskDefinition', 'taskDefinition')),
    one('Cluster', more.ecsClusters, by('ecs', 'DeleteCluster', 'cluster'), 'Delete its services first.'),
  ],
  eks: [one('Cluster', more.eksClusters, by('eks', 'DeleteCluster', 'name'))],
  elasticache: [one('Cache', more.cacheClusters, by('elasticache', 'DeleteCacheCluster', 'CacheClusterId'))],
  elasticfilesystem: [one('File system', more.fileSystems, deleteFileSystem, 'Its files and mount targets are lost.')],
  elasticloadbalancing: [
    one(
      'Load balancer',
      listOf('elbv2', 'DescribeLoadBalancers', 'LoadBalancers', (lb) => ({ value: lb.LoadBalancerArn, label: lb.LoadBalancerName, description: lb.Type })),
      by('elbv2', 'DeleteLoadBalancer', 'LoadBalancerArn'),
    ),
    one('Target group', ec2.targetGroups, by('elbv2', 'DeleteTargetGroup', 'TargetGroupArn')),
  ],
  elasticmapreduce: [one('Cluster', more.emrClusters, (id, call) => call('emr', 'TerminateJobFlows', { JobFlowIds: [id] }))],
  es: [one('Domain', more.searchDomains, by('opensearch', 'DeleteDomain', 'DomainName'), 'Its data is lost.')],
  events: [one('Rule', events, deleteRule, 'Its targets are removed too.')],
  firehose: [one('Stream', more.deliveryStreams, by('firehose', 'DeleteDeliveryStream', 'DeliveryStreamName'))],
  glue: [
    one('Crawler', more.crawlers, by('glue', 'DeleteCrawler', 'Name')),
    one('Database', more.glueDatabases, by('glue', 'DeleteDatabase', 'Name'), 'Its tables are deleted too.'),
  ],
  iam: [
    one('User', iamSources.users, deleteUser, 'Its access keys and permissions are deleted too.'),
    one('Access key', accessKeys, (value, call) => {
      const [UserName, AccessKeyId] = unpair(value)
      return call('iam', 'DeleteAccessKey', { UserName, AccessKeyId })
    }, 'Whatever uses it stops working.'),
    one('Group', iamSources.groups, deleteGroup, 'Its users lose the permissions it gave them.'),
    one('Role', iamSources.roles, deleteRole, 'Whatever uses it stops working.'),
    one(
      'Policy',
      listOf('iam', 'ListPolicies', 'Policies', (p) => ({ value: p.Arn, label: p.PolicyName, description: `Attached to ${p.AttachmentCount ?? 0}` }), { Scope: 'Local' }),
      by('iam', 'DeletePolicy', 'PolicyArn'),
      'Detach it first from its users, groups and roles.',
    ),
  ],
  kafka: [one('Cluster', more.kafkaClusters, by('kafka', 'DeleteCluster', 'ClusterArn'))],
  kinesis: [one('Data stream', more.streams, by('kinesis', 'DeleteStream', 'StreamName', { EnforceConsumerDeletion: true }))],
  kms: [
    one(
      'Key',
      customerKeys,
      by('kms', 'ScheduleKeyDeletion', 'KeyId', { PendingWindowInDays: 7 }),
      'AWS waits 7 days before deleting it. After that, what it encrypted can’t be read again.',
    ),
  ],
  lambda: [
    one('Function', shared.functions, by('lambda', 'DeleteFunction', 'FunctionName')),
    one(
      'Trigger',
      listOf('lambda', 'ListEventSourceMappings', 'EventSourceMappings', (m) => ({ value: m.UUID, label: `${m.EventSourceArn?.split(':').pop()} → ${m.FunctionArn?.split(':').pop()}` })),
      by('lambda', 'DeleteEventSourceMapping', 'UUID'),
    ),
  ],
  monitoring: [
    one('Alarm', listOf('cloudwatch', 'DescribeAlarms', 'MetricAlarms', (a) => ({ value: a.AlarmName, description: a.StateValue })), (name, call) => call('cloudwatch', 'DeleteAlarms', { AlarmNames: [name] })),
    one('Dashboard', listOf('cloudwatch', 'ListDashboards', 'DashboardEntries', (d) => ({ value: d.DashboardName })), (name, call) => call('cloudwatch', 'DeleteDashboards', { DashboardNames: [name] })),
  ],
  organizations: [
    one('Organizational unit', units, by('organizations', 'DeleteOrganizationalUnit', 'OrganizationalUnitId'), 'It has to be empty.'),
    one(
      'Organization',
      async (call) => {
        // Outside an organization this call fails, and there is nothing to delete.
        const org = await call('organizations', 'DescribeOrganization').catch(() => ({}))
        return org.Organization ? [{ value: org.Organization.Id }] : []
      },
      (_id, call) => call('organizations', 'DeleteOrganization'),
      'Delete its organizational units first.',
    ),
  ],
  'payment-cryptography': [
    one(
      'Key',
      async (call) =>
        ((await call('payment-cryptography', 'ListKeys')).Keys ?? [])
          .filter((k: Any) => !(k.KeyState ?? '').startsWith('DELETE'))
          .map((k: Any) => ({ value: k.KeyArn, label: k.KeyAttributes?.KeyUsage, description: k.KeyArn })),
      by('payment-cryptography', 'DeleteKey', 'KeyIdentifier', { DeleteKeyInDays: 7 }),
      'AWS waits 7 days before deleting it.',
    ),
  ],
  pipes: [one('Pipe', more.pipes, by('pipes', 'DeletePipe', 'Name'))],
  rds: [
    one(
      'Database',
      listOf('rds', 'DescribeDBInstances', 'DBInstances', (d) => ({ value: d.DBInstanceIdentifier, description: `${d.Engine} · ${d.DBInstanceStatus}` })),
      by('rds', 'DeleteDBInstance', 'DBInstanceIdentifier', { SkipFinalSnapshot: true }),
      'Its data is lost: no final snapshot is taken.',
    ),
    one('Snapshot', listOf('rds', 'DescribeDBSnapshots', 'DBSnapshots', (s) => ({ value: s.DBSnapshotIdentifier, description: s.DBInstanceIdentifier })), by('rds', 'DeleteDBSnapshot', 'DBSnapshotIdentifier')),
  ],
  route53: [
    one('Record', records, deleteRecord),
    one('Hosted zone', hostedZones, by('route53', 'DeleteHostedZone', 'Id'), 'Delete its records first.'),
  ],
  s3: [one('Bucket', shared.buckets, deleteBucket, 'The bucket has to be empty.')],
  sagemaker: [one('Model', listOf('sagemaker', 'ListModels', 'Models', (m) => ({ value: m.ModelName })), by('sagemaker', 'DeleteModel', 'ModelName'))],
  scheduler: [
    one('Schedule', more.schedules, deleteSchedule),
    one(
      'Schedule group',
      notDefault(more.scheduleGroups, (group) => group.value === 'default'),
      by('scheduler', 'DeleteScheduleGroup', 'Name'),
      'Its schedules are deleted too.',
    ),
  ],
  servicediscovery: [
    one('Service', more.discoveryServices, by('servicediscovery', 'DeleteService', 'Id')),
    one('Namespace', more.namespaces, by('servicediscovery', 'DeleteNamespace', 'Id'), 'Delete its services first.'),
  ],
  ses: [
    one('Identity', more.identities, by('ses', 'DeleteIdentity', 'Identity')),
    one('Template', listOf('ses', 'ListTemplates', 'TemplatesMetadata', (t) => ({ value: t.Name })), by('ses', 'DeleteTemplate', 'TemplateName')),
    one('Configuration set', listOf('ses', 'ListConfigurationSets', 'ConfigurationSets', (c) => ({ value: c.Name })), by('ses', 'DeleteConfigurationSet', 'ConfigurationSetName')),
  ],
  ssm: [one('Parameter', listOf('ssm', 'DescribeParameters', 'Parameters', (p) => ({ value: p.Name, description: p.Type })), by('ssm', 'DeleteParameter', 'Name'))],
  stepfunctions: [
    one('State machine', listOf('stepfunctions', 'ListStateMachines', 'stateMachines', (m) => ({ value: m.stateMachineArn, label: m.name })), by('stepfunctions', 'DeleteStateMachine', 'stateMachineArn')),
  ],
  verifiedpermissions: [one('Policy store', more.policyStores, by('verifiedpermissions', 'DeletePolicyStore', 'policyStoreId'), 'Its policies are deleted too.')],
  wafv2: [one('Web ACL', more.webAcls, deleteWebAcl)],
}
