// Nube desde cero: forms for IAM and KMS.
import type { Call, CreateAction, Option } from '../types'
import { clean, parseJson, text } from '../types'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any

/** The AWS managed policies people reach for most; any other can be given by ARN. */
const MANAGED = [
  'AdministratorAccess',
  'PowerUserAccess',
  'ReadOnlyAccess',
  'IAMReadOnlyAccess',
  'AmazonS3FullAccess',
  'AmazonS3ReadOnlyAccess',
  'AmazonEC2FullAccess',
  'AmazonEC2ReadOnlyAccess',
  'AmazonDynamoDBFullAccess',
  'AmazonDynamoDBReadOnlyAccess',
  'AmazonSQSFullAccess',
  'AmazonSNSFullAccess',
  'CloudWatchReadOnlyAccess',
  'service-role/AWSLambdaBasicExecutionRole',
  'service-role/AWSLambdaSQSQueueExecutionRole',
  'service-role/AWS_ConfigRole',
]

export const iamSources = {
  users: async (call: Call): Promise<Option[]> => {
    const out = await call('iam', 'ListUsers')
    return (out.Users ?? []).map((user: Any) => ({ value: user.UserName }))
  },
  groups: async (call: Call): Promise<Option[]> => {
    const out = await call('iam', 'ListGroups')
    return (out.Groups ?? []).map((group: Any) => ({ value: group.GroupName }))
  },
  roles: async (call: Call): Promise<Option[]> => {
    const out = await call('iam', 'ListRoles')
    return (out.Roles ?? [])
      .filter((role: Any) => !(role.Path ?? '').startsWith('/aws-service-role/'))
      .map((role: Any) => ({ value: role.RoleName }))
  },
  roleArns: async (call: Call): Promise<Option[]> => {
    const out = await call('iam', 'ListRoles')
    return (out.Roles ?? [])
      .filter((role: Any) => !(role.Path ?? '').startsWith('/aws-service-role/'))
      .map((role: Any) => ({ value: role.Arn, label: role.RoleName, description: role.Arn }))
  },
  policies: async (call: Call): Promise<Option[]> => {
    const own = await call('iam', 'ListPolicies', { Scope: 'Local' })
    return [
      ...(own.Policies ?? []).map((policy: Any) => ({ value: policy.Arn, label: policy.PolicyName, description: 'Customer managed' })),
      ...MANAGED.map((name) => ({
        value: `arn:aws:iam::aws:policy/${name}`,
        label: name.split('/').pop(),
        description: 'AWS managed',
      })),
    ]
  },
  keys: async (call: Call): Promise<Option[]> => {
    const aliases = await call('kms', 'ListAliases')
    const named = (aliases.Aliases ?? []).filter((alias: Any) => alias.TargetKeyId && !alias.AliasName.startsWith('alias/aws/'))
    return named.map((alias: Any) => ({ value: alias.AliasName, description: alias.TargetKeyId }))
  },
}

const TRUSTED: Option[] = [
  { value: 'lambda.amazonaws.com', label: 'Lambda' },
  { value: 'ec2.amazonaws.com', label: 'EC2' },
  { value: 'states.amazonaws.com', label: 'Step Functions' },
  { value: 'config.amazonaws.com', label: 'AWS Config' },
  { value: 'events.amazonaws.com', label: 'EventBridge' },
  { value: 'ecs-tasks.amazonaws.com', label: 'ECS tasks' },
  { value: 'account', label: 'A user or account (by ARN)' },
  { value: 'custom', label: 'Custom trust policy' },
]

function trustPolicy(trusted: string, principal: string, custom: string): string {
  if (trusted === 'custom') return JSON.stringify(parseJson(custom, 'The trust policy'))
  const who = trusted === 'account' ? { AWS: principal } : { Service: trusted }
  return JSON.stringify({ Version: '2012-10-17', Statement: [{ Effect: 'Allow', Principal: who, Action: 'sts:AssumeRole' }] })
}

const POLICY_EXAMPLE = `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::my-bucket/*"
    }
  ]
}`

export const iamActions: CreateAction[] = [
  {
    id: 'create-user',
    label: 'Create user',
    fields: [
      { name: 'user', label: 'User name' },
      { name: 'group', label: 'Add to group', type: 'select', source: iamSources.groups, optional: true },
    ],
    run: async (v, call) => {
      const out = await call('iam', 'CreateUser', { UserName: text(v, 'user') })
      if (text(v, 'group')) await call('iam', 'AddUserToGroup', { UserName: text(v, 'user'), GroupName: text(v, 'group') })
      return out
    },
    result: (_out, v) => `User ${text(v, 'user')} created`,
  },
  {
    id: 'create-group',
    label: 'Create group',
    fields: [
      { name: 'group', label: 'Group name' },
      { name: 'policy', label: 'Attach policy', type: 'select', source: iamSources.policies, optional: true },
    ],
    run: async (v, call) => {
      const out = await call('iam', 'CreateGroup', { GroupName: text(v, 'group') })
      if (text(v, 'policy')) await call('iam', 'AttachGroupPolicy', { GroupName: text(v, 'group'), PolicyArn: text(v, 'policy') })
      return out
    },
    result: (_out, v) => `Group ${text(v, 'group')} created`,
  },
  {
    id: 'create-role',
    label: 'Create role',
    description: 'An identity that a service or a user takes on for a while. The trust policy says who can take it on.',
    fields: [
      { name: 'role', label: 'Role name' },
      { name: 'trusted', label: 'Who can use it', type: 'select', options: TRUSTED, default: 'lambda.amazonaws.com' },
      {
        name: 'principal',
        label: 'User or account ARN',
        placeholder: 'arn:aws:iam::000000000000:user/ana',
        showIf: (v) => v.trusted === 'account',
      },
      { name: 'trust', label: 'Trust policy', type: 'textarea', rows: 10, showIf: (v) => v.trusted === 'custom' },
      { name: 'policy', label: 'Attach policy', type: 'select', source: iamSources.policies, optional: true },
    ],
    run: async (v, call) => {
      const out = await call('iam', 'CreateRole', {
        RoleName: text(v, 'role'),
        AssumeRolePolicyDocument: trustPolicy(text(v, 'trusted'), text(v, 'principal'), text(v, 'trust')),
      })
      if (text(v, 'policy')) await call('iam', 'AttachRolePolicy', { RoleName: text(v, 'role'), PolicyArn: text(v, 'policy') })
      return out
    },
    result: (out) => ({ message: `Role ${out.Role?.RoleName ?? ''} created`, items: [{ label: 'Role ARN', value: out.Role?.Arn ?? '' }] }),
  },
  {
    id: 'create-policy',
    label: 'Create policy',
    description: 'A customer managed policy, written in JSON.',
    fields: [
      { name: 'policyName', label: 'Policy name' },
      { name: 'description', label: 'Description', optional: true },
      { name: 'document', label: 'Policy document', type: 'textarea', rows: 12, default: POLICY_EXAMPLE },
    ],
    run: (v, call) =>
      call(
        'iam',
        'CreatePolicy',
        clean({
          PolicyName: text(v, 'policyName'),
          Description: text(v, 'description'),
          PolicyDocument: JSON.stringify(parseJson(text(v, 'document'), 'The policy document')),
        }),
      ),
    result: (out) => ({ message: `Policy ${out.Policy?.PolicyName ?? ''} created`, items: [{ label: 'Policy ARN', value: out.Policy?.Arn ?? '' }] }),
  },
  {
    id: 'attach-policy',
    label: 'Attach policy',
    other: true,
    fields: [
      {
        name: 'kind',
        label: 'Attach to',
        type: 'select',
        options: [
          { value: 'user', label: 'User' },
          { value: 'group', label: 'Group' },
          { value: 'role', label: 'Role' },
        ],
        default: 'user',
      },
      { name: 'user', label: 'User', type: 'select', source: iamSources.users, showIf: (v) => v.kind === 'user' },
      { name: 'group', label: 'Group', type: 'select', source: iamSources.groups, showIf: (v) => v.kind === 'group' },
      { name: 'role', label: 'Role', type: 'select', source: iamSources.roles, showIf: (v) => v.kind === 'role' },
      { name: 'policy', label: 'Policy', type: 'select', source: iamSources.policies },
    ],
    run: (v, call) => {
      const policy = text(v, 'policy')
      if (v.kind === 'group') return call('iam', 'AttachGroupPolicy', { GroupName: text(v, 'group'), PolicyArn: policy })
      if (v.kind === 'role') return call('iam', 'AttachRolePolicy', { RoleName: text(v, 'role'), PolicyArn: policy })
      return call('iam', 'AttachUserPolicy', { UserName: text(v, 'user'), PolicyArn: policy })
    },
    result: () => 'Policy attached',
  },
  {
    id: 'add-inline-policy',
    label: 'Add inline policy to a role',
    other: true,
    description: 'A policy that lives inside the role and is deleted with it.',
    fields: [
      { name: 'role', label: 'Role', type: 'select', source: iamSources.roles },
      { name: 'policyName', label: 'Policy name' },
      { name: 'document', label: 'Policy document', type: 'textarea', rows: 12, default: POLICY_EXAMPLE },
    ],
    run: (v, call) =>
      call('iam', 'PutRolePolicy', {
        RoleName: text(v, 'role'),
        PolicyName: text(v, 'policyName'),
        PolicyDocument: JSON.stringify(parseJson(text(v, 'document'), 'The policy document')),
      }),
    result: () => 'Inline policy saved',
  },
  {
    id: 'add-user-to-group',
    label: 'Add user to group',
    other: true,
    fields: [
      { name: 'user', label: 'User', type: 'select', source: iamSources.users },
      { name: 'group', label: 'Group', type: 'select', source: iamSources.groups },
    ],
    run: (v, call) => call('iam', 'AddUserToGroup', { UserName: text(v, 'user'), GroupName: text(v, 'group') }),
    result: () => 'User added to the group',
  },
  {
    id: 'create-access-key',
    label: 'Create access key',
    description: 'The keys a user signs requests with from the CLI. The secret is shown only now.',
    fields: [{ name: 'user', label: 'User', type: 'select', source: iamSources.users }],
    run: (v, call) => call('iam', 'CreateAccessKey', { UserName: text(v, 'user') }),
    result: (out) => ({
      message: `Access key for ${out.AccessKey?.UserName ?? ''} created. Copy the secret now: it isn't shown again.`,
      items: [
        { label: 'Access key ID', value: out.AccessKey?.AccessKeyId ?? '' },
        { label: 'Secret access key', value: out.AccessKey?.SecretAccessKey ?? '', secret: true },
      ],
    }),
  },
  {
    id: 'password-policy',
    label: 'Set password policy',
    other: true,
    description: 'Rules every user password in the account must follow.',
    fields: [
      { name: 'length', label: 'Minimum length', type: 'number', default: '14' },
      { name: 'upper', label: 'Require an uppercase letter', type: 'checkbox', default: true },
      { name: 'lower', label: 'Require a lowercase letter', type: 'checkbox', default: true },
      { name: 'numbers', label: 'Require a number', type: 'checkbox', default: true },
      { name: 'symbols', label: 'Require a symbol', type: 'checkbox', default: true },
      { name: 'maxAge', label: 'Expire passwords after (days)', type: 'number', optional: true },
    ],
    run: (v, call) =>
      call(
        'iam',
        'UpdateAccountPasswordPolicy',
        clean({
          MinimumPasswordLength: Number(text(v, 'length')),
          RequireUppercaseCharacters: v.upper === true,
          RequireLowercaseCharacters: v.lower === true,
          RequireNumbers: v.numbers === true,
          RequireSymbols: v.symbols === true,
          MaxPasswordAge: text(v, 'maxAge') ? Number(text(v, 'maxAge')) : undefined,
        }),
      ),
    result: () => 'Password policy saved',
  },
]

export const kmsActions: CreateAction[] = [
  {
    id: 'create-key',
    label: 'Create key',
    description: 'A symmetric encryption key managed by you.',
    fields: [
      { name: 'alias', label: 'Alias', placeholder: 'my-key', description: 'Saved as alias/<name>.' },
      { name: 'description', label: 'Description', optional: true },
    ],
    run: async (v, call) => {
      const out = await call('kms', 'CreateKey', clean({ Description: text(v, 'description') }))
      const alias = text(v, 'alias').replace(/^alias\//, '')
      await call('kms', 'CreateAlias', { AliasName: `alias/${alias}`, TargetKeyId: out.KeyMetadata.KeyId })
      return out
    },
    result: (out, v) => `Key ${out.KeyMetadata?.KeyId ?? ''} created as alias/${text(v, 'alias').replace(/^alias\//, '')}`,
  },
]
