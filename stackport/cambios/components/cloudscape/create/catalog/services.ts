// Nube desde cero: forms for storage, databases, Lambda, networking, integration,
// monitoring and governance services.
import type { Call, CreateAction, Option, Values } from '../types'
import { clean, list, num, parseJson, tagsOf, text } from '../types'
import { toBase64, zipFiles } from '../zip'
import { sources as ec2Sources } from './ec2'
import { iamSources } from './iam'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any

const utf8 = (value: string) => toBase64(new TextEncoder().encode(value))
const accountId = async (call: Call): Promise<string> => (await call('sts', 'GetCallerIdentity')).Account

export const shared = {
  buckets: async (call: Call): Promise<Option[]> => {
    const out = await call('s3', 'ListBuckets')
    return (out.Buckets ?? []).map((bucket: Any) => ({ value: bucket.Name }))
  },
  queueArns: async (call: Call): Promise<Option[]> => {
    const out = await call('sqs', 'ListQueues')
    const urls: string[] = out.QueueUrls ?? []
    return Promise.all(
      urls.map(async (url) => {
        const attrs = await call('sqs', 'GetQueueAttributes', { QueueUrl: url, AttributeNames: ['QueueArn'] })
        const arn = attrs.Attributes?.QueueArn ?? url
        return { value: arn, label: url.split('/').pop(), description: arn }
      }),
    )
  },
  topicArns: async (call: Call): Promise<Option[]> => {
    const out = await call('sns', 'ListTopics')
    return (out.Topics ?? []).map((topic: Any) => ({ value: topic.TopicArn, label: topic.TopicArn.split(':').pop(), description: topic.TopicArn }))
  },
  functions: async (call: Call): Promise<Option[]> => {
    const out = await call('lambda', 'ListFunctions')
    return (out.Functions ?? []).map((fn: Any) => ({ value: fn.FunctionName, description: fn.Runtime }))
  },
  functionArns: async (call: Call): Promise<Option[]> => {
    const out = await call('lambda', 'ListFunctions')
    return (out.Functions ?? []).map((fn: Any) => ({ value: fn.FunctionArn, label: fn.FunctionName, description: fn.FunctionArn }))
  },
}

// ------------------------------------------------------------------ S3

const STORAGE_CLASSES: Option[] = ['STANDARD', 'STANDARD_IA', 'ONEZONE_IA', 'INTELLIGENT_TIERING', 'GLACIER_IR', 'GLACIER', 'DEEP_ARCHIVE'].map(
  (value) => ({ value }),
)

export const s3Actions: CreateAction[] = [
  {
    id: 'put-text-object',
    label: 'Create text object',
    description: 'Writes a text file into a bucket, in the storage class you choose.',
    fields: [
      { name: 'bucket', label: 'Bucket', type: 'select', source: shared.buckets },
      { name: 'key', label: 'Key', placeholder: 'folder/file.txt' },
      { name: 'content', label: 'Content', type: 'textarea', rows: 6 },
      { name: 'storageClass', label: 'Storage class', type: 'select', options: STORAGE_CLASSES, default: 'STANDARD' },
    ],
    run: (v, call) =>
      call('s3', 'PutObject', {
        Bucket: text(v, 'bucket'),
        Key: text(v, 'key'),
        Body: { $base64: utf8(typeof v.content === 'string' ? v.content : '') },
        ContentType: 'text/plain; charset=utf-8',
        StorageClass: text(v, 'storageClass'),
      }),
    result: (_out, v) => `${text(v, 'key')} saved in ${text(v, 'bucket')}`,
  },
  {
    id: 'default-encryption',
    label: 'Set default encryption',
    other: true,
    description: 'How S3 encrypts every new object in the bucket.',
    fields: [
      { name: 'bucket', label: 'Bucket', type: 'select', source: shared.buckets },
      {
        name: 'algorithm',
        label: 'Encryption',
        type: 'select',
        options: [
          { value: 'AES256', label: 'S3 managed keys (SSE-S3)' },
          { value: 'aws:kms', label: 'KMS key (SSE-KMS)' },
        ],
        default: 'aws:kms',
      },
      { name: 'key', label: 'KMS key', type: 'select', source: iamSources.keys, showIf: (v) => v.algorithm === 'aws:kms' },
    ],
    run: (v, call) =>
      call('s3', 'PutBucketEncryption', {
        Bucket: text(v, 'bucket'),
        ServerSideEncryptionConfiguration: {
          Rules: [
            {
              ApplyServerSideEncryptionByDefault: clean({
                SSEAlgorithm: text(v, 'algorithm'),
                KMSMasterKeyID: v.algorithm === 'aws:kms' ? text(v, 'key') : undefined,
              }),
            },
          ],
        },
      }),
    result: () => 'Default encryption saved',
  },
  {
    id: 'block-public-access',
    label: 'Block public access',
    other: true,
    fields: [
      { name: 'bucket', label: 'Bucket', type: 'select', source: shared.buckets },
      { name: 'acls', label: 'Block public ACLs', type: 'checkbox', default: true },
      { name: 'ignore', label: 'Ignore public ACLs', type: 'checkbox', default: true },
      { name: 'policy', label: 'Block public bucket policies', type: 'checkbox', default: true },
      { name: 'restrict', label: 'Restrict public buckets', type: 'checkbox', default: true },
    ],
    run: (v, call) =>
      call('s3', 'PutPublicAccessBlock', {
        Bucket: text(v, 'bucket'),
        PublicAccessBlockConfiguration: {
          BlockPublicAcls: v.acls === true,
          IgnorePublicAcls: v.ignore === true,
          BlockPublicPolicy: v.policy === true,
          RestrictPublicBuckets: v.restrict === true,
        },
      }),
    result: () => 'Public access settings saved',
  },
  {
    id: 'lifecycle-rule',
    label: 'Add lifecycle rule',
    other: true,
    description: 'Moves objects to a cheaper class and deletes them after a while. A rule with the same ID is replaced.',
    fields: [
      { name: 'bucket', label: 'Bucket', type: 'select', source: shared.buckets },
      { name: 'id', label: 'Rule ID' },
      { name: 'prefix', label: 'Only keys starting with', optional: true, placeholder: 'logs/' },
      { name: 'transitionDays', label: 'Move after (days)', type: 'number', optional: true },
      { name: 'transitionClass', label: 'Move to', type: 'select', options: STORAGE_CLASSES.slice(1), default: 'GLACIER', showIf: (v) => text(v, 'transitionDays') !== '' },
      { name: 'expirationDays', label: 'Delete after (days)', type: 'number', optional: true },
    ],
    run: async (v, call) => {
      let rules: Any[] = []
      try {
        rules = (await call('s3', 'GetBucketLifecycleConfiguration', { Bucket: text(v, 'bucket') })).Rules ?? []
      } catch {
        rules = []
      }
      const rule = clean({
        ID: text(v, 'id'),
        Status: 'Enabled',
        Filter: { Prefix: text(v, 'prefix') },
        Transitions: num(v, 'transitionDays') !== undefined ? [{ Days: num(v, 'transitionDays'), StorageClass: text(v, 'transitionClass') }] : undefined,
        Expiration: num(v, 'expirationDays') !== undefined ? { Days: num(v, 'expirationDays') } : undefined,
      })
      return call('s3', 'PutBucketLifecycleConfiguration', {
        Bucket: text(v, 'bucket'),
        LifecycleConfiguration: { Rules: [...rules.filter((r) => r.ID !== text(v, 'id')), rule] },
      })
    },
    result: () => 'Lifecycle rule saved',
  },
  {
    id: 'bucket-policy',
    label: 'Set bucket policy',
    other: true,
    fields: [
      { name: 'bucket', label: 'Bucket', type: 'select', source: shared.buckets },
      { name: 'policy', label: 'Bucket policy', type: 'textarea', rows: 12 },
    ],
    run: (v, call) =>
      call('s3', 'PutBucketPolicy', { Bucket: text(v, 'bucket'), Policy: JSON.stringify(parseJson(text(v, 'policy'), 'The bucket policy')) }),
    result: () => 'Bucket policy saved',
  },
  {
    id: 'bucket-tags',
    label: 'Set bucket tags',
    other: true,
    description: 'Replaces the bucket’s tags with these.',
    fields: [
      { name: 'bucket', label: 'Bucket', type: 'select', source: shared.buckets },
      { name: 'tags', label: 'Tags', type: 'tags' },
    ],
    run: (v, call) => call('s3', 'PutBucketTagging', { Bucket: text(v, 'bucket'), Tagging: { TagSet: tagsOf(v, 'tags') } }),
    result: () => 'Tags saved',
  },
]

// ------------------------------------------------------------------ Lambda

const RUNTIMES: Option[] = ['python3.12', 'python3.13', 'nodejs20.x', 'nodejs22.x'].map((value) => ({ value }))
const PY_CODE = `def handler(event, context):
    return {"statusCode": 200, "body": "hello"}
`
const NODE_CODE = `exports.handler = async (event) => {
  return { statusCode: 200, body: "hello" };
};
`

function codeFile(values: Values): string {
  const handler = text(values, 'handler')
  const module = handler.includes('.') ? handler.slice(0, handler.lastIndexOf('.')) : handler
  return `${module}.${text(values, 'runtime').startsWith('python') ? 'py' : 'js'}`
}

export const lambdaActions: CreateAction[] = [
  {
    id: 'create-function',
    label: 'Create function',
    description: 'The code goes into a ZIP file named after the handler: handler "app.handler" saves the code as app.py.',
    fields: [
      { name: 'name', label: 'Function name' },
      { name: 'runtime', label: 'Runtime', type: 'select', options: RUNTIMES, default: 'python3.12' },
      { name: 'handler', label: 'Handler', default: 'lambda_function.handler', description: 'file.function' },
      { name: 'role', label: 'Execution role', type: 'select', source: iamSources.roleArns },
      { name: 'code', label: 'Code', type: 'textarea', rows: 14, default: PY_CODE },
      { name: 'timeout', label: 'Timeout (seconds)', type: 'number', optional: true },
      { name: 'memory', label: 'Memory (MB)', type: 'number', optional: true },
      { name: 'env', label: 'Environment variables', type: 'tags', optional: true, placeholder: 'NAME=value, one per line' },
    ],
    run: async (v, call) => {
      const code = typeof v.code === 'string' && v.code.trim() ? v.code : text(v, 'runtime').startsWith('python') ? PY_CODE : NODE_CODE
      const zip = zipFiles({ [codeFile(v)]: code })
      return call(
        'lambda',
        'CreateFunction',
        clean({
          FunctionName: text(v, 'name'),
          Runtime: text(v, 'runtime'),
          Handler: text(v, 'handler'),
          Role: text(v, 'role'),
          Code: { ZipFile: { $base64: toBase64(zip) } },
          Timeout: num(v, 'timeout'),
          MemorySize: num(v, 'memory'),
          Environment: tagsOf(v, 'env').length
            ? { Variables: Object.fromEntries(tagsOf(v, 'env').map((tag) => [tag.Key, tag.Value])) }
            : undefined,
        }),
      )
    },
    result: (out) => `Function ${out.FunctionName ?? ''} created`,
  },
  {
    id: 'sqs-trigger',
    label: 'Add SQS trigger',
    other: true,
    description: 'Lambda reads the queue and calls the function with each batch of messages.',
    fields: [
      { name: 'function', label: 'Function', type: 'select', source: shared.functions },
      { name: 'queue', label: 'Queue', type: 'select', source: shared.queueArns },
      { name: 'batch', label: 'Batch size', type: 'number', default: '10' },
    ],
    run: (v, call) =>
      call('lambda', 'CreateEventSourceMapping', { FunctionName: text(v, 'function'), EventSourceArn: text(v, 'queue'), BatchSize: num(v, 'batch') }),
    result: () => 'Trigger added',
  },
]

// ------------------------------------------------------------------ Databases and secrets

const ENGINES: Option[] = [
  { value: 'postgres', label: 'PostgreSQL' },
  { value: 'mysql', label: 'MySQL' },
  { value: 'mariadb', label: 'MariaDB' },
]

export const rdsActions: CreateAction[] = [
  {
    id: 'create-db-instance',
    label: 'Create database',
    fields: [
      { name: 'id', label: 'DB instance identifier' },
      { name: 'engine', label: 'Engine', type: 'select', options: ENGINES, default: 'postgres' },
      { name: 'class', label: 'Instance class', type: 'select', options: ['db.t3.micro', 'db.t3.small', 'db.t4g.micro', 'db.m5.large'].map((value) => ({ value })), default: 'db.t3.micro' },
      { name: 'storage', label: 'Allocated storage (GiB)', type: 'number', default: '20' },
      { name: 'user', label: 'Master username' },
      { name: 'password', label: 'Master password', type: 'password' },
      { name: 'database', label: 'Initial database name', optional: true },
      { name: 'multiAz', label: 'Multi-AZ deployment (a standby copy in another zone)', type: 'checkbox' },
    ],
    run: (v, call) =>
      call(
        'rds',
        'CreateDBInstance',
        clean({
          DBInstanceIdentifier: text(v, 'id'),
          Engine: text(v, 'engine'),
          DBInstanceClass: text(v, 'class'),
          AllocatedStorage: num(v, 'storage'),
          MasterUsername: text(v, 'user'),
          MasterUserPassword: typeof v.password === 'string' ? v.password : '',
          DBName: text(v, 'database'),
          MultiAZ: v.multiAz === true,
        }),
      ),
    result: (out) => `Database ${out.DBInstance?.DBInstanceIdentifier ?? ''} is being created`,
  },
]

export const secretsActions: CreateAction[] = [
  {
    id: 'random-password',
    label: 'Generate a password',
    other: true,
    description: 'Secrets Manager makes up a random password. Copy it to use it.',
    fields: [
      { name: 'length', label: 'Length', type: 'number', default: '20' },
      { name: 'noPunctuation', label: 'Leave out punctuation', type: 'checkbox', default: true },
    ],
    run: (v, call) =>
      call('secretsmanager', 'GetRandomPassword', { PasswordLength: num(v, 'length'), ExcludePunctuation: v.noPunctuation === true }),
    result: (out) => ({ message: 'Password generated', items: [{ label: 'Password', value: out.RandomPassword ?? '', secret: true }] }),
  },
]

// ------------------------------------------------------------------ Load balancing and DNS

const elbSources = {
  loadBalancers: async (call: Call): Promise<Option[]> => {
    const out = await call('elbv2', 'DescribeLoadBalancers')
    return (out.LoadBalancers ?? []).map((lb: Any) => ({ value: lb.LoadBalancerArn, label: lb.LoadBalancerName, description: lb.Type }))
  },
  defaultSubnets: async (call: Call): Promise<Option[]> => ec2Sources.subnets(call),
}

export const elbActions: CreateAction[] = [
  {
    id: 'create-target-group',
    label: 'Create target group',
    description: 'The instances a load balancer sends traffic to.',
    fields: [
      { name: 'name', label: 'Target group name' },
      { name: 'protocol', label: 'Protocol', type: 'select', options: [{ value: 'HTTP' }, { value: 'HTTPS' }, { value: 'TCP' }], default: 'HTTP' },
      { name: 'port', label: 'Port', type: 'number', default: '80' },
      { name: 'vpc', label: 'VPC', type: 'select', source: ec2Sources.vpcs },
    ],
    run: (v, call) =>
      call('elbv2', 'CreateTargetGroup', { Name: text(v, 'name'), Protocol: text(v, 'protocol'), Port: num(v, 'port'), VpcId: text(v, 'vpc'), TargetType: 'instance' }),
    result: (out) => `Target group ${out.TargetGroups?.[0]?.TargetGroupName ?? ''} created`,
  },
  {
    id: 'create-load-balancer',
    label: 'Create Application Load Balancer',
    description: 'Spreads HTTP traffic across a target group. Choose subnets in at least two zones.',
    fields: [
      { name: 'name', label: 'Load balancer name' },
      { name: 'subnets', label: 'Subnets', type: 'multiselect', source: elbSources.defaultSubnets },
      { name: 'groups', label: 'Security groups', type: 'multiselect', source: ec2Sources.securityGroups, optional: true },
      { name: 'targetGroup', label: 'Forward HTTP :80 to target group', type: 'select', source: ec2Sources.targetGroups, optional: true },
    ],
    run: async (v, call) => {
      const out = await call(
        'elbv2',
        'CreateLoadBalancer',
        clean({ Name: text(v, 'name'), Subnets: list(v, 'subnets'), SecurityGroups: list(v, 'groups'), Type: 'application', Scheme: 'internet-facing' }),
      )
      if (text(v, 'targetGroup')) {
        await call('elbv2', 'CreateListener', {
          LoadBalancerArn: out.LoadBalancers[0].LoadBalancerArn,
          Protocol: 'HTTP',
          Port: 80,
          DefaultActions: [{ Type: 'forward', TargetGroupArn: text(v, 'targetGroup') }],
        })
      }
      return out
    },
    result: (out) => ({
      message: `Load balancer ${out.LoadBalancers?.[0]?.LoadBalancerName ?? ''} created`,
      items: [{ label: 'DNS name', value: out.LoadBalancers?.[0]?.DNSName ?? '' }],
    }),
  },
  {
    id: 'delete-load-balancer',
    label: 'Delete load balancer',
    other: true,
    submit: 'Delete',
    fields: [{ name: 'lb', label: 'Load balancer', type: 'select', source: elbSources.loadBalancers }],
    run: (v, call) => call('elbv2', 'DeleteLoadBalancer', { LoadBalancerArn: text(v, 'lb') }),
    result: () => 'Load balancer deleted',
  },
  {
    id: 'delete-target-group',
    label: 'Delete target group',
    other: true,
    submit: 'Delete',
    fields: [{ name: 'tg', label: 'Target group', type: 'select', source: ec2Sources.targetGroups }],
    run: (v, call) => call('elbv2', 'DeleteTargetGroup', { TargetGroupArn: text(v, 'tg') }),
    result: () => 'Target group deleted',
  },
]

const zones = async (call: Call): Promise<Option[]> => {
  const out = await call('route53', 'ListHostedZones')
  return (out.HostedZones ?? []).map((zone: Any) => ({ value: zone.Id.replace('/hostedzone/', ''), label: zone.Name, description: zone.Id }))
}

export const route53Actions: CreateAction[] = [
  {
    id: 'create-hosted-zone',
    label: 'Create hosted zone',
    description: 'Holds the DNS records of a domain.',
    fields: [
      { name: 'domain', label: 'Domain name', placeholder: 'example.com' },
      { name: 'comment', label: 'Description', optional: true },
    ],
    run: (v, call) =>
      call('route53', 'CreateHostedZone', clean({ Name: text(v, 'domain'), CallerReference: `${Date.now()}`, HostedZoneConfig: text(v, 'comment') ? { Comment: text(v, 'comment') } : undefined })),
    result: (out) => `Hosted zone ${out.HostedZone?.Name ?? ''} created`,
  },
  {
    id: 'create-record',
    label: 'Create record',
    fields: [
      { name: 'zone', label: 'Hosted zone', type: 'select', source: zones },
      { name: 'name', label: 'Record name', placeholder: 'www.example.com' },
      { name: 'type', label: 'Record type', type: 'select', options: ['A', 'AAAA', 'CNAME', 'TXT', 'MX'].map((value) => ({ value })), default: 'A' },
      { name: 'value', label: 'Value', type: 'textarea', rows: 2, placeholder: '203.0.113.10', description: 'One value per line.' },
      { name: 'ttl', label: 'TTL (seconds)', type: 'number', default: '300' },
    ],
    run: (v, call) =>
      call('route53', 'ChangeResourceRecordSets', {
        HostedZoneId: text(v, 'zone'),
        ChangeBatch: {
          Changes: [
            {
              Action: 'CREATE',
              ResourceRecordSet: {
                Name: text(v, 'name'),
                Type: text(v, 'type'),
                TTL: num(v, 'ttl'),
                ResourceRecords: text(v, 'value').split('\n').map((value) => value.trim()).filter(Boolean).map((Value) => ({ Value })),
              },
            },
          ],
        },
      }),
    result: (_out, v) => `Record ${text(v, 'name')} created`,
  },
]

// ------------------------------------------------------------------ Integration

const PATTERN_EXAMPLE = `{
  "source": ["my.app"],
  "detail-type": ["OrderCreated"]
}`
const STATE_MACHINE_EXAMPLE = `{
  "StartAt": "Hello",
  "States": {
    "Hello": { "Type": "Pass", "Result": "hello", "End": true }
  }
}`

const targetArns = async (call: Call): Promise<Option[]> => {
  const [queues, topics, functions] = await Promise.all([shared.queueArns(call), shared.topicArns(call), shared.functionArns(call)])
  return [
    ...queues.map((o) => ({ ...o, label: `SQS queue: ${o.label}` })),
    ...topics.map((o) => ({ ...o, label: `SNS topic: ${o.label}` })),
    ...functions.map((o) => ({ ...o, label: `Lambda function: ${o.label}` })),
  ]
}
const rules = async (call: Call): Promise<Option[]> => {
  const out = await call('events', 'ListRules')
  return (out.Rules ?? []).map((rule: Any) => ({ value: rule.Name, description: rule.EventBusName }))
}

export const eventsActions: CreateAction[] = [
  {
    id: 'create-rule',
    label: 'Create rule',
    description: 'Sends the events that match a pattern to a target.',
    fields: [
      { name: 'name', label: 'Rule name' },
      { name: 'pattern', label: 'Event pattern', type: 'textarea', rows: 6, default: PATTERN_EXAMPLE },
      { name: 'target', label: 'Target', type: 'select', source: targetArns, optional: true },
    ],
    run: async (v, call) => {
      const out = await call('events', 'PutRule', { Name: text(v, 'name'), EventPattern: JSON.stringify(parseJson(text(v, 'pattern'), 'The event pattern')), State: 'ENABLED' })
      if (text(v, 'target')) await call('events', 'PutTargets', { Rule: text(v, 'name'), Targets: [{ Id: 'target-1', Arn: text(v, 'target') }] })
      return out
    },
    result: (_out, v) => `Rule ${text(v, 'name')} created`,
  },
  {
    id: 'add-target',
    label: 'Add target to a rule',
    other: true,
    fields: [
      { name: 'rule', label: 'Rule', type: 'select', source: rules },
      { name: 'target', label: 'Target', type: 'select', source: targetArns },
    ],
    run: (v, call) => call('events', 'PutTargets', { Rule: text(v, 'rule'), Targets: [{ Id: `target-${Date.now()}`, Arn: text(v, 'target') }] }),
    result: () => 'Target added',
  },
  {
    id: 'send-event',
    label: 'Send event',
    other: true,
    fields: [
      { name: 'source', label: 'Source', placeholder: 'my.app' },
      { name: 'detailType', label: 'Detail type', placeholder: 'OrderCreated' },
      { name: 'detail', label: 'Detail (JSON)', type: 'textarea', rows: 4, default: '{}' },
    ],
    run: (v, call) =>
      call('events', 'PutEvents', {
        Entries: [{ Source: text(v, 'source'), DetailType: text(v, 'detailType'), Detail: JSON.stringify(parseJson(text(v, 'detail'), 'The detail')) }],
      }),
    result: (out) => (out.FailedEntryCount ? 'The event was not accepted' : 'Event sent'),
  },
]

export const stepFunctionsActions: CreateAction[] = [
  {
    id: 'create-state-machine',
    label: 'Create state machine',
    description: 'A workflow written in Amazon States Language.',
    fields: [
      { name: 'name', label: 'Name' },
      { name: 'role', label: 'Execution role', type: 'select', source: iamSources.roleArns },
      { name: 'definition', label: 'Definition', type: 'textarea', rows: 14, default: STATE_MACHINE_EXAMPLE },
    ],
    run: (v, call) =>
      call('stepfunctions', 'CreateStateMachine', {
        name: text(v, 'name'),
        roleArn: text(v, 'role'),
        definition: JSON.stringify(parseJson(text(v, 'definition'), 'The definition')),
      }),
    result: (_out, v) => `State machine ${text(v, 'name')} created`,
  },
]

// ------------------------------------------------------------------ Monitoring

const logGroups = async (call: Call): Promise<Option[]> => {
  const out = await call('logs', 'DescribeLogGroups')
  return (out.logGroups ?? []).map((group: Any) => ({ value: group.logGroupName }))
}
const alarms = async (call: Call): Promise<Option[]> => {
  const out = await call('cloudwatch', 'DescribeAlarms')
  return (out.MetricAlarms ?? []).map((alarm: Any) => ({ value: alarm.AlarmName, description: alarm.StateValue }))
}
const COMPARISONS: Option[] = [
  { value: 'GreaterThanThreshold', label: '>' },
  { value: 'GreaterThanOrEqualToThreshold', label: '>=' },
  { value: 'LessThanThreshold', label: '<' },
  { value: 'LessThanOrEqualToThreshold', label: '<=' },
]

export const logsActions: CreateAction[] = [
  {
    id: 'create-log-stream',
    label: 'Create log stream',
    fields: [
      { name: 'group', label: 'Log group', type: 'select', source: logGroups },
      { name: 'stream', label: 'Log stream name' },
    ],
    run: (v, call) => call('logs', 'CreateLogStream', { logGroupName: text(v, 'group'), logStreamName: text(v, 'stream') }),
    result: () => 'Log stream created',
  },
  {
    id: 'put-log-events',
    label: 'Write log events',
    other: true,
    fields: [
      { name: 'group', label: 'Log group', type: 'select', source: logGroups },
      { name: 'stream', label: 'Log stream name' },
      { name: 'messages', label: 'Messages', type: 'textarea', rows: 5, description: 'One event per line.' },
    ],
    run: (v, call) => {
      const now = Date.now()
      return call('logs', 'PutLogEvents', {
        logGroupName: text(v, 'group'),
        logStreamName: text(v, 'stream'),
        logEvents: text(v, 'messages')
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean)
          .map((message, at) => ({ timestamp: now + at, message })),
      })
    },
    result: () => 'Events written',
  },
]

export const monitoringActions: CreateAction[] = [
  {
    id: 'create-alarm',
    label: 'Create alarm',
    description: 'Watches a metric and notifies an SNS topic when it crosses the threshold.',
    fields: [
      { name: 'name', label: 'Alarm name' },
      { name: 'namespace', label: 'Namespace', placeholder: 'AWS/EC2' },
      { name: 'metric', label: 'Metric name', placeholder: 'CPUUtilization' },
      { name: 'dimensions', label: 'Dimensions', type: 'tags', optional: true, placeholder: 'Name=Value, one per line', description: 'Which resource the metric belongs to, like QueueName=my-queue.' },
      { name: 'statistic', label: 'Statistic', type: 'select', options: ['Average', 'Sum', 'Minimum', 'Maximum', 'SampleCount'].map((value) => ({ value })), default: 'Average' },
      { name: 'period', label: 'Period (seconds)', type: 'number', default: '60' },
      { name: 'periods', label: 'Evaluation periods', type: 'number', default: '1' },
      { name: 'comparison', label: 'Condition', type: 'select', options: COMPARISONS, default: 'GreaterThanThreshold' },
      { name: 'threshold', label: 'Threshold', type: 'number' },
      { name: 'topic', label: 'Notify SNS topic', type: 'select', source: shared.topicArns, optional: true },
    ],
    run: (v, call) =>
      call(
        'cloudwatch',
        'PutMetricAlarm',
        clean({
          AlarmName: text(v, 'name'),
          Namespace: text(v, 'namespace'),
          MetricName: text(v, 'metric'),
          Dimensions: tagsOf(v, 'dimensions').map((tag) => ({ Name: tag.Key, Value: tag.Value })),
          Statistic: text(v, 'statistic'),
          Period: num(v, 'period'),
          EvaluationPeriods: num(v, 'periods'),
          ComparisonOperator: text(v, 'comparison'),
          Threshold: num(v, 'threshold'),
          AlarmActions: text(v, 'topic') ? [text(v, 'topic')] : undefined,
        }),
      ),
    result: (_out, v) => `Alarm ${text(v, 'name')} created`,
  },
  {
    id: 'put-metric-data',
    label: 'Send a metric value',
    other: true,
    fields: [
      { name: 'namespace', label: 'Namespace', placeholder: 'MyApp' },
      { name: 'metric', label: 'Metric name' },
      { name: 'value', label: 'Value', type: 'number' },
    ],
    run: (v, call) => call('cloudwatch', 'PutMetricData', { Namespace: text(v, 'namespace'), MetricData: [{ MetricName: text(v, 'metric'), Value: num(v, 'value') }] }),
    result: () => 'Value sent',
  },
  {
    id: 'set-alarm-state',
    label: 'Set alarm state',
    other: true,
    description: 'Forces an alarm into a state, to test what it does.',
    fields: [
      { name: 'alarm', label: 'Alarm', type: 'select', source: alarms },
      { name: 'state', label: 'State', type: 'select', options: ['ALARM', 'OK', 'INSUFFICIENT_DATA'].map((value) => ({ value })), default: 'ALARM' },
      { name: 'reason', label: 'Reason', default: 'Testing the alarm' },
    ],
    run: (v, call) => call('cloudwatch', 'SetAlarmState', { AlarmName: text(v, 'alarm'), StateValue: text(v, 'state'), StateReason: text(v, 'reason') }),
    result: () => 'Alarm state changed',
  },
]

export const ssmActions: CreateAction[] = [
  {
    id: 'create-parameter',
    label: 'Create parameter',
    fields: [
      { name: 'name', label: 'Name', placeholder: '/my-app/setting' },
      { name: 'type', label: 'Type', type: 'select', options: ['String', 'StringList', 'SecureString'].map((value) => ({ value })), default: 'String' },
      { name: 'value', label: 'Value' },
      { name: 'description', label: 'Description', optional: true },
    ],
    run: (v, call) =>
      call('ssm', 'PutParameter', clean({ Name: text(v, 'name'), Type: text(v, 'type'), Value: text(v, 'value'), Description: text(v, 'description') })),
    result: (_out, v) => `Parameter ${text(v, 'name')} saved`,
  },
]

export const cloudtrailActions: CreateAction[] = [
  {
    id: 'create-trail',
    label: 'Create trail',
    description: 'Records the API calls made in the account and saves them in a bucket.',
    fields: [
      { name: 'name', label: 'Trail name' },
      { name: 'bucket', label: 'S3 bucket for the logs', type: 'select', source: shared.buckets },
      { name: 'start', label: 'Start logging now', type: 'checkbox', default: true },
    ],
    run: async (v, call) => {
      const out = await call('cloudtrail', 'CreateTrail', { Name: text(v, 'name'), S3BucketName: text(v, 'bucket') })
      if (v.start === true) await call('cloudtrail', 'StartLogging', { Name: text(v, 'name') })
      return out
    },
    result: (_out, v) => `Trail ${text(v, 'name')} created${v.start === true ? ' and logging' : ''}`,
  },
]

// ------------------------------------------------------------------ Governance

const parents = async (call: Call): Promise<Option[]> => {
  const roots = await call('organizations', 'ListRoots')
  const options: Option[] = []
  for (const root of roots.Roots ?? []) {
    options.push({ value: root.Id, label: `Root (${root.Id})` })
    const units = await call('organizations', 'ListOrganizationalUnitsForParent', { ParentId: root.Id })
    for (const unit of units.OrganizationalUnits ?? []) options.push({ value: unit.Id, label: `${unit.Name} (${unit.Id})` })
  }
  return options
}

export const organizationsActions: CreateAction[] = [
  {
    id: 'create-organization',
    label: 'Create organization',
    description: 'Makes this account the management account of a new organization, with all features.',
    fields: [],
    run: (_v, call) => call('organizations', 'CreateOrganization', { FeatureSet: 'ALL' }),
    result: (out) => `Organization ${out.Organization?.Id ?? ''} created`,
  },
  {
    id: 'create-ou',
    label: 'Create organizational unit',
    fields: [
      { name: 'parent', label: 'Parent', type: 'select', source: parents },
      { name: 'name', label: 'Name' },
    ],
    run: (v, call) => call('organizations', 'CreateOrganizationalUnit', { ParentId: text(v, 'parent'), Name: text(v, 'name') }),
    result: (out) => `Organizational unit ${out.OrganizationalUnit?.Name ?? ''} created`,
  },
]

const MANAGED_RULES: Option[] = [
  'S3_BUCKET_VERSIONING_ENABLED',
  'S3_BUCKET_PUBLIC_READ_PROHIBITED',
  'S3_BUCKET_SERVER_SIDE_ENCRYPTION_ENABLED',
  'ENCRYPTED_VOLUMES',
  'EC2_INSTANCE_NO_PUBLIC_IP',
  'IAM_PASSWORD_POLICY',
  'ROOT_ACCOUNT_MFA_ENABLED',
  'RESTRICTED_INCOMING_TRAFFIC',
].map((value) => ({ value }))
const configRules = async (call: Call): Promise<Option[]> => {
  const out = await call('config', 'DescribeConfigRules')
  return (out.ConfigRules ?? []).map((rule: Any) => ({ value: rule.ConfigRuleName, description: rule.Source?.SourceIdentifier }))
}

export const configActions: CreateAction[] = [
  {
    id: 'setup-recording',
    label: 'Set up recording',
    description: 'Config records your resources with a role and delivers what it finds to a bucket.',
    fields: [
      { name: 'role', label: 'Role for AWS Config', type: 'select', source: iamSources.roleArns },
      { name: 'bucket', label: 'Delivery bucket', type: 'select', source: shared.buckets },
    ],
    run: async (v, call) => {
      await call('config', 'PutConfigurationRecorder', {
        ConfigurationRecorder: { name: 'default', roleARN: text(v, 'role'), recordingGroup: { allSupported: true } },
      })
      await call('config', 'PutDeliveryChannel', { DeliveryChannel: { name: 'default', s3BucketName: text(v, 'bucket') } })
      return call('config', 'StartConfigurationRecorder', { ConfigurationRecorderName: 'default' })
    },
    result: () => 'Recording started',
  },
  {
    id: 'create-config-rule',
    label: 'Add managed rule',
    description: 'A rule written by AWS that checks one kind of resource.',
    fields: [
      { name: 'name', label: 'Rule name' },
      { name: 'identifier', label: 'Managed rule', type: 'select', source: async () => MANAGED_RULES },
      { name: 'resourceType', label: 'Resource type', placeholder: 'AWS::S3::Bucket', optional: true },
    ],
    run: (v, call) =>
      call('config', 'PutConfigRule', {
        ConfigRule: clean({
          ConfigRuleName: text(v, 'name'),
          Source: { Owner: 'AWS', SourceIdentifier: text(v, 'identifier') },
          Scope: text(v, 'resourceType') ? { ComplianceResourceTypes: [text(v, 'resourceType')] } : undefined,
        }),
      }),
    result: (_out, v) => `Rule ${text(v, 'name')} added`,
  },
  {
    id: 'evaluate-rule',
    label: 'Evaluate rule now',
    other: true,
    fields: [{ name: 'rule', label: 'Rule', type: 'select', source: configRules }],
    run: (v, call) => call('config', 'StartConfigRulesEvaluation', { ConfigRuleNames: [text(v, 'rule')] }),
    result: () => 'Evaluation started; results show up in a few seconds',
  },
]

const stacks = async (call: Call): Promise<Option[]> => {
  const out = await call('cloudformation', 'DescribeStacks')
  return (out.Stacks ?? []).map((stack: Any) => ({ value: stack.StackName, description: stack.StackStatus }))
}
const parameters = (values: Values) =>
  tagsOf(values, 'parameters').map((tag) => ({ ParameterKey: tag.Key, ParameterValue: tag.Value }))

export const cloudformationActions: CreateAction[] = [
  {
    id: 'create-stack',
    label: 'Create stack',
    description: 'Creates every resource a template describes, as one unit.',
    fields: [
      { name: 'stack', label: 'Stack name' },
      { name: 'template', label: 'Template (YAML or JSON)', type: 'textarea', rows: 16 },
      { name: 'parameters', label: 'Parameters', type: 'tags', optional: true, placeholder: 'Name=Value, one per line' },
    ],
    run: async (v, call) => {
      await call('cloudformation', 'ValidateTemplate', { TemplateBody: typeof v.template === 'string' ? v.template : '' })
      return call(
        'cloudformation',
        'CreateStack',
        clean({ StackName: text(v, 'stack'), TemplateBody: v.template as string, Parameters: parameters(v), Capabilities: ['CAPABILITY_NAMED_IAM'] }),
      )
    },
    result: (_out, v) => `Stack ${text(v, 'stack')} is being created`,
  },
  {
    id: 'create-change-set',
    label: 'Preview changes (change set)',
    other: true,
    description: 'Shows what a new template would change in the stack, without changing anything yet.',
    fields: [
      { name: 'stack', label: 'Stack', type: 'select', source: stacks },
      { name: 'name', label: 'Change set name' },
      { name: 'template', label: 'New template', type: 'textarea', rows: 16 },
    ],
    run: async (v, call) => {
      await call('cloudformation', 'CreateChangeSet', {
        StackName: text(v, 'stack'),
        ChangeSetName: text(v, 'name'),
        TemplateBody: v.template as string,
        Capabilities: ['CAPABILITY_NAMED_IAM'],
      })
      let described: Any = {}
      for (let tries = 0; tries < 10; tries++) {
        described = await call('cloudformation', 'DescribeChangeSet', { StackName: text(v, 'stack'), ChangeSetName: text(v, 'name') })
        if (!['CREATE_PENDING', 'CREATE_IN_PROGRESS'].includes(described.Status)) break
        await new Promise((resolve) => setTimeout(resolve, 1000))
      }
      return described
    },
    result: (out) => ({
      message: `Change set ${out.ChangeSetName ?? ''}: ${(out.Changes ?? []).length} changes (${out.Status ?? ''})`,
      items: (out.Changes ?? []).map((change: Any) => ({
        label: `${change.ResourceChange?.Action}: ${change.ResourceChange?.ResourceType}`,
        value: change.ResourceChange?.LogicalResourceId ?? '',
      })),
    }),
  },
  {
    id: 'execute-change-set',
    label: 'Apply change set',
    other: true,
    description: 'Applies the changes a change set showed.',
    fields: [
      { name: 'stack', label: 'Stack', type: 'select', source: stacks },
      { name: 'name', label: 'Change set name' },
    ],
    run: (v, call) => call('cloudformation', 'ExecuteChangeSet', { StackName: text(v, 'stack'), ChangeSetName: text(v, 'name') }),
    result: (_out, v) => `Stack ${text(v, 'stack')} is being updated`,
  },
  {
    id: 'update-stack',
    label: 'Update stack',
    other: true,
    fields: [
      { name: 'stack', label: 'Stack', type: 'select', source: stacks },
      { name: 'template', label: 'New template', type: 'textarea', rows: 16 },
    ],
    run: (v, call) =>
      call('cloudformation', 'UpdateStack', { StackName: text(v, 'stack'), TemplateBody: v.template as string, Capabilities: ['CAPABILITY_NAMED_IAM'] }),
    result: (_out, v) => `Stack ${text(v, 'stack')} is being updated`,
  },
  {
    id: 'delete-stack',
    label: 'Delete stack',
    other: true,
    description: 'Deletes the stack and every resource it created.',
    submit: 'Delete',
    fields: [{ name: 'stack', label: 'Stack', type: 'select', source: stacks }],
    run: (v, call) => call('cloudformation', 'DeleteStack', { StackName: text(v, 'stack') }),
    result: (_out, v) => `Stack ${text(v, 'stack')} is being deleted`,
  },
]

export const budgetsActions: CreateAction[] = [
  {
    id: 'create-budget',
    label: 'Create budget',
    description: 'A monthly cost limit, with an email alert when spending passes a share of it.',
    fields: [
      { name: 'name', label: 'Budget name' },
      { name: 'amount', label: 'Budget amount (USD)', type: 'number' },
      { name: 'period', label: 'Period', type: 'select', options: ['MONTHLY', 'QUARTERLY', 'ANNUALLY'].map((value) => ({ value })), default: 'MONTHLY' },
      { name: 'percent', label: 'Alert when actual cost passes (%)', type: 'number', default: '80', optional: true },
      { name: 'email', label: 'Alert email', optional: true, placeholder: 'finance@example.com' },
    ],
    run: async (v, call) => {
      const alert =
        text(v, 'email') && num(v, 'percent') !== undefined
          ? [
              {
                Notification: { NotificationType: 'ACTUAL', ComparisonOperator: 'GREATER_THAN', Threshold: num(v, 'percent'), ThresholdType: 'PERCENTAGE' },
                Subscribers: [{ SubscriptionType: 'EMAIL', Address: text(v, 'email') }],
              },
            ]
          : undefined
      return call(
        'budgets',
        'CreateBudget',
        clean({
          AccountId: await accountId(call),
          Budget: { BudgetName: text(v, 'name'), BudgetLimit: { Amount: text(v, 'amount'), Unit: 'USD' }, TimeUnit: text(v, 'period'), BudgetType: 'COST' },
          NotificationsWithSubscribers: alert,
        }),
      )
    },
    result: (_out, v) => `Budget ${text(v, 'name')} created`,
  },
]
