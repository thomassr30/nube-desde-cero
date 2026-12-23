// Nube desde cero: forms for containers, APIs, identity, streaming, analytics,
// developer tools and the rest of the services StackPort only lists.
import type { Call, CreateAction, Field, Option } from '../types'
import { clean, list, num, parseJson, text } from '../types'
import { sources as ec2Sources } from './ec2'
import { iamSources } from './iam'
import { shared } from './services'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any

const options = (...values: string[]): Option[] => values.map((value) => ({ value }))
const lines = (value: string) => value.split('\n').map((line) => line.trim()).filter(Boolean)
const roleField = (description: string): Field => ({ name: 'role', label: 'IAM role', type: 'select', source: iamSources.roleArns, description })
const subnetsField: Field = { name: 'subnets', label: 'Subnets', type: 'multiselect', source: ec2Sources.subnets }
const groupsField: Field = { name: 'groups', label: 'Security groups', type: 'multiselect', source: ec2Sources.securityGroups, optional: true }

/** Options from a list call: what to call, where the items are, and how each one reads. */
const from =
  (service: string, operation: string, key: string, read: (item: Any) => Option, params?: Record<string, unknown>) =>
  async (call: Call): Promise<Option[]> =>
    ((await call(service, operation, params))[key] ?? []).map(read)

export const more = {
  workGroups: from('athena', 'ListWorkGroups', 'WorkGroups', (g) => ({ value: g.Name, description: g.State })),
  certificates: from('acm', 'ListCertificates', 'CertificateSummaryList', (c) => ({ value: c.CertificateArn, label: c.DomainName, description: c.CertificateArn })),
  restApis: from('apigateway', 'GetRestApis', 'items', (a) => ({ value: a.id, label: a.name, description: a.id })),
  httpApis: from('apigatewayv2', 'GetApis', 'Items', (a) => ({ value: a.ApiId, label: a.Name, description: `${a.ProtocolType} · ${a.ApiId}` })),
  applications: from('appconfig', 'ListApplications', 'Items', (a) => ({ value: a.Id, label: a.Name, description: a.Id })),
  graphqlApis: from('appsync', 'ListGraphqlApis', 'graphqlApis', (a) => ({ value: a.apiId, label: a.name, description: a.apiId })),
  computeEnvironments: from('batch', 'DescribeComputeEnvironments', 'computeEnvironments', (e) => ({ value: e.computeEnvironmentName, description: e.status })),
  jobQueues: from('batch', 'DescribeJobQueues', 'jobQueues', (q) => ({ value: q.jobQueueName, description: q.status })),
  jobDefinitions: from('batch', 'DescribeJobDefinitions', 'jobDefinitions', (d) => ({
    value: d.jobDefinitionArn,
    label: `${d.jobDefinitionName}:${d.revision}`,
    description: d.status,
  }), { status: 'ACTIVE' }),
  distributions: async (call: Call): Promise<Option[]> => {
    const out = await call('cloudfront', 'ListDistributions')
    return (out.DistributionList?.Items ?? []).map((d: Any) => ({ value: d.Id, label: d.DomainName, description: d.Id }))
  },
  buildProjects: async (call: Call): Promise<Option[]> => ((await call('codebuild', 'ListProjects')).projects ?? []).map((value: string) => ({ value })),
  deployApplications: async (call: Call): Promise<Option[]> => ((await call('codedeploy', 'ListApplications')).applications ?? []).map((value: string) => ({ value })),
  pipelines: from('codepipeline', 'ListPipelines', 'pipelines', (p) => ({ value: p.name })),
  identityPools: from('cognito-identity', 'ListIdentityPools', 'IdentityPools', (p) => ({ value: p.IdentityPoolId, label: p.IdentityPoolName, description: p.IdentityPoolId }), {
    MaxResults: 60,
  }),
  userPools: from('cognito-idp', 'ListUserPools', 'UserPools', (p) => ({ value: p.Id, label: p.Name, description: p.Id }), { MaxResults: 60 }),
  repositories: from('ecr', 'DescribeRepositories', 'repositories', (r) => ({ value: r.repositoryName, description: r.repositoryUri })),
  ecsClusters: async (call: Call): Promise<Option[]> =>
    ((await call('ecs', 'ListClusters')).clusterArns ?? []).map((arn: string) => ({ value: arn.split('/').pop() ?? arn, description: arn })),
  taskDefinitions: async (call: Call): Promise<Option[]> =>
    ((await call('ecs', 'ListTaskDefinitions')).taskDefinitionArns ?? []).map((arn: string) => ({ value: arn, label: arn.split('/').pop() })),
  eksClusters: async (call: Call): Promise<Option[]> => ((await call('eks', 'ListClusters')).clusters ?? []).map((value: string) => ({ value })),
  cacheClusters: from('elasticache', 'DescribeCacheClusters', 'CacheClusters', (c) => ({ value: c.CacheClusterId, description: `${c.Engine} · ${c.CacheClusterStatus}` })),
  fileSystems: from('efs', 'DescribeFileSystems', 'FileSystems', (f) => ({ value: f.FileSystemId, label: f.Name ? `${f.Name} (${f.FileSystemId})` : f.FileSystemId })),
  emrClusters: async (call: Call): Promise<Option[]> =>
    ((await call('emr', 'ListClusters')).Clusters ?? [])
      .filter((c: Any) => !(c.Status?.State ?? '').startsWith('TERMINATED'))
      .map((c: Any) => ({ value: c.Id, label: c.Name, description: c.Status?.State })),
  searchDomains: from('opensearch', 'ListDomainNames', 'DomainNames', (d) => ({ value: d.DomainName, description: d.EngineType })),
  deliveryStreams: async (call: Call): Promise<Option[]> =>
    ((await call('firehose', 'ListDeliveryStreams')).DeliveryStreamNames ?? []).map((value: string) => ({ value })),
  glueDatabases: from('glue', 'GetDatabases', 'DatabaseList', (d) => ({ value: d.Name, description: d.Description })),
  crawlers: from('glue', 'GetCrawlers', 'Crawlers', (c) => ({ value: c.Name, description: c.State })),
  kafkaClusters: from('kafka', 'ListClusters', 'ClusterInfoList', (c) => ({ value: c.ClusterArn, label: c.ClusterName, description: c.State })),
  streams: async (call: Call): Promise<Option[]> => ((await call('kinesis', 'ListStreams')).StreamNames ?? []).map((value: string) => ({ value })),
  pipes: from('pipes', 'ListPipes', 'Pipes', (p) => ({ value: p.Name, description: p.CurrentState })),
  schedules: from('scheduler', 'ListSchedules', 'Schedules', (s) => ({ value: `${s.GroupName ?? 'default'}/${s.Name}`, label: s.Name, description: s.GroupName })),
  scheduleGroups: from('scheduler', 'ListScheduleGroups', 'ScheduleGroups', (g) => ({ value: g.Name })),
  namespaces: from('servicediscovery', 'ListNamespaces', 'Namespaces', (n) => ({ value: n.Id, label: n.Name, description: n.Type })),
  discoveryServices: from('servicediscovery', 'ListServices', 'Services', (s) => ({ value: s.Id, label: s.Name, description: s.Id })),
  identities: async (call: Call): Promise<Option[]> => ((await call('ses', 'ListIdentities')).Identities ?? []).map((value: string) => ({ value })),
  policyStores: from('verifiedpermissions', 'ListPolicyStores', 'policyStores', (s) => ({ value: s.policyStoreId, description: s.arn })),
  webAcls: from('wafv2', 'ListWebACLs', 'WebACLs', (a) => ({ value: a.Id, label: a.Name, description: a.Description }), { Scope: 'REGIONAL' }),
}

/** Every queue, topic and function, as something a pipe or a schedule can send to. */
const targets = async (call: Call): Promise<Option[]> => {
  const [queues, topics, functions] = await Promise.all([shared.queueArns(call), shared.topicArns(call), shared.functionArns(call)])
  return [
    ...queues.map((o) => ({ ...o, label: `SQS queue: ${o.label}` })),
    ...topics.map((o) => ({ ...o, label: `SNS topic: ${o.label}` })),
    ...functions.map((o) => ({ ...o, label: `Lambda function: ${o.label}` })),
  ]
}

const lambdaUri = (arn: string) => `arn:aws:apigateway:${arn.split(':')[3]}:lambda:path/2015-03-31/functions/${arn}/invocations`
const allowInvoke = (call: Call, arn: string) =>
  call('lambda', 'AddPermission', {
    FunctionName: arn,
    StatementId: `apigateway-${Date.now()}`,
    Action: 'lambda:InvokeFunction',
    Principal: 'apigateway.amazonaws.com',
  })

const acm: CreateAction[] = [
  {
    id: 'request-certificate',
    label: 'Request certificate',
    description: 'A TLS certificate for your domain.',
    fields: [
      { name: 'domain', label: 'Domain name', placeholder: 'example.com' },
      { name: 'others', label: 'Other names', type: 'textarea', rows: 3, optional: true, placeholder: 'www.example.com', description: 'One per line.' },
      { name: 'validation', label: 'Validation method', type: 'select', options: options('DNS', 'EMAIL'), default: 'DNS' },
    ],
    run: (v, call) =>
      call('acm', 'RequestCertificate', clean({ DomainName: text(v, 'domain'), SubjectAlternativeNames: lines(text(v, 'others')), ValidationMethod: text(v, 'validation') })),
    result: (_out, v) => `Certificate for ${text(v, 'domain')} requested`,
  },
]

const apigateway: CreateAction[] = [
  {
    id: 'create-http-api',
    label: 'Create HTTP API',
    description: 'The simplest API. With a function, every request goes to it.',
    fields: [
      { name: 'name', label: 'API name' },
      { name: 'function', label: 'Lambda function', type: 'select', source: shared.functionArns, optional: true },
    ],
    run: async (v, call) => {
      const api = await call('apigatewayv2', 'CreateApi', { Name: text(v, 'name'), ProtocolType: 'HTTP' })
      const arn = text(v, 'function')
      if (arn) {
        const integration = await call('apigatewayv2', 'CreateIntegration', {
          ApiId: api.ApiId,
          IntegrationType: 'AWS_PROXY',
          IntegrationUri: arn,
          PayloadFormatVersion: '2.0',
        })
        await call('apigatewayv2', 'CreateRoute', { ApiId: api.ApiId, RouteKey: '$default', Target: `integrations/${integration.IntegrationId}` })
        await allowInvoke(call, arn)
      }
      await call('apigatewayv2', 'CreateStage', { ApiId: api.ApiId, StageName: '$default', AutoDeploy: true })
      return api
    },
    result: (out) => ({ message: 'HTTP API created', items: [{ label: 'API ID', value: out.ApiId ?? '' }] }),
  },
  {
    id: 'create-rest-api',
    label: 'Create REST API',
    fields: [
      { name: 'name', label: 'API name' },
      { name: 'description', label: 'Description', optional: true },
    ],
    run: (v, call) => call('apigateway', 'CreateRestApi', clean({ name: text(v, 'name'), description: text(v, 'description') })),
    result: (out) => `REST API ${out.id ?? ''} created`,
  },
  {
    id: 'add-rest-method',
    label: 'Add a resource to a REST API',
    other: true,
    description: 'Connects a path to a Lambda function and deploys the API.',
    fields: [
      { name: 'api', label: 'REST API', type: 'select', source: more.restApis },
      { name: 'path', label: 'Path', placeholder: 'orders', description: 'One segment, under the root.' },
      { name: 'method', label: 'Method', type: 'select', options: options('GET', 'POST', 'PUT', 'DELETE', 'ANY'), default: 'GET' },
      { name: 'function', label: 'Lambda function', type: 'select', source: shared.functionArns },
      { name: 'stage', label: 'Stage', default: 'dev' },
    ],
    submit: 'Add and deploy',
    run: async (v, call) => {
      const restApiId = text(v, 'api')
      const httpMethod = text(v, 'method')
      const found = await call('apigateway', 'GetResources', { restApiId })
      const root = (found.items ?? []).find((r: Any) => r.path === '/')
      const path = text(v, 'path').replace(/^\/+/, '')
      const existing = (found.items ?? []).find((r: Any) => r.path === `/${path}`)
      const resource = existing ?? (await call('apigateway', 'CreateResource', { restApiId, parentId: root.id, pathPart: path }))
      await call('apigateway', 'PutMethod', { restApiId, resourceId: resource.id, httpMethod, authorizationType: 'NONE' })
      await call('apigateway', 'PutIntegration', {
        restApiId,
        resourceId: resource.id,
        httpMethod,
        type: 'AWS_PROXY',
        integrationHttpMethod: 'POST',
        uri: lambdaUri(text(v, 'function')),
      })
      await allowInvoke(call, text(v, 'function'))
      return call('apigateway', 'CreateDeployment', { restApiId, stageName: text(v, 'stage') })
    },
    result: () => 'Resource added and API deployed',
  },
]

const appconfig: CreateAction[] = [
  {
    id: 'create-application',
    label: 'Create application',
    fields: [
      { name: 'name', label: 'Application name' },
      { name: 'description', label: 'Description', optional: true },
    ],
    run: (v, call) => call('appconfig', 'CreateApplication', clean({ Name: text(v, 'name'), Description: text(v, 'description') })),
    result: (_out, v) => `Application ${text(v, 'name')} created`,
  },
  {
    id: 'create-environment',
    label: 'Create environment',
    fields: [
      { name: 'application', label: 'Application', type: 'select', source: more.applications },
      { name: 'name', label: 'Environment name', placeholder: 'production' },
    ],
    run: (v, call) => call('appconfig', 'CreateEnvironment', { ApplicationId: text(v, 'application'), Name: text(v, 'name') }),
    result: (_out, v) => `Environment ${text(v, 'name')} created`,
  },
  {
    id: 'create-configuration',
    label: 'Create configuration',
    description: 'A JSON configuration kept in AppConfig, with its first version.',
    fields: [
      { name: 'application', label: 'Application', type: 'select', source: more.applications },
      { name: 'name', label: 'Configuration name' },
      { name: 'content', label: 'Content (JSON)', type: 'textarea', rows: 6, monospace: true, default: '{\n  "newCheckout": false\n}' },
    ],
    run: async (v, call) => {
      parseJson(text(v, 'content'), 'The content')
      const profile = await call('appconfig', 'CreateConfigurationProfile', { ApplicationId: text(v, 'application'), Name: text(v, 'name'), LocationUri: 'hosted' })
      return call('appconfig', 'CreateHostedConfigurationVersion', {
        ApplicationId: text(v, 'application'),
        ConfigurationProfileId: profile.Id,
        ContentType: 'application/json',
        Content: { $base64: btoa(unescape(encodeURIComponent(text(v, 'content')))) },
      })
    },
    result: (_out, v) => `Configuration ${text(v, 'name')} created`,
  },
]

const appsync: CreateAction[] = [
  {
    id: 'create-graphql-api',
    label: 'Create GraphQL API',
    fields: [
      { name: 'name', label: 'API name' },
      { name: 'auth', label: 'Authorization', type: 'select', options: options('API_KEY', 'AWS_IAM'), default: 'API_KEY' },
    ],
    run: (v, call) => call('appsync', 'CreateGraphqlApi', { name: text(v, 'name'), authenticationType: text(v, 'auth') }),
    result: (_out, v) => `GraphQL API ${text(v, 'name')} created`,
  },
]

const batch: CreateAction[] = [
  {
    id: 'create-compute-environment',
    label: 'Create compute environment',
    description: 'Where jobs run. This one uses Fargate, so there are no servers to manage.',
    fields: [{ name: 'name', label: 'Name' }, { name: 'cpus', label: 'Maximum vCPUs', type: 'number', default: '4' }, subnetsField, groupsField],
    run: (v, call) =>
      call('batch', 'CreateComputeEnvironment', {
        computeEnvironmentName: text(v, 'name'),
        type: 'MANAGED',
        computeResources: clean({ type: 'FARGATE', maxvCpus: num(v, 'cpus'), subnets: list(v, 'subnets'), securityGroupIds: list(v, 'groups') }),
      }),
    result: (_out, v) => `Compute environment ${text(v, 'name')} created`,
  },
  {
    id: 'create-job-queue',
    label: 'Create job queue',
    fields: [
      { name: 'name', label: 'Name' },
      { name: 'environment', label: 'Compute environment', type: 'select', source: more.computeEnvironments },
      { name: 'priority', label: 'Priority', type: 'number', default: '1' },
    ],
    run: (v, call) =>
      call('batch', 'CreateJobQueue', {
        jobQueueName: text(v, 'name'),
        priority: num(v, 'priority'),
        computeEnvironmentOrder: [{ order: 1, computeEnvironment: text(v, 'environment') }],
      }),
    result: (_out, v) => `Job queue ${text(v, 'name')} created`,
  },
  {
    id: 'register-job-definition',
    label: 'Create job definition',
    fields: [
      { name: 'name', label: 'Name' },
      { name: 'image', label: 'Container image', default: 'public.ecr.aws/docker/library/busybox:latest' },
      { name: 'command', label: 'Command', default: 'echo hello', description: 'Separated by spaces.' },
      roleField('The role the job starts with.'),
    ],
    run: (v, call) =>
      call('batch', 'RegisterJobDefinition', {
        jobDefinitionName: text(v, 'name'),
        type: 'container',
        platformCapabilities: ['FARGATE'],
        containerProperties: {
          image: text(v, 'image'),
          command: text(v, 'command').split(/\s+/),
          executionRoleArn: text(v, 'role'),
          resourceRequirements: [
            { type: 'VCPU', value: '0.25' },
            { type: 'MEMORY', value: '512' },
          ],
        },
      }),
    result: (_out, v) => `Job definition ${text(v, 'name')} created`,
  },
  {
    id: 'submit-job',
    label: 'Submit job',
    other: true,
    fields: [
      { name: 'name', label: 'Job name' },
      { name: 'queue', label: 'Job queue', type: 'select', source: more.jobQueues },
      { name: 'definition', label: 'Job definition', type: 'select', source: more.jobDefinitions },
    ],
    run: (v, call) => call('batch', 'SubmitJob', { jobName: text(v, 'name'), jobQueue: text(v, 'queue'), jobDefinition: text(v, 'definition') }),
    result: (out) => `Job ${out.jobId ?? ''} submitted`,
  },
]

const cloudfront: CreateAction[] = [
  {
    id: 'create-distribution',
    label: 'Create distribution',
    description: 'Serves your content from edge locations.',
    fields: [
      {
        name: 'kind',
        label: 'Origin',
        type: 'select',
        options: [
          { value: 'bucket', label: 'S3 bucket' },
          { value: 'domain', label: 'Another domain' },
        ],
        default: 'bucket',
      },
      { name: 'bucket', label: 'Bucket', type: 'select', source: shared.buckets, showIf: (v) => v.kind === 'bucket' },
      { name: 'domain', label: 'Origin domain', placeholder: 'www.example.com', showIf: (v) => v.kind === 'domain' },
      { name: 'root', label: 'Default root object', default: 'index.html', optional: true },
      { name: 'comment', label: 'Description', optional: true },
    ],
    run: (v, call) => {
      const s3 = v.kind === 'bucket'
      const origin = s3
        ? { Id: 'origin', DomainName: `${text(v, 'bucket')}.s3.amazonaws.com`, S3OriginConfig: { OriginAccessIdentity: '' } }
        : { Id: 'origin', DomainName: text(v, 'domain'), CustomOriginConfig: { HTTPPort: 80, HTTPSPort: 443, OriginProtocolPolicy: 'https-only' } }
      return call('cloudfront', 'CreateDistribution', {
        DistributionConfig: {
          CallerReference: `${Date.now()}`,
          Comment: text(v, 'comment'),
          Enabled: true,
          DefaultRootObject: text(v, 'root'),
          Origins: { Quantity: 1, Items: [origin] },
          DefaultCacheBehavior: {
            TargetOriginId: 'origin',
            ViewerProtocolPolicy: 'redirect-to-https',
            MinTTL: 0,
            ForwardedValues: { QueryString: false, Cookies: { Forward: 'none' } },
          },
        },
      })
    },
    result: (out) => ({ message: 'Distribution created', items: [{ label: 'Domain name', value: out.Distribution?.DomainName ?? '' }] }),
  },
]

const codebuild: CreateAction[] = [
  {
    id: 'create-project',
    label: 'Create build project',
    fields: [
      { name: 'name', label: 'Project name' },
      { name: 'image', label: 'Build image', default: 'aws/codebuild/amazonlinux-x86_64-standard:5.0' },
      roleField('The role the build runs with.'),
      {
        name: 'buildspec',
        label: 'Buildspec',
        type: 'textarea',
        rows: 7,
        monospace: true,
        default: 'version: 0.2\nphases:\n  build:\n    commands:\n      - echo hello',
      },
    ],
    run: (v, call) =>
      call('codebuild', 'CreateProject', {
        name: text(v, 'name'),
        source: { type: 'NO_SOURCE', buildspec: text(v, 'buildspec') },
        artifacts: { type: 'NO_ARTIFACTS' },
        environment: { type: 'LINUX_CONTAINER', image: text(v, 'image'), computeType: 'BUILD_GENERAL1_SMALL' },
        serviceRole: text(v, 'role'),
      }),
    result: (_out, v) => `Project ${text(v, 'name')} created`,
  },
  {
    id: 'start-build',
    label: 'Start build',
    other: true,
    fields: [{ name: 'project', label: 'Project', type: 'select', source: more.buildProjects }],
    run: (v, call) => call('codebuild', 'StartBuild', { projectName: text(v, 'project') }),
    result: (out) => `Build ${out.build?.id ?? ''} started`,
  },
]

const codedeploy: CreateAction[] = [
  {
    id: 'create-application',
    label: 'Create application',
    fields: [
      { name: 'name', label: 'Application name' },
      { name: 'platform', label: 'Compute platform', type: 'select', options: options('Server', 'Lambda', 'ECS'), default: 'Server' },
    ],
    run: (v, call) => call('codedeploy', 'CreateApplication', { applicationName: text(v, 'name'), computePlatform: text(v, 'platform') }),
    result: (_out, v) => `Application ${text(v, 'name')} created`,
  },
  {
    id: 'create-deployment-group',
    label: 'Create deployment group',
    fields: [
      { name: 'application', label: 'Application', type: 'select', source: more.deployApplications },
      { name: 'name', label: 'Deployment group name' },
      roleField('The role CodeDeploy works with.'),
    ],
    run: (v, call) =>
      call('codedeploy', 'CreateDeploymentGroup', { applicationName: text(v, 'application'), deploymentGroupName: text(v, 'name'), serviceRoleArn: text(v, 'role') }),
    result: (_out, v) => `Deployment group ${text(v, 'name')} created`,
  },
]

const codepipeline: CreateAction[] = [
  {
    id: 'create-pipeline',
    label: 'Create pipeline',
    description: 'Takes a ZIP file from S3 and builds it with CodeBuild.',
    fields: [
      { name: 'name', label: 'Pipeline name' },
      roleField('The role the pipeline works with.'),
      { name: 'bucket', label: 'Source bucket', type: 'select', source: shared.buckets, description: 'Also keeps the pipeline’s own files.' },
      { name: 'key', label: 'Source file', default: 'source.zip' },
      { name: 'project', label: 'Build project', type: 'select', source: more.buildProjects },
    ],
    run: (v, call) =>
      call('codepipeline', 'CreatePipeline', {
        pipeline: {
          name: text(v, 'name'),
          roleArn: text(v, 'role'),
          artifactStore: { type: 'S3', location: text(v, 'bucket') },
          stages: [
            {
              name: 'Source',
              actions: [
                {
                  name: 'Source',
                  actionTypeId: { category: 'Source', owner: 'AWS', provider: 'S3', version: '1' },
                  configuration: { S3Bucket: text(v, 'bucket'), S3ObjectKey: text(v, 'key') },
                  outputArtifacts: [{ name: 'source' }],
                },
              ],
            },
            {
              name: 'Build',
              actions: [
                {
                  name: 'Build',
                  actionTypeId: { category: 'Build', owner: 'AWS', provider: 'CodeBuild', version: '1' },
                  configuration: { ProjectName: text(v, 'project') },
                  inputArtifacts: [{ name: 'source' }],
                },
              ],
            },
          ],
          version: 1,
        },
      }),
    result: (_out, v) => `Pipeline ${text(v, 'name')} created`,
  },
]

const cognitoIdentity: CreateAction[] = [
  {
    id: 'create-identity-pool',
    label: 'Create identity pool',
    description: 'Gives your app’s users temporary AWS credentials.',
    fields: [
      { name: 'name', label: 'Identity pool name' },
      { name: 'guests', label: 'Allow guests (unauthenticated identities)', type: 'checkbox' },
    ],
    run: (v, call) => call('cognito-identity', 'CreateIdentityPool', { IdentityPoolName: text(v, 'name'), AllowUnauthenticatedIdentities: v.guests === true }),
    result: (out) => `Identity pool ${out.IdentityPoolId ?? ''} created`,
  },
]

const cognitoIdp: CreateAction[] = [
  {
    id: 'create-user-pool',
    label: 'Create user pool',
    description: 'A directory of users who sign in to your app.',
    fields: [{ name: 'name', label: 'User pool name' }],
    run: (v, call) => call('cognito-idp', 'CreateUserPool', { PoolName: text(v, 'name') }),
    result: (out) => `User pool ${out.UserPool?.Id ?? ''} created`,
  },
  {
    id: 'create-app-client',
    label: 'Create app client',
    fields: [
      { name: 'pool', label: 'User pool', type: 'select', source: more.userPools },
      { name: 'name', label: 'App client name' },
    ],
    run: (v, call) =>
      call('cognito-idp', 'CreateUserPoolClient', {
        UserPoolId: text(v, 'pool'),
        ClientName: text(v, 'name'),
        ExplicitAuthFlows: ['ALLOW_USER_PASSWORD_AUTH', 'ALLOW_REFRESH_TOKEN_AUTH'],
      }),
    result: (out) => ({ message: 'App client created', items: [{ label: 'Client ID', value: out.UserPoolClient?.ClientId ?? '' }] }),
  },
  {
    id: 'create-user',
    label: 'Create user',
    fields: [
      { name: 'pool', label: 'User pool', type: 'select', source: more.userPools },
      { name: 'user', label: 'User name' },
      { name: 'email', label: 'Email', optional: true, placeholder: 'ana@example.com' },
      { name: 'password', label: 'Temporary password', type: 'password', description: 'At least 8 characters, with upper and lower case, a number and a symbol.' },
    ],
    run: (v, call) =>
      call('cognito-idp', 'AdminCreateUser', {
        UserPoolId: text(v, 'pool'),
        Username: text(v, 'user'),
        TemporaryPassword: typeof v.password === 'string' ? v.password : '',
        MessageAction: 'SUPPRESS',
        UserAttributes: text(v, 'email') ? [{ Name: 'email', Value: text(v, 'email') }] : [],
      }),
    result: (_out, v) => `User ${text(v, 'user')} created`,
  },
  {
    id: 'create-group',
    label: 'Create group',
    fields: [
      { name: 'pool', label: 'User pool', type: 'select', source: more.userPools },
      { name: 'name', label: 'Group name' },
    ],
    run: (v, call) => call('cognito-idp', 'CreateGroup', { UserPoolId: text(v, 'pool'), GroupName: text(v, 'name') }),
    result: (_out, v) => `Group ${text(v, 'name')} created`,
  },
]

const ecr: CreateAction[] = [
  {
    id: 'create-repository',
    label: 'Create repository',
    description: 'Keeps your container images.',
    fields: [
      { name: 'name', label: 'Repository name', placeholder: 'my-app' },
      { name: 'scan', label: 'Scan images when they are pushed', type: 'checkbox' },
    ],
    run: (v, call) => call('ecr', 'CreateRepository', { repositoryName: text(v, 'name'), imageScanningConfiguration: { scanOnPush: v.scan === true } }),
    result: (out) => ({ message: 'Repository created', items: [{ label: 'URI', value: out.repository?.repositoryUri ?? '' }] }),
  },
]

const network = (subnets: string[], groups: string[]) => ({
  awsvpcConfiguration: clean({ subnets, securityGroups: groups, assignPublicIp: 'ENABLED' }),
})

const ecs: CreateAction[] = [
  {
    id: 'create-cluster',
    label: 'Create cluster',
    fields: [{ name: 'name', label: 'Cluster name' }],
    run: (v, call) => call('ecs', 'CreateCluster', { clusterName: text(v, 'name') }),
    result: (_out, v) => `Cluster ${text(v, 'name')} created`,
  },
  {
    id: 'create-task-definition',
    label: 'Create task definition',
    description: 'Says which container to run and how much CPU and memory it gets.',
    fields: [
      { name: 'family', label: 'Family', placeholder: 'web' },
      { name: 'image', label: 'Container image', default: 'public.ecr.aws/docker/library/nginx:alpine' },
      { name: 'port', label: 'Container port', type: 'number', optional: true, default: '80' },
      { name: 'cpu', label: 'CPU units', type: 'select', options: options('256', '512', '1024'), default: '256' },
      { name: 'memory', label: 'Memory (MiB)', type: 'select', options: options('512', '1024', '2048'), default: '512' },
      { name: 'command', label: 'Command', optional: true, description: 'Separated by spaces. Leave it empty to use the image’s own.' },
    ],
    run: (v, call) =>
      call('ecs', 'RegisterTaskDefinition', {
        family: text(v, 'family'),
        networkMode: 'awsvpc',
        requiresCompatibilities: ['FARGATE'],
        cpu: text(v, 'cpu'),
        memory: text(v, 'memory'),
        containerDefinitions: [
          clean({
            name: text(v, 'family'),
            image: text(v, 'image'),
            essential: true,
            command: text(v, 'command') ? text(v, 'command').split(/\s+/) : undefined,
            portMappings: num(v, 'port') ? [{ containerPort: num(v, 'port'), protocol: 'tcp' }] : undefined,
          }),
        ],
      }),
    result: (out) => `Task definition ${out.taskDefinition?.family ?? ''}:${out.taskDefinition?.revision ?? ''} created`,
  },
  {
    id: 'create-service',
    label: 'Create service',
    description: 'Keeps a number of copies of a task running.',
    fields: [
      { name: 'cluster', label: 'Cluster', type: 'select', source: more.ecsClusters },
      { name: 'name', label: 'Service name' },
      { name: 'definition', label: 'Task definition', type: 'select', source: more.taskDefinitions },
      { name: 'count', label: 'Desired tasks', type: 'number', default: '1' },
      subnetsField,
      groupsField,
    ],
    run: (v, call) =>
      call('ecs', 'CreateService', {
        cluster: text(v, 'cluster'),
        serviceName: text(v, 'name'),
        taskDefinition: text(v, 'definition'),
        desiredCount: num(v, 'count'),
        launchType: 'FARGATE',
        networkConfiguration: network(list(v, 'subnets'), list(v, 'groups')),
      }),
    result: (_out, v) => `Service ${text(v, 'name')} created`,
  },
  {
    id: 'run-task',
    label: 'Run task',
    other: true,
    description: 'Runs a task once, without a service.',
    fields: [
      { name: 'cluster', label: 'Cluster', type: 'select', source: more.ecsClusters },
      { name: 'definition', label: 'Task definition', type: 'select', source: more.taskDefinitions },
      subnetsField,
      groupsField,
    ],
    run: async (v, call) => {
      const out = await call('ecs', 'RunTask', {
        cluster: text(v, 'cluster'),
        taskDefinition: text(v, 'definition'),
        count: 1,
        launchType: 'FARGATE',
        networkConfiguration: network(list(v, 'subnets'), list(v, 'groups')),
      })
      if (out.failures?.length) throw new Error(out.failures[0].reason ?? 'The task did not start.')
      return out
    },
    result: () => 'Task started',
  },
]

const eks: CreateAction[] = [
  {
    id: 'create-cluster',
    label: 'Create cluster',
    description: 'A managed Kubernetes cluster. It takes a few minutes to become active.',
    fields: [{ name: 'name', label: 'Cluster name' }, roleField('The role the cluster works with.'), subnetsField],
    run: (v, call) => call('eks', 'CreateCluster', { name: text(v, 'name'), roleArn: text(v, 'role'), resourcesVpcConfig: { subnetIds: list(v, 'subnets') } }),
    result: (_out, v) => `Cluster ${text(v, 'name')} is being created`,
  },
]

const elasticache: CreateAction[] = [
  {
    id: 'create-cache-cluster',
    label: 'Create cache',
    fields: [
      { name: 'id', label: 'Cache name' },
      { name: 'engine', label: 'Engine', type: 'select', options: options('redis', 'memcached'), default: 'redis' },
      { name: 'node', label: 'Node type', type: 'select', options: options('cache.t3.micro', 'cache.t3.small', 'cache.m5.large'), default: 'cache.t3.micro' },
    ],
    run: (v, call) =>
      call('elasticache', 'CreateCacheCluster', { CacheClusterId: text(v, 'id'), Engine: text(v, 'engine'), CacheNodeType: text(v, 'node'), NumCacheNodes: 1 }),
    result: (_out, v) => `Cache ${text(v, 'id')} is being created`,
  },
]

const efs: CreateAction[] = [
  {
    id: 'create-file-system',
    label: 'Create file system',
    description: 'Storage many instances can share.',
    fields: [
      { name: 'name', label: 'Name' },
      { name: 'encrypted', label: 'Encrypt the data', type: 'checkbox', default: true },
    ],
    run: (v, call) =>
      call('efs', 'CreateFileSystem', { CreationToken: `${Date.now()}`, Encrypted: v.encrypted === true, Tags: [{ Key: 'Name', Value: text(v, 'name') }] }),
    result: (out) => `File system ${out.FileSystemId ?? ''} created`,
  },
  {
    id: 'create-mount-target',
    label: 'Create mount target',
    description: 'Lets the instances of a subnet reach the file system.',
    fields: [
      { name: 'fs', label: 'File system', type: 'select', source: more.fileSystems },
      { name: 'subnet', label: 'Subnet', type: 'select', source: ec2Sources.subnets },
    ],
    run: (v, call) => call('efs', 'CreateMountTarget', { FileSystemId: text(v, 'fs'), SubnetId: text(v, 'subnet') }),
    result: (out) => `Mount target ${out.MountTargetId ?? ''} created`,
  },
]

const emr: CreateAction[] = [
  {
    id: 'create-cluster',
    label: 'Create cluster',
    fields: [
      { name: 'name', label: 'Cluster name' },
      { name: 'release', label: 'Release', default: 'emr-7.1.0' },
      { name: 'type', label: 'Instance type', default: 'm5.xlarge' },
      { name: 'count', label: 'Instances', type: 'number', default: '1' },
      { name: 'profile', label: 'Instance profile', default: 'EMR_EC2_DefaultRole' },
      { name: 'service', label: 'Service role', default: 'EMR_DefaultRole' },
    ],
    run: (v, call) =>
      call('emr', 'RunJobFlow', {
        Name: text(v, 'name'),
        ReleaseLabel: text(v, 'release'),
        Applications: [{ Name: 'Spark' }],
        JobFlowRole: text(v, 'profile'),
        ServiceRole: text(v, 'service'),
        Instances: { MasterInstanceType: text(v, 'type'), SlaveInstanceType: text(v, 'type'), InstanceCount: num(v, 'count'), KeepJobFlowAliveWhenNoSteps: true },
      }),
    result: (out) => `Cluster ${out.JobFlowId ?? ''} created`,
  },
]

const opensearch: CreateAction[] = [
  {
    id: 'create-domain',
    label: 'Create domain',
    description:
      'A search cluster. The first time, Floci downloads a 2 GB image and this form can show an error before it ends. The domain is still created: wait a few minutes and refresh the page.',
    fields: [
      { name: 'name', label: 'Domain name', description: 'Lower case, 3 to 28 characters.' },
      { name: 'version', label: 'Engine version', default: 'OpenSearch_2.11' },
      { name: 'size', label: 'Storage (GiB)', type: 'number', default: '10' },
    ],
    run: (v, call) =>
      call('opensearch', 'CreateDomain', {
        DomainName: text(v, 'name'),
        EngineVersion: text(v, 'version'),
        ClusterConfig: { InstanceType: 't3.small.search', InstanceCount: 1 },
        EBSOptions: { EBSEnabled: true, VolumeType: 'gp3', VolumeSize: num(v, 'size') },
      }),
    result: (_out, v) => `Domain ${text(v, 'name')} is being created`,
  },
]

const firehose: CreateAction[] = [
  {
    id: 'create-delivery-stream',
    label: 'Create stream to S3',
    description: 'Collects records and saves them in a bucket.',
    fields: [
      { name: 'name', label: 'Stream name' },
      { name: 'bucket', label: 'Bucket', type: 'select', source: shared.buckets },
      { name: 'prefix', label: 'Prefix', optional: true, placeholder: 'events/' },
      roleField('The role that writes to the bucket.'),
    ],
    run: (v, call) =>
      call('firehose', 'CreateDeliveryStream', {
        DeliveryStreamName: text(v, 'name'),
        DeliveryStreamType: 'DirectPut',
        ExtendedS3DestinationConfiguration: clean({
          RoleARN: text(v, 'role'),
          BucketARN: `arn:aws:s3:::${text(v, 'bucket')}`,
          Prefix: text(v, 'prefix'),
          BufferingHints: { SizeInMBs: 1, IntervalInSeconds: 60 },
        }),
      }),
    result: (_out, v) => `Stream ${text(v, 'name')} created`,
  },
  {
    id: 'put-record',
    label: 'Send a record',
    other: true,
    fields: [
      { name: 'stream', label: 'Stream', type: 'select', source: more.deliveryStreams },
      { name: 'data', label: 'Data', type: 'textarea', rows: 4 },
    ],
    run: (v, call) =>
      call('firehose', 'PutRecord', { DeliveryStreamName: text(v, 'stream'), Record: { Data: { $base64: btoa(unescape(encodeURIComponent(`${text(v, 'data')}\n`))) } } }),
    result: () => 'Record sent',
  },
]

const glue: CreateAction[] = [
  {
    id: 'create-database',
    label: 'Create database',
    fields: [
      { name: 'name', label: 'Database name' },
      { name: 'description', label: 'Description', optional: true },
    ],
    run: (v, call) => call('glue', 'CreateDatabase', { DatabaseInput: clean({ Name: text(v, 'name'), Description: text(v, 'description') }) }),
    result: (_out, v) => `Database ${text(v, 'name')} created`,
  },
  {
    id: 'create-crawler',
    label: 'Create crawler',
    description: 'Reads the files of a bucket and works out their tables.',
    fields: [
      { name: 'name', label: 'Crawler name' },
      { name: 'database', label: 'Database', type: 'select', source: more.glueDatabases },
      { name: 'bucket', label: 'Bucket', type: 'select', source: shared.buckets },
      { name: 'prefix', label: 'Folder', optional: true },
      roleField('The role that reads the bucket.'),
    ],
    run: (v, call) =>
      call('glue', 'CreateCrawler', {
        Name: text(v, 'name'),
        Role: text(v, 'role'),
        DatabaseName: text(v, 'database'),
        Targets: { S3Targets: [{ Path: `s3://${text(v, 'bucket')}/${text(v, 'prefix')}` }] },
      }),
    result: (_out, v) => `Crawler ${text(v, 'name')} created`,
  },
]

const kafka: CreateAction[] = [
  {
    id: 'create-cluster',
    label: 'Create cluster',
    description: 'A managed Kafka cluster. It takes a few minutes to become active.',
    fields: [
      { name: 'name', label: 'Cluster name' },
      { name: 'version', label: 'Kafka version', default: '3.6.0' },
      { name: 'brokers', label: 'Brokers', type: 'number', default: '1', description: 'A multiple of the number of subnets.' },
      subnetsField,
    ],
    run: (v, call) =>
      call('kafka', 'CreateCluster', {
        ClusterName: text(v, 'name'),
        KafkaVersion: text(v, 'version'),
        NumberOfBrokerNodes: num(v, 'brokers'),
        BrokerNodeGroupInfo: { InstanceType: 'kafka.t3.small', ClientSubnets: list(v, 'subnets') },
      }),
    result: (_out, v) => `Cluster ${text(v, 'name')} is being created`,
  },
]

const kinesis: CreateAction[] = [
  {
    id: 'create-stream',
    label: 'Create data stream',
    fields: [
      { name: 'name', label: 'Stream name' },
      { name: 'mode', label: 'Capacity', type: 'select', options: [{ value: 'PROVISIONED', label: 'Provisioned' }, { value: 'ON_DEMAND', label: 'On demand' }], default: 'PROVISIONED' },
      { name: 'shards', label: 'Shards', type: 'number', default: '1', showIf: (v) => v.mode === 'PROVISIONED' },
    ],
    run: (v, call) =>
      call(
        'kinesis',
        'CreateStream',
        clean({ StreamName: text(v, 'name'), ShardCount: v.mode === 'PROVISIONED' ? num(v, 'shards') : undefined, StreamModeDetails: { StreamMode: text(v, 'mode') } }),
      ),
    result: (_out, v) => `Stream ${text(v, 'name')} created`,
  },
  {
    id: 'put-record',
    label: 'Send a record',
    other: true,
    fields: [
      { name: 'stream', label: 'Stream', type: 'select', source: more.streams },
      { name: 'key', label: 'Partition key', default: 'key-1' },
      { name: 'data', label: 'Data', type: 'textarea', rows: 4 },
    ],
    run: (v, call) =>
      call('kinesis', 'PutRecord', { StreamName: text(v, 'stream'), PartitionKey: text(v, 'key'), Data: { $base64: btoa(unescape(encodeURIComponent(text(v, 'data')))) } }),
    result: (out) => `Record saved in ${out.ShardId ?? 'the stream'}`,
  },
]

const pipes: CreateAction[] = [
  {
    id: 'create-pipe',
    label: 'Create pipe',
    description: 'Takes messages from a queue and sends them to a target.',
    fields: [
      { name: 'name', label: 'Pipe name' },
      { name: 'source', label: 'Source queue', type: 'select', source: shared.queueArns },
      { name: 'target', label: 'Target', type: 'select', source: targets },
      roleField('The role that reads the queue and calls the target.'),
    ],
    run: (v, call) => call('pipes', 'CreatePipe', { Name: text(v, 'name'), Source: text(v, 'source'), Target: text(v, 'target'), RoleArn: text(v, 'role') }),
    result: (_out, v) => `Pipe ${text(v, 'name')} created`,
  },
]

const scheduler: CreateAction[] = [
  {
    id: 'create-schedule',
    label: 'Create schedule',
    fields: [
      { name: 'name', label: 'Schedule name' },
      { name: 'group', label: 'Group', type: 'select', source: more.scheduleGroups, default: 'default' },
      { name: 'expression', label: 'When', default: 'rate(5 minutes)', description: 'rate(5 minutes), cron(0 8 * * ? *) or at(2030-01-01T08:00:00).' },
      { name: 'target', label: 'Target', type: 'select', source: targets },
      roleField('The role that calls the target.'),
      { name: 'input', label: 'Message', type: 'textarea', rows: 3, optional: true },
    ],
    run: (v, call) =>
      call('scheduler', 'CreateSchedule', {
        Name: text(v, 'name'),
        GroupName: text(v, 'group'),
        ScheduleExpression: text(v, 'expression'),
        FlexibleTimeWindow: { Mode: 'OFF' },
        Target: clean({ Arn: text(v, 'target'), RoleArn: text(v, 'role'), Input: text(v, 'input') }),
      }),
    result: (_out, v) => `Schedule ${text(v, 'name')} created`,
  },
  {
    id: 'create-schedule-group',
    label: 'Create schedule group',
    fields: [{ name: 'name', label: 'Group name' }],
    run: (v, call) => call('scheduler', 'CreateScheduleGroup', { Name: text(v, 'name') }),
    result: (_out, v) => `Group ${text(v, 'name')} created`,
  },
]

const servicediscovery: CreateAction[] = [
  {
    id: 'create-namespace',
    label: 'Create namespace',
    fields: [
      { name: 'name', label: 'Namespace name', placeholder: 'shop.local' },
      {
        name: 'kind',
        label: 'How it is found',
        type: 'select',
        options: [
          { value: 'http', label: 'API calls only' },
          { value: 'dns', label: 'API calls and DNS inside a VPC' },
        ],
        default: 'http',
      },
      { name: 'vpc', label: 'VPC', type: 'select', source: ec2Sources.vpcs, showIf: (v) => v.kind === 'dns' },
    ],
    run: (v, call) =>
      v.kind === 'dns'
        ? call('servicediscovery', 'CreatePrivateDnsNamespace', { Name: text(v, 'name'), Vpc: text(v, 'vpc') })
        : call('servicediscovery', 'CreateHttpNamespace', { Name: text(v, 'name') }),
    result: (_out, v) => `Namespace ${text(v, 'name')} is being created`,
  },
  {
    id: 'create-service',
    label: 'Create service',
    fields: [
      { name: 'namespace', label: 'Namespace', type: 'select', source: more.namespaces },
      { name: 'name', label: 'Service name' },
    ],
    run: (v, call) => call('servicediscovery', 'CreateService', { Name: text(v, 'name'), NamespaceId: text(v, 'namespace') }),
    result: (_out, v) => `Service ${text(v, 'name')} created`,
  },
]

const ses: CreateAction[] = [
  {
    id: 'verify-identity',
    label: 'Create identity',
    description: 'An address or a domain you can send from.',
    fields: [{ name: 'identity', label: 'Email address or domain', placeholder: 'store@example.com' }],
    run: (v, call) =>
      text(v, 'identity').includes('@')
        ? call('ses', 'VerifyEmailIdentity', { EmailAddress: text(v, 'identity') })
        : call('ses', 'VerifyDomainIdentity', { Domain: text(v, 'identity') }),
    result: (_out, v) => `Identity ${text(v, 'identity')} created`,
  },
  {
    id: 'create-template',
    label: 'Create template',
    fields: [
      { name: 'name', label: 'Template name' },
      { name: 'subject', label: 'Subject', placeholder: 'Hello, {{name}}' },
      { name: 'body', label: 'Text', type: 'textarea', rows: 5 },
    ],
    run: (v, call) => call('ses', 'CreateTemplate', { Template: { TemplateName: text(v, 'name'), SubjectPart: text(v, 'subject'), TextPart: text(v, 'body') } }),
    result: (_out, v) => `Template ${text(v, 'name')} created`,
  },
  {
    id: 'create-configuration-set',
    label: 'Create configuration set',
    fields: [{ name: 'name', label: 'Configuration set name' }],
    run: (v, call) => call('ses', 'CreateConfigurationSet', { ConfigurationSet: { Name: text(v, 'name') } }),
    result: (_out, v) => `Configuration set ${text(v, 'name')} created`,
  },
  {
    id: 'send-email',
    label: 'Send email',
    other: true,
    fields: [
      { name: 'from', label: 'From', type: 'select', source: more.identities },
      { name: 'to', label: 'To' },
      { name: 'subject', label: 'Subject' },
      { name: 'body', label: 'Text', type: 'textarea', rows: 5 },
    ],
    run: (v, call) =>
      call('ses', 'SendEmail', {
        Source: text(v, 'from').includes('@') ? text(v, 'from') : `no-reply@${text(v, 'from')}`,
        Destination: { ToAddresses: [text(v, 'to')] },
        Message: { Subject: { Data: text(v, 'subject') }, Body: { Text: { Data: text(v, 'body') } } },
      }),
    result: () => 'Email sent. It stays in the emulator.',
  },
]

const verifiedpermissions: CreateAction[] = [
  {
    id: 'create-policy-store',
    label: 'Create policy store',
    fields: [{ name: 'description', label: 'Description', optional: true }],
    run: (v, call) => call('verifiedpermissions', 'CreatePolicyStore', clean({ validationSettings: { mode: 'OFF' }, description: text(v, 'description') })),
    result: (out) => `Policy store ${out.policyStoreId ?? ''} created`,
  },
  {
    id: 'create-policy',
    label: 'Create policy',
    fields: [
      { name: 'store', label: 'Policy store', type: 'select', source: more.policyStores },
      { name: 'statement', label: 'Policy (Cedar)', type: 'textarea', rows: 5, monospace: true, default: 'permit (principal, action, resource);' },
    ],
    run: (v, call) => call('verifiedpermissions', 'CreatePolicy', { policyStoreId: text(v, 'store'), definition: { static: { statement: text(v, 'statement') } } }),
    result: (out) => `Policy ${out.policyId ?? ''} created`,
  },
]

const wafv2: CreateAction[] = [
  {
    id: 'create-web-acl',
    label: 'Create web ACL',
    description: 'Filters the web requests that reach your application.',
    fields: [
      { name: 'name', label: 'Name' },
      { name: 'action', label: 'Requests that match no rule', type: 'select', options: options('Allow', 'Block'), default: 'Allow' },
      { name: 'limit', label: 'Block an IP address after this many requests in 5 minutes', type: 'number', optional: true, placeholder: '2000' },
    ],
    run: (v, call) => {
      const visibility = (name: string) => ({ SampledRequestsEnabled: true, CloudWatchMetricsEnabled: true, MetricName: name })
      return call('wafv2', 'CreateWebACL', {
        Name: text(v, 'name'),
        Scope: 'REGIONAL',
        DefaultAction: { [text(v, 'action')]: {} },
        Rules: num(v, 'limit')
          ? [
              {
                Name: 'rate-limit',
                Priority: 0,
                Statement: { RateBasedStatement: { Limit: num(v, 'limit'), AggregateKeyType: 'IP' } },
                Action: { Block: {} },
                VisibilityConfig: visibility('rate-limit'),
              },
            ]
          : [],
        VisibilityConfig: visibility(text(v, 'name')),
      })
    },
    result: (_out, v) => `Web ACL ${text(v, 'name')} created`,
  },
]

const ROWS_SHOWN = 50
/** Waits for a query to end: Athena answers right away and works in the background. */
const queryEnd = async (call: Call, QueryExecutionId: string): Promise<Any> => {
  for (let tries = 0; tries < 60; tries++) {
    const { QueryExecution } = await call('athena', 'GetQueryExecution', { QueryExecutionId })
    if (['SUCCEEDED', 'FAILED', 'CANCELLED'].includes(QueryExecution?.Status?.State)) return QueryExecution
    await new Promise((resolve) => setTimeout(resolve, 1000))
  }
  throw new Error('The query is still running. Its state shows up in Recent queries.')
}

const athena: CreateAction[] = [
  {
    id: 'run-query',
    label: 'Run query',
    description: 'Reads files in S3 with SQL. The first query can take longer while the engine starts.',
    submit: 'Run query',
    fields: [
      { name: 'query', label: 'SQL', type: 'textarea', rows: 6, monospace: true, default: 'SELECT 1 AS one' },
      { name: 'group', label: 'Workgroup', type: 'select', source: more.workGroups, default: 'primary' },
      { name: 'database', label: 'Database', type: 'select', source: more.glueDatabases, optional: true },
      { name: 'bucket', label: 'Bucket for the results', type: 'select', source: shared.buckets },
    ],
    run: async (v, call) => {
      const started = await call(
        'athena',
        'StartQueryExecution',
        clean({
          QueryString: text(v, 'query'),
          WorkGroup: text(v, 'group'),
          QueryExecutionContext: text(v, 'database') ? { Database: text(v, 'database') } : undefined,
          ResultConfiguration: { OutputLocation: `s3://${text(v, 'bucket')}/athena/` },
        }),
      )
      const ended = await queryEnd(call, started.QueryExecutionId)
      if (ended.Status.State !== 'SUCCEEDED') {
        throw new Error(ended.Status.StateChangeReason || `The query ended as ${ended.Status.State}.`)
      }
      const results = await call('athena', 'GetQueryResults', { QueryExecutionId: started.QueryExecutionId, MaxResults: ROWS_SHOWN + 1 })
      return { ended, results }
    },
    result: ({ ended, results }) => {
      const names: string[] = (results.ResultSet?.ResultSetMetadata?.ColumnInfo ?? []).map((column: Any) => column.Name)
      const all: string[][] = (results.ResultSet?.Rows ?? []).map((row: Any) => (row.Data ?? []).map((cell: Any) => cell.VarCharValue ?? 'null'))
      // A SELECT repeats the column names in its first row
      const rows = names.length > 0 && names.every((name, i) => all[0]?.[i] === name) ? all.slice(1) : all
      return {
        message: rows.length === 0 ? 'Query finished without rows' : `Query finished: ${rows.length} ${rows.length === 1 ? 'row' : 'rows'} shown`,
        items: [
          ...rows.map((row, i) => ({ label: `Row ${i + 1}`, value: row.map((cell, j) => `${names[j] ?? j + 1}: ${cell}`).join(', ') })),
          { label: 'Full result in S3', value: ended.ResultConfiguration?.OutputLocation ?? '' },
        ],
      }
    },
  },
  {
    id: 'create-work-group',
    label: 'Create workgroup',
    description: 'Keeps the queries of a team or a project apart.',
    fields: [
      { name: 'name', label: 'Workgroup name' },
      { name: 'bucket', label: 'Bucket for the results', type: 'select', source: shared.buckets },
    ],
    run: (v, call) =>
      call('athena', 'CreateWorkGroup', { Name: text(v, 'name'), Configuration: { ResultConfiguration: { OutputLocation: `s3://${text(v, 'bucket')}/athena/` } } }),
    result: (_out, v) => `Workgroup ${text(v, 'name')} created`,
  },
]

const sagemaker: CreateAction[] = [
  {
    id: 'create-model',
    label: 'Create model',
    fields: [
      { name: 'name', label: 'Model name' },
      { name: 'image', label: 'Inference image' },
      { name: 'data', label: 'Model file in S3', optional: true, placeholder: 's3://my-bucket/model.tar.gz' },
      roleField('The role the model works with.'),
    ],
    run: (v, call) =>
      call('sagemaker', 'CreateModel', {
        ModelName: text(v, 'name'),
        PrimaryContainer: clean({ Image: text(v, 'image'), ModelDataUrl: text(v, 'data') }),
        ExecutionRoleArn: text(v, 'role'),
      }),
    result: (_out, v) => `Model ${text(v, 'name')} created`,
  },
]

const dsql: CreateAction[] = [
  {
    id: 'create-cluster',
    label: 'Create cluster',
    description: 'A serverless SQL database, compatible with PostgreSQL.',
    fields: [
      { name: 'name', label: 'Name' },
      { name: 'protected', label: 'Protect it from deletion', type: 'checkbox' },
    ],
    run: (v, call) => call('dsql', 'CreateCluster', { deletionProtectionEnabled: v.protected === true, tags: { Name: text(v, 'name') } }),
    result: (out) => `Cluster ${out.identifier ?? ''} is being created`,
  },
]

const paymentCryptography: CreateAction[] = [
  {
    id: 'create-key',
    label: 'Create key',
    description: 'A key to protect card data.',
    fields: [
      {
        name: 'usage',
        label: 'Use',
        type: 'select',
        options: [
          { value: 'TR31_C0_CARD_VERIFICATION_KEY', label: 'Card verification (CVV)' },
          { value: 'TR31_P0_PIN_ENCRYPTION_KEY', label: 'PIN encryption' },
          { value: 'TR31_D0_SYMMETRIC_DATA_ENCRYPTION_KEY', label: 'Data encryption' },
        ],
        default: 'TR31_C0_CARD_VERIFICATION_KEY',
      },
    ],
    run: (v, call) => {
      const usage = text(v, 'usage')
      const modes = usage.startsWith('TR31_C0') ? { Generate: true, Verify: true } : { Encrypt: true, Decrypt: true, Wrap: true, Unwrap: true }
      return call('payment-cryptography', 'CreateKey', {
        Exportable: true,
        KeyAttributes: { KeyUsage: usage, KeyClass: 'SYMMETRIC_KEY', KeyAlgorithm: 'TDES_2KEY', KeyModesOfUse: modes },
      })
    },
    result: (out) => `Key ${out.Key?.KeyArn ?? ''} created`,
  },
]

/** Forms by StackPort's service id. */
export const MORE_ACTIONS: Record<string, CreateAction[]> = {
  acm,
  athena,
  apigateway,
  appconfig,
  appsync,
  batch,
  cloudfront,
  codebuild,
  codedeploy,
  codepipeline,
  'cognito-identity': cognitoIdentity,
  'cognito-idp': cognitoIdp,
  dsql,
  ecr,
  ecs,
  eks,
  elasticache,
  elasticfilesystem: efs,
  elasticmapreduce: emr,
  es: opensearch,
  firehose,
  glue,
  kafka,
  kinesis,
  'payment-cryptography': paymentCryptography,
  pipes,
  sagemaker,
  scheduler,
  servicediscovery,
  ses,
  verifiedpermissions,
  wafv2,
}
