// Nube desde cero: forms for EC2, VPC networking and Auto Scaling.
import type { Call, CreateAction, Option } from '../types'
import { clean, list, nameTag, num, tagsOf, text } from '../types'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any

const tagName = (tags: Any[] | undefined) => (tags ?? []).find((tag: Any) => tag.Key === 'Name')?.Value as string | undefined
const named = (id: string, tags: Any[] | undefined, extra?: string): Option => {
  const name = tagName(tags)
  return { value: id, label: name ? `${name} (${id})` : id, description: extra }
}

export const sources = {
  images: async (call: Call): Promise<Option[]> => {
    const out = await call('ec2', 'DescribeImages')
    return (out.Images ?? [])
      .map((image: Any) => ({ value: image.ImageId, label: image.Name ?? image.ImageId, description: image.ImageId }))
      .sort((a: Option, b: Option) => (a.label ?? '').localeCompare(b.label ?? ''))
  },
  zones: async (call: Call): Promise<Option[]> => {
    const out = await call('ec2', 'DescribeAvailabilityZones')
    return (out.AvailabilityZones ?? []).map((zone: Any) => ({ value: zone.ZoneName }))
  },
  vpcs: async (call: Call): Promise<Option[]> => {
    const out = await call('ec2', 'DescribeVpcs')
    return (out.Vpcs ?? []).map((vpc: Any) =>
      named(vpc.VpcId, vpc.Tags, `${vpc.CidrBlock}${vpc.IsDefault ? ' · default VPC' : ''}`),
    )
  },
  subnets: async (call: Call): Promise<Option[]> => {
    const out = await call('ec2', 'DescribeSubnets')
    return (out.Subnets ?? []).map((subnet: Any) =>
      named(subnet.SubnetId, subnet.Tags, `${subnet.CidrBlock} · ${subnet.AvailabilityZone} · ${subnet.VpcId}`),
    )
  },
  securityGroups: async (call: Call): Promise<Option[]> => {
    const out = await call('ec2', 'DescribeSecurityGroups')
    return (out.SecurityGroups ?? []).map((group: Any) => ({
      value: group.GroupId,
      label: `${group.GroupName} (${group.GroupId})`,
      description: group.VpcId,
    }))
  },
  internetGateways: async (call: Call): Promise<Option[]> => {
    const out = await call('ec2', 'DescribeInternetGateways')
    return (out.InternetGateways ?? []).map((gateway: Any) =>
      named(
        gateway.InternetGatewayId,
        gateway.Tags,
        (gateway.Attachments ?? []).map((a: Any) => a.VpcId).join(', ') || 'not attached',
      ),
    )
  },
  routeTables: async (call: Call): Promise<Option[]> => {
    const out = await call('ec2', 'DescribeRouteTables')
    return (out.RouteTables ?? []).map((table: Any) => named(table.RouteTableId, table.Tags, table.VpcId))
  },
  instances: async (call: Call): Promise<Option[]> => {
    const out = await call('ec2', 'DescribeInstances')
    return (out.Reservations ?? [])
      .flatMap((r: Any) => r.Instances ?? [])
      .filter((instance: Any) => instance.State?.Name !== 'terminated')
      .map((instance: Any) => named(instance.InstanceId, instance.Tags, `${instance.InstanceType} · ${instance.State?.Name}`))
  },
  volumes: async (call: Call): Promise<Option[]> => {
    const out = await call('ec2', 'DescribeVolumes')
    return (out.Volumes ?? []).map((volume: Any) =>
      named(volume.VolumeId, volume.Tags, `${volume.Size} GiB ${volume.VolumeType} · ${volume.AvailabilityZone}`),
    )
  },
  snapshots: async (call: Call): Promise<Option[]> => {
    const out = await call('ec2', 'DescribeSnapshots', { OwnerIds: ['self'] })
    return (out.Snapshots ?? []).map((snapshot: Any) => named(snapshot.SnapshotId, snapshot.Tags, `${snapshot.VolumeId} · ${snapshot.Description ?? ''}`))
  },
  keyPairs: async (call: Call): Promise<Option[]> => {
    const out = await call('ec2', 'DescribeKeyPairs')
    return (out.KeyPairs ?? []).map((pair: Any) => ({ value: pair.KeyName, description: pair.KeyPairId }))
  },
  addresses: async (call: Call): Promise<Option[]> => {
    const out = await call('ec2', 'DescribeAddresses')
    return (out.Addresses ?? []).map((address: Any) => ({
      value: address.AllocationId,
      label: address.PublicIp,
      description: address.InstanceId ? `on ${address.InstanceId}` : 'not associated',
    }))
  },
  launchTemplates: async (call: Call): Promise<Option[]> => {
    const out = await call('ec2', 'DescribeLaunchTemplates')
    return (out.LaunchTemplates ?? []).map((template: Any) => ({
      value: template.LaunchTemplateName,
      description: template.LaunchTemplateId,
    }))
  },
  autoScalingGroups: async (call: Call): Promise<Option[]> => {
    const out = await call('autoscaling', 'DescribeAutoScalingGroups')
    return (out.AutoScalingGroups ?? []).map((group: Any) => ({
      value: group.AutoScalingGroupName,
      description: `${(group.Instances ?? []).length} instances · desired ${group.DesiredCapacity}`,
    }))
  },
  autoScalingInstances: async (call: Call): Promise<Option[]> => {
    const out = await call('autoscaling', 'DescribeAutoScalingInstances')
    return (out.AutoScalingInstances ?? []).map((instance: Any) => ({
      value: instance.InstanceId,
      description: `${instance.AutoScalingGroupName} · ${instance.LifecycleState}`,
    }))
  },
  targetGroups: async (call: Call): Promise<Option[]> => {
    const out = await call('elbv2', 'DescribeTargetGroups')
    return (out.TargetGroups ?? []).map((group: Any) => ({
      value: group.TargetGroupArn,
      label: group.TargetGroupName,
      description: `${group.Protocol}:${group.Port}`,
    }))
  },
}

const INSTANCE_TYPES: Option[] = ['t2.micro', 't3.nano', 't3.micro', 't3.small', 't3.medium', 't4g.micro', 'm5.large', 'c5.large'].map(
  (value) => ({ value }),
)
const VOLUME_TYPES: Option[] = ['gp3', 'gp2', 'io1', 'st1', 'sc1'].map((value) => ({ value }))
const PROTOCOLS: Option[] = [
  { value: 'tcp', label: 'TCP' },
  { value: 'udp', label: 'UDP' },
  { value: 'icmp', label: 'ICMP' },
  { value: '-1', label: 'All traffic' },
]

/** "tcp 22 203.0.113.0/24" lines as IpPermissions; the port can be a range like 8000-8080. */
function ingressRules(lines: string) {
  return lines
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [protocol, ports, cidr] = line.split(/\s+/)
      if (!protocol || !cidr) throw new Error(`"${line}" needs a protocol, a port and a source, like: tcp 22 0.0.0.0/0`)
      const [from, to] = (ports ?? '').split('-')
      const all = protocol === '-1' || protocol === 'all'
      return clean({
        IpProtocol: all ? '-1' : protocol,
        FromPort: all ? undefined : Number(from),
        ToPort: all ? undefined : Number(to ?? from),
        IpRanges: [{ CidrIp: cidr }],
      })
    })
}

const tagSpec = (type: string, tags: { Key: string; Value: string }[]) =>
  tags.length ? [{ ResourceType: type, Tags: tags }] : undefined

export const ec2Actions: CreateAction[] = [
  {
    id: 'launch-instance',
    label: 'Launch instance',
    description: 'Starts a virtual server from an image. Its name is saved as the Name tag.',
    fields: [
      { name: 'name', label: 'Name', placeholder: 'my-server' },
      { name: 'image', label: 'Image (AMI)', type: 'select', source: sources.images },
      { name: 'type', label: 'Instance type', type: 'select', options: INSTANCE_TYPES, default: 't3.micro' },
      { name: 'subnet', label: 'Subnet', type: 'select', source: sources.subnets, optional: true, description: 'Leave it empty to use the default VPC.' },
      { name: 'groups', label: 'Security groups', type: 'multiselect', source: sources.securityGroups, optional: true },
      { name: 'keyPair', label: 'Key pair', type: 'select', source: sources.keyPairs, optional: true },
      { name: 'profile', label: 'IAM instance profile', optional: true, placeholder: 'profile name' },
      { name: 'userData', label: 'User data', type: 'textarea', optional: true, rows: 4, monospace: true, placeholder: '#!/bin/sh' },
      { name: 'tags', label: 'Other tags', type: 'tags', optional: true },
    ],
    submit: 'Launch instance',
    run: (v, call) =>
      call(
        'ec2',
        'RunInstances',
        clean({
          ImageId: text(v, 'image'),
          InstanceType: text(v, 'type'),
          MinCount: 1,
          MaxCount: 1,
          SubnetId: text(v, 'subnet'),
          SecurityGroupIds: list(v, 'groups'),
          KeyName: text(v, 'keyPair'),
          IamInstanceProfile: text(v, 'profile') ? { Name: text(v, 'profile') } : undefined,
          UserData: text(v, 'userData') ? btoa(unescape(encodeURIComponent(text(v, 'userData')))) : undefined,
          TagSpecifications: tagSpec('instance', [...nameTag(v), ...tagsOf(v, 'tags')]),
        }),
      ),
    result: (out) => `Instance ${out.Instances?.[0]?.InstanceId ?? ''} launched`,
  },
  {
    id: 'create-vpc',
    label: 'Create VPC',
    description: 'A private network of your own, with an IPv4 address range.',
    fields: [
      { name: 'name', label: 'Name', placeholder: 'my-network' },
      { name: 'cidr', label: 'IPv4 CIDR block', default: '10.0.0.0/16' },
      { name: 'tags', label: 'Other tags', type: 'tags', optional: true },
    ],
    run: (v, call) =>
      call('ec2', 'CreateVpc', clean({ CidrBlock: text(v, 'cidr'), TagSpecifications: tagSpec('vpc', [...nameTag(v), ...tagsOf(v, 'tags')]) })),
    result: (out) => `VPC ${out.Vpc?.VpcId ?? ''} created`,
  },
  {
    id: 'create-subnet',
    label: 'Create subnet',
    description: 'A part of a VPC, inside one Availability Zone.',
    fields: [
      { name: 'name', label: 'Name', placeholder: 'public-a' },
      { name: 'vpc', label: 'VPC', type: 'select', source: sources.vpcs },
      { name: 'cidr', label: 'IPv4 CIDR block', placeholder: '10.0.1.0/24' },
      { name: 'zone', label: 'Availability Zone', type: 'select', source: sources.zones },
      { name: 'publicIp', label: 'Give instances launched here a public IPv4 address', type: 'checkbox' },
      { name: 'tags', label: 'Other tags', type: 'tags', optional: true },
    ],
    run: async (v, call) => {
      const out = await call(
        'ec2',
        'CreateSubnet',
        clean({
          VpcId: text(v, 'vpc'),
          CidrBlock: text(v, 'cidr'),
          AvailabilityZone: text(v, 'zone'),
          TagSpecifications: tagSpec('subnet', [...nameTag(v), ...tagsOf(v, 'tags')]),
        }),
      )
      if (v.publicIp === true) {
        await call('ec2', 'ModifySubnetAttribute', { SubnetId: out.Subnet.SubnetId, MapPublicIpOnLaunch: { Value: true } })
      }
      return out
    },
    result: (out) => `Subnet ${out.Subnet?.SubnetId ?? ''} created`,
  },
  {
    id: 'create-internet-gateway',
    label: 'Create internet gateway',
    description: 'The door between a VPC and the internet. Attach it to a VPC to use it.',
    fields: [
      { name: 'name', label: 'Name', placeholder: 'my-gateway' },
      { name: 'vpc', label: 'Attach to VPC', type: 'select', source: sources.vpcs, optional: true },
    ],
    run: async (v, call) => {
      const out = await call('ec2', 'CreateInternetGateway', clean({ TagSpecifications: tagSpec('internet-gateway', nameTag(v)) }))
      if (text(v, 'vpc')) {
        await call('ec2', 'AttachInternetGateway', { InternetGatewayId: out.InternetGateway.InternetGatewayId, VpcId: text(v, 'vpc') })
      }
      return out
    },
    result: (out, v) =>
      `Internet gateway ${out.InternetGateway?.InternetGatewayId ?? ''} created${text(v, 'vpc') ? ` and attached to ${text(v, 'vpc')}` : ''}`,
  },
  {
    id: 'create-route-table',
    label: 'Create route table',
    description: 'Decides where a subnet’s traffic goes. A route to an internet gateway makes the subnets public.',
    fields: [
      { name: 'name', label: 'Name', placeholder: 'public-routes' },
      { name: 'vpc', label: 'VPC', type: 'select', source: sources.vpcs },
      { name: 'gateway', label: 'Route 0.0.0.0/0 to internet gateway', type: 'select', source: sources.internetGateways, optional: true },
      { name: 'subnets', label: 'Associate subnets', type: 'multiselect', source: sources.subnets, optional: true },
    ],
    run: async (v, call) => {
      const out = await call('ec2', 'CreateRouteTable', clean({ VpcId: text(v, 'vpc'), TagSpecifications: tagSpec('route-table', nameTag(v)) }))
      const id = out.RouteTable.RouteTableId
      if (text(v, 'gateway')) {
        await call('ec2', 'CreateRoute', { RouteTableId: id, DestinationCidrBlock: '0.0.0.0/0', GatewayId: text(v, 'gateway') })
      }
      for (const subnet of list(v, 'subnets')) await call('ec2', 'AssociateRouteTable', { RouteTableId: id, SubnetId: subnet })
      return out
    },
    result: (out) => `Route table ${out.RouteTable?.RouteTableId ?? ''} created`,
  },
  {
    id: 'add-route',
    label: 'Add route',
    other: true,
    fields: [
      { name: 'table', label: 'Route table', type: 'select', source: sources.routeTables },
      { name: 'destination', label: 'Destination', default: '0.0.0.0/0' },
      { name: 'gateway', label: 'Internet gateway', type: 'select', source: sources.internetGateways },
    ],
    run: (v, call) =>
      call('ec2', 'CreateRoute', { RouteTableId: text(v, 'table'), DestinationCidrBlock: text(v, 'destination'), GatewayId: text(v, 'gateway') }),
    result: () => 'Route added',
  },
  {
    id: 'associate-route-table',
    label: 'Associate subnet with route table',
    other: true,
    fields: [
      { name: 'table', label: 'Route table', type: 'select', source: sources.routeTables },
      { name: 'subnet', label: 'Subnet', type: 'select', source: sources.subnets },
    ],
    run: (v, call) => call('ec2', 'AssociateRouteTable', { RouteTableId: text(v, 'table'), SubnetId: text(v, 'subnet') }),
    result: () => 'Subnet associated',
  },
  {
    id: 'create-security-group',
    label: 'Create security group',
    description: 'A firewall for instances. Only the inbound traffic you list is allowed in.',
    fields: [
      { name: 'groupName', label: 'Security group name', placeholder: 'web' },
      { name: 'description', label: 'Description', placeholder: 'Web servers' },
      { name: 'vpc', label: 'VPC', type: 'select', source: sources.vpcs },
      {
        name: 'rules',
        label: 'Inbound rules',
        type: 'textarea',
        optional: true,
        rows: 4,
        monospace: true,
        placeholder: 'tcp 80 0.0.0.0/0\ntcp 22 203.0.113.10/32',
        description: 'One per line: protocol, port or range, and source CIDR.',
      },
      { name: 'tags', label: 'Tags', type: 'tags', optional: true },
    ],
    run: async (v, call) => {
      const rules = ingressRules(text(v, 'rules'))
      const out = await call(
        'ec2',
        'CreateSecurityGroup',
        clean({
          GroupName: text(v, 'groupName'),
          Description: text(v, 'description'),
          VpcId: text(v, 'vpc'),
          TagSpecifications: tagSpec('security-group', tagsOf(v, 'tags')),
        }),
      )
      if (rules.length) await call('ec2', 'AuthorizeSecurityGroupIngress', { GroupId: out.GroupId, IpPermissions: rules })
      return out
    },
    result: (out) => `Security group ${out.GroupId ?? ''} created`,
  },
  {
    id: 'add-inbound-rule',
    label: 'Add inbound rule',
    other: true,
    fields: [
      { name: 'group', label: 'Security group', type: 'select', source: sources.securityGroups },
      { name: 'protocol', label: 'Protocol', type: 'select', options: PROTOCOLS, default: 'tcp' },
      { name: 'port', label: 'Port or range', placeholder: '443', showIf: (v) => v.protocol !== '-1' },
      { name: 'source', label: 'Source CIDR', default: '0.0.0.0/0' },
    ],
    run: (v, call) =>
      call('ec2', 'AuthorizeSecurityGroupIngress', {
        GroupId: text(v, 'group'),
        IpPermissions: ingressRules(`${text(v, 'protocol')} ${text(v, 'port') || '0'} ${text(v, 'source')}`),
      }),
    result: () => 'Inbound rule added',
  },
  {
    id: 'create-volume',
    label: 'Create volume',
    description: 'A block storage disk (EBS) in one Availability Zone.',
    fields: [
      { name: 'name', label: 'Name', optional: true },
      { name: 'zone', label: 'Availability Zone', type: 'select', source: sources.zones },
      { name: 'size', label: 'Size (GiB)', type: 'number', default: '8' },
      { name: 'volumeType', label: 'Volume type', type: 'select', options: VOLUME_TYPES, default: 'gp3' },
      { name: 'tags', label: 'Other tags', type: 'tags', optional: true },
    ],
    run: (v, call) =>
      call(
        'ec2',
        'CreateVolume',
        clean({
          AvailabilityZone: text(v, 'zone'),
          Size: num(v, 'size'),
          VolumeType: text(v, 'volumeType'),
          TagSpecifications: tagSpec('volume', [...nameTag(v), ...tagsOf(v, 'tags')]),
        }),
      ),
    result: (out) => `Volume ${out.VolumeId ?? ''} created`,
  },
  {
    id: 'create-snapshot',
    label: 'Create snapshot',
    description: 'A point-in-time backup of a volume, kept in S3.',
    fields: [
      { name: 'volume', label: 'Volume', type: 'select', source: sources.volumes },
      { name: 'description', label: 'Description', optional: true },
      { name: 'tags', label: 'Tags', type: 'tags', optional: true },
    ],
    run: (v, call) =>
      call(
        'ec2',
        'CreateSnapshot',
        clean({ VolumeId: text(v, 'volume'), Description: text(v, 'description'), TagSpecifications: tagSpec('snapshot', tagsOf(v, 'tags')) }),
      ),
    result: (out) => `Snapshot ${out.SnapshotId ?? ''} started`,
  },
  {
    id: 'create-key-pair',
    label: 'Create key pair',
    description: 'To connect to an instance over SSH. The private key is shown only once.',
    fields: [{ name: 'name', label: 'Key pair name' }],
    run: (v, call) => call('ec2', 'CreateKeyPair', { KeyName: text(v, 'name') }),
    result: (out) => ({ message: `Key pair ${out.KeyName ?? ''} created. Copy the private key now.`, items: [{ label: 'Private key', value: out.KeyMaterial ?? '', secret: true }] }),
  },
  {
    id: 'allocate-address',
    label: 'Allocate Elastic IP address',
    description: 'A public address that stays yours, even if you stop the instance.',
    fields: [{ name: 'instance', label: 'Associate with instance', type: 'select', source: sources.instances, optional: true }],
    run: async (v, call) => {
      const out = await call('ec2', 'AllocateAddress', { Domain: 'vpc' })
      if (text(v, 'instance')) await call('ec2', 'AssociateAddress', { AllocationId: out.AllocationId, InstanceId: text(v, 'instance') })
      return out
    },
    result: (out) => `Elastic IP address ${out.PublicIp ?? ''} allocated`,
  },
  {
    id: 'attach-volume',
    label: 'Attach volume to an instance',
    other: true,
    fields: [
      { name: 'volume', label: 'Volume', type: 'select', source: sources.volumes },
      { name: 'instance', label: 'Instance', type: 'select', source: sources.instances, description: 'In the same Availability Zone as the volume.' },
      { name: 'device', label: 'Device name', default: '/dev/sdf' },
    ],
    run: (v, call) => call('ec2', 'AttachVolume', { VolumeId: text(v, 'volume'), InstanceId: text(v, 'instance'), Device: text(v, 'device') }),
    result: () => 'Volume attached',
  },
  {
    id: 'create-launch-template',
    label: 'Create launch template',
    description: 'Saves how to launch an instance, so Auto Scaling can launch the same one again.',
    fields: [
      { name: 'templateName', label: 'Launch template name', placeholder: 'web-template' },
      { name: 'image', label: 'Image (AMI)', type: 'select', source: sources.images },
      { name: 'type', label: 'Instance type', type: 'select', options: INSTANCE_TYPES, default: 't3.micro' },
      { name: 'groups', label: 'Security groups', type: 'multiselect', source: sources.securityGroups, optional: true },
      { name: 'userData', label: 'User data', type: 'textarea', optional: true, rows: 4, monospace: true },
    ],
    run: (v, call) =>
      call('ec2', 'CreateLaunchTemplate', {
        LaunchTemplateName: text(v, 'templateName'),
        LaunchTemplateData: clean({
          ImageId: text(v, 'image'),
          InstanceType: text(v, 'type'),
          SecurityGroupIds: list(v, 'groups'),
          UserData: text(v, 'userData') ? btoa(unescape(encodeURIComponent(text(v, 'userData')))) : undefined,
        }),
      }),
    result: (out) => `Launch template ${out.LaunchTemplate?.LaunchTemplateId ?? ''} created`,
  },
  {
    id: 'create-auto-scaling-group',
    label: 'Create Auto Scaling group',
    description: 'Keeps a number of instances running from a launch template, and replaces the ones that fail.',
    fields: [
      { name: 'groupName', label: 'Auto Scaling group name', placeholder: 'web-group' },
      { name: 'template', label: 'Launch template', type: 'select', source: sources.launchTemplates },
      { name: 'subnets', label: 'Subnets', type: 'multiselect', source: sources.subnets, description: 'Choose subnets in different zones.' },
      { name: 'min', label: 'Minimum capacity', type: 'number', default: '1' },
      { name: 'desired', label: 'Desired capacity', type: 'number', default: '2' },
      { name: 'max', label: 'Maximum capacity', type: 'number', default: '4' },
      { name: 'targetGroup', label: 'Load balancer target group', type: 'select', source: sources.targetGroups, optional: true },
    ],
    run: (v, call) =>
      call(
        'autoscaling',
        'CreateAutoScalingGroup',
        clean({
          AutoScalingGroupName: text(v, 'groupName'),
          LaunchTemplate: { LaunchTemplateName: text(v, 'template'), Version: '$Latest' },
          VPCZoneIdentifier: list(v, 'subnets').join(','),
          MinSize: num(v, 'min'),
          DesiredCapacity: num(v, 'desired'),
          MaxSize: num(v, 'max'),
          TargetGroupARNs: text(v, 'targetGroup') ? [text(v, 'targetGroup')] : undefined,
        }),
      ),
    result: (_out, v) => `Auto Scaling group ${text(v, 'groupName')} created`,
  },
  {
    id: 'set-desired-capacity',
    label: 'Change desired capacity',
    other: true,
    fields: [
      { name: 'group', label: 'Auto Scaling group', type: 'select', source: sources.autoScalingGroups },
      { name: 'desired', label: 'Desired capacity', type: 'number' },
    ],
    run: (v, call) => call('autoscaling', 'SetDesiredCapacity', { AutoScalingGroupName: text(v, 'group'), DesiredCapacity: num(v, 'desired') }),
    result: () => 'Desired capacity changed',
  },
  {
    id: 'terminate-group-instance',
    label: 'Terminate an instance of a group',
    other: true,
    description: 'The group notices it is missing and launches a replacement.',
    fields: [
      { name: 'instance', label: 'Instance', type: 'select', source: sources.autoScalingInstances },
      { name: 'decrement', label: 'Also lower the desired capacity, so it is not replaced', type: 'checkbox' },
    ],
    run: (v, call) =>
      call('autoscaling', 'TerminateInstanceInAutoScalingGroup', {
        InstanceId: text(v, 'instance'),
        ShouldDecrementDesiredCapacity: v.decrement === true,
      }),
    result: () => 'Instance terminating',
  },
  {
    id: 'scaling-policy',
    label: 'Add target tracking policy',
    other: true,
    description: 'The group adds or removes instances to keep a metric near a target.',
    fields: [
      { name: 'group', label: 'Auto Scaling group', type: 'select', source: sources.autoScalingGroups },
      { name: 'policyName', label: 'Policy name', placeholder: 'cpu-at-50' },
      {
        name: 'metric',
        label: 'Metric',
        type: 'select',
        options: [
          { value: 'ASGAverageCPUUtilization', label: 'Average CPU utilization' },
          { value: 'ASGAverageNetworkIn', label: 'Average network in' },
          { value: 'ASGAverageNetworkOut', label: 'Average network out' },
        ],
        default: 'ASGAverageCPUUtilization',
      },
      { name: 'target', label: 'Target value', type: 'number', default: '50' },
    ],
    run: (v, call) =>
      call('autoscaling', 'PutScalingPolicy', {
        AutoScalingGroupName: text(v, 'group'),
        PolicyName: text(v, 'policyName'),
        PolicyType: 'TargetTrackingScaling',
        TargetTrackingConfiguration: { PredefinedMetricSpecification: { PredefinedMetricType: text(v, 'metric') }, TargetValue: num(v, 'target') },
      }),
    result: () => 'Scaling policy added',
  },
  {
    id: 'add-tags',
    label: 'Add tags to a resource',
    other: true,
    fields: [
      { name: 'resource', label: 'Resource ID', placeholder: 'vpc-…, i-…, subnet-…, vol-…' },
      { name: 'tags', label: 'Tags', type: 'tags' },
    ],
    run: (v, call) => call('ec2', 'CreateTags', { Resources: [text(v, 'resource')], Tags: tagsOf(v, 'tags') }),
    result: () => 'Tags added',
  },
]
