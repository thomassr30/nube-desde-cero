// Nube desde cero: the forms each service page offers, by StackPort's service id.
import type { CreateAction } from '../types'
import { ec2Actions } from './ec2'
import { iamActions, kmsActions } from './iam'
import { MORE_ACTIONS } from './more'
import {
  budgetsActions,
  cloudformationActions,
  cloudtrailActions,
  configActions,
  elbActions,
  eventsActions,
  lambdaActions,
  logsActions,
  monitoringActions,
  organizationsActions,
  rdsActions,
  route53Actions,
  s3Actions,
  secretsActions,
  ssmActions,
  stepFunctionsActions,
} from './services'

export const CREATE_ACTIONS: Record<string, CreateAction[]> = {
  ...MORE_ACTIONS,
  budgets: budgetsActions,
  cloudformation: cloudformationActions,
  cloudtrail: cloudtrailActions,
  config: configActions,
  ec2: ec2Actions,
  elasticloadbalancing: elbActions,
  events: eventsActions,
  iam: iamActions,
  kms: kmsActions,
  lambda: lambdaActions,
  logs: logsActions,
  monitoring: monitoringActions,
  organizations: organizationsActions,
  rds: rdsActions,
  route53: route53Actions,
  s3: s3Actions,
  secretsmanager: secretsActions,
  ssm: ssmActions,
  stepfunctions: stepFunctionsActions,
}

export { DELETE_ACTIONS } from './remove'
