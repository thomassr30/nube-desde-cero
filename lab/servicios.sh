# Lista de chequeos de la Fase 0.
# Formato: chk "Nombre" "Categoria" tipo 'comando de creacion' ['comando de verificacion']
#   estado   -> crea un recurso; tras reiniciar se verifica si sigue existiendo
#   consulta -> solo comprueba que la API responde
#   pesado   -> arranca contenedores reales; solo corre con --completo
# Variables disponibles en los comandos: $OBJ (floci|oficial), $TMP, $A (archivos), $CUENTA.
# shellcheck disable=SC2016

SEG="Seguridad e identidad"
COM="Cómputo"
ALM="Almacenamiento"
BD="Bases de datos"
RED="Redes y entrega de contenido"
INT="Integración de aplicaciones"
GES="Gestión y gobierno"
ANA="Analítica"
IA="Inteligencia artificial"
MIG="Migración y transferencia"
DEV="Herramientas de desarrollo"
FAC="Facturación y soporte"

# ---------- Seguridad e identidad ----------
chk "STS: identidad de la llamada" "$SEG" consulta \
  'aws sts get-caller-identity'

chk "IAM: usuarios y grupos" "$SEG" estado \
  'aws iam create-user --user-name lab-ana && aws iam create-group --group-name lab-devs && aws iam add-user-to-group --user-name lab-ana --group-name lab-devs' \
  'aws iam get-group --group-name lab-devs --query "Users[].UserName" --output text | grep lab-ana'

chk "IAM: roles y políticas propias" "$SEG" estado \
  'aws iam create-role --role-name lab-rol-lambda --assume-role-policy-document file://$A/confianza-lambda.json && aws iam create-policy --policy-name lab-politica-lectura --policy-document file://$A/politica-lectura.json && aws iam attach-role-policy --role-name lab-rol-lambda --policy-arn arn:aws:iam::$CUENTA:policy/lab-politica-lectura' \
  'aws iam list-attached-role-policies --role-name lab-rol-lambda --query "AttachedPolicies[].PolicyName" --output text | grep lab-politica-lectura'

chk "IAM: llaves de acceso y política administrada" "$SEG" estado \
  'aws iam create-user --user-name lab-lector && aws iam attach-user-policy --user-name lab-lector --policy-arn arn:aws:iam::aws:policy/AmazonS3ReadOnlyAccess && aws iam create-access-key --user-name lab-lector --query "AccessKey.[AccessKeyId,SecretAccessKey]" --output text > $TMP/lector.llaves && chmod 600 $TMP/lector.llaves' \
  'aws iam list-access-keys --user-name lab-lector --query "AccessKeyMetadata[].AccessKeyId" --output text | grep "$(cut -f1 $TMP/lector.llaves)"'

chk "IAM: política de contraseñas de la cuenta" "$SEG" estado \
  'aws iam update-account-password-policy --minimum-password-length 14 --require-symbols --require-numbers' \
  'aws iam get-account-password-policy --query "PasswordPolicy.MinimumPasswordLength" --output text | grep 14'

chk "IAM: dispositivo MFA virtual" "$SEG" estado \
  'aws iam create-virtual-mfa-device --virtual-mfa-device-name lab-mfa --outfile $TMP/mfa.png --bootstrap-method QRCodePNG' \
  'aws iam list-virtual-mfa-devices --query "VirtualMFADevices[].SerialNumber" --output text | grep lab-mfa'

chk "KMS: llaves de cifrado" "$SEG" estado \
  'aws kms create-key --description lab-llave --query KeyMetadata.KeyId --output text > $TMP/kms.id' \
  'aws kms describe-key --key-id "$(cat $TMP/kms.id)" --query KeyMetadata.KeyState --output text | grep Enabled'

chk "Secrets Manager" "$SEG" estado \
  'aws secretsmanager create-secret --name lab/secreto --secret-string valor-de-prueba' \
  'aws secretsmanager get-secret-value --secret-id lab/secreto --query SecretString --output text | grep valor-de-prueba'

chk "ACM: certificados" "$SEG" estado \
  'aws acm request-certificate --domain-name lab.example.com --query CertificateArn --output text > $TMP/acm.arn' \
  'aws acm describe-certificate --certificate-arn "$(cat $TMP/acm.arn)" --query Certificate.DomainName --output text | grep lab.example.com'

chk "Cognito: grupos de usuarios" "$SEG" estado \
  'aws cognito-idp create-user-pool --pool-name lab-usuarios --query UserPool.Id --output text > $TMP/cognito.id' \
  'aws cognito-idp describe-user-pool --user-pool-id "$(cat $TMP/cognito.id)" --query UserPool.Name --output text | grep lab-usuarios'

chk "GuardDuty" "$SEG" estado \
  'aws guardduty create-detector --enable --query DetectorId --output text > $TMP/guardduty.id' \
  'aws guardduty get-detector --detector-id "$(cat $TMP/guardduty.id)" --query Status --output text | grep ENABLED'

chk "WAF" "$SEG" consulta \
  'aws wafv2 list-web-acls --scope REGIONAL'

chk "Shield" "$SEG" consulta \
  'aws shield get-subscription-state'

chk "Inspector" "$SEG" consulta \
  'aws inspector2 batch-get-account-status'

chk "Macie" "$SEG" consulta \
  '(aws macie2 enable-macie >/dev/null 2>&1 || true) && aws macie2 get-macie-session'

chk "Security Hub" "$SEG" estado \
  'aws securityhub enable-security-hub' \
  'aws securityhub describe-hub --query HubArn --output text | grep hub/default'

chk "Artifact: informes de cumplimiento" "$SEG" consulta \
  'aws artifact list-reports --max-results 1'

# ---------- Computo ----------
chk "EC2: regiones y zonas de disponibilidad" "$COM" consulta \
  'aws ec2 describe-regions --query "Regions[].RegionName" --output text | grep us-east-1 && aws ec2 describe-availability-zones --query "AvailabilityZones[].ZoneName" --output text | grep us-east-1a'

chk "EC2: tipos de instancia e imágenes" "$COM" consulta \
  'aws ec2 describe-instance-types --instance-types t3.micro --query "InstanceTypes[0].InstanceType" --output text | grep t3.micro && aws ec2 describe-images --owners amazon --query "Images[0].ImageId" --output text | grep ami-'

chk "EC2: instancia en ejecución" "$COM" pesado \
  'aws ec2 run-instances --image-id "$(aws ec2 describe-images --owners amazon --query "Images[0].ImageId" --output text)" --instance-type t3.micro --query "Instances[0].InstanceId" --output text > $TMP/ec2.id && sleep 5 && aws ec2 describe-instances --instance-ids "$(cat $TMP/ec2.id)" --query "Reservations[0].Instances[0].State.Name" --output text | grep -E "running|pending"' \
  'aws ec2 describe-instances --instance-ids "$(cat $TMP/ec2.id)" --query "Reservations[0].Instances[0].State.Name" --output text | grep -E "running|pending|stopped"'

chk "Lambda: crear función" "$COM" estado \
  'aws lambda create-function --function-name lab-funcion --runtime python3.12 --handler index.handler --role arn:aws:iam::$CUENTA:role/lab-rol-lambda --zip-file fileb://$A/funcion.zip' \
  'aws lambda get-function --function-name lab-funcion --query Configuration.Runtime --output text | grep python3.12'

chk "Lambda: ejecutar función" "$COM" pesado \
  'aws lambda wait function-active-v2 --function-name lab-funcion && aws lambda invoke --function-name lab-funcion --cli-binary-format raw-in-base64-out --payload "{\"nombre\":\"thomas\"}" $TMP/lambda.salida && grep "hola thomas" $TMP/lambda.salida' \
  'aws lambda invoke --function-name lab-funcion --cli-binary-format raw-in-base64-out --payload "{\"nombre\":\"thomas\"}" $TMP/lambda.salida2 && grep "hola thomas" $TMP/lambda.salida2'

chk "Auto Scaling: plantilla de lanzamiento y grupo" "$COM" estado \
  'IMG=$(aws ec2 describe-images --owners amazon --query "Images[0].ImageId" --output text) && aws ec2 create-launch-template --launch-template-name lab-plantilla --launch-template-data "{\"ImageId\":\"$IMG\",\"InstanceType\":\"t3.micro\"}" && aws autoscaling create-auto-scaling-group --auto-scaling-group-name lab-grupo --launch-template LaunchTemplateName=lab-plantilla --min-size 0 --max-size 0 --availability-zones us-east-1a' \
  'aws autoscaling describe-auto-scaling-groups --auto-scaling-group-names lab-grupo --query "AutoScalingGroups[].AutoScalingGroupName" --output text | grep lab-grupo'

chk "Elastic Load Balancing" "$COM" consulta \
  'aws elbv2 describe-load-balancers'

chk "ECS: clúster de contenedores" "$COM" estado \
  'aws ecs create-cluster --cluster-name lab-cluster' \
  'aws ecs describe-clusters --clusters lab-cluster --query "clusters[].status" --output text | grep ACTIVE'

chk "ECR: repositorio de imágenes" "$COM" estado \
  'aws ecr create-repository --repository-name lab/app' \
  'aws ecr describe-repositories --repository-names lab/app --query "repositories[].repositoryName" --output text | grep lab/app'

chk "EKS" "$COM" consulta \
  'aws eks list-clusters'

chk "Elastic Beanstalk" "$COM" estado \
  'aws elasticbeanstalk create-application --application-name lab-app' \
  'aws elasticbeanstalk describe-applications --application-names lab-app --query "Applications[].ApplicationName" --output text | grep lab-app'

chk "Lightsail" "$COM" consulta \
  'aws lightsail get-instances'

chk "Batch" "$COM" consulta \
  'aws batch describe-compute-environments'

# ---------- Almacenamiento ----------
chk "S3: bucket, versionado y objetos" "$ALM" estado \
  'aws s3 mb s3://lab-datos-$OBJ && aws s3api put-bucket-versioning --bucket lab-datos-$OBJ --versioning-configuration Status=Enabled && aws s3 cp $A/hola.txt s3://lab-datos-$OBJ/hola.txt' \
  'aws s3api get-bucket-versioning --bucket lab-datos-$OBJ --query Status --output text | grep Enabled && aws s3 cp s3://lab-datos-$OBJ/hola.txt - | grep "Hola desde el laboratorio"'

chk "S3: clases de almacenamiento y ciclo de vida" "$ALM" estado \
  'aws s3 cp $A/hola.txt s3://lab-datos-$OBJ/historico/hola.txt --storage-class STANDARD_IA && aws s3api put-bucket-lifecycle-configuration --bucket lab-datos-$OBJ --lifecycle-configuration file://$A/ciclo-de-vida.json' \
  'aws s3api head-object --bucket lab-datos-$OBJ --key historico/hola.txt --query StorageClass --output text | grep STANDARD_IA && aws s3api get-bucket-lifecycle-configuration --bucket lab-datos-$OBJ --query "Rules[0].ID" --output text | grep archivar-a-glacier'

chk "EBS: volúmenes e instantáneas" "$ALM" estado \
  'aws ec2 create-volume --size 1 --availability-zone us-east-1a --query VolumeId --output text > $TMP/ebs.id && aws ec2 create-snapshot --volume-id "$(cat $TMP/ebs.id)" --query SnapshotId --output text > $TMP/snap.id' \
  'aws ec2 describe-volumes --volume-ids "$(cat $TMP/ebs.id)" --query "Volumes[0].Size" --output text | grep 1 && aws ec2 describe-snapshots --snapshot-ids "$(cat $TMP/snap.id)" --query "Snapshots[0].SnapshotId" --output text | grep snap-'

chk "EFS: sistema de archivos" "$ALM" estado \
  'aws efs create-file-system --creation-token lab-efs --query FileSystemId --output text > $TMP/efs.id' \
  'aws efs describe-file-systems --file-system-id "$(cat $TMP/efs.id)" --query "FileSystems[0].CreationToken" --output text | grep lab-efs'

chk "FSx" "$ALM" consulta \
  'aws fsx describe-file-systems'

chk "Backup: bóveda de respaldos" "$ALM" estado \
  'aws backup create-backup-vault --backup-vault-name lab-boveda' \
  'aws backup describe-backup-vault --backup-vault-name lab-boveda --query BackupVaultName --output text | grep lab-boveda'

chk "Storage Gateway" "$ALM" consulta \
  'aws storagegateway list-gateways'

# ---------- Bases de datos ----------
chk "DynamoDB: tabla e ítems" "$BD" estado \
  'aws dynamodb create-table --table-name lab-tabla --attribute-definitions AttributeName=pk,AttributeType=S --key-schema AttributeName=pk,KeyType=HASH --billing-mode PAY_PER_REQUEST && aws dynamodb wait table-exists --table-name lab-tabla && aws dynamodb put-item --table-name lab-tabla --item "{\"pk\":{\"S\":\"uno\"},\"dato\":{\"S\":\"persistente\"}}"' \
  'aws dynamodb get-item --table-name lab-tabla --key "{\"pk\":{\"S\":\"uno\"}}" --query Item.dato.S --output text | grep persistente'

chk "RDS: consultar instancias" "$BD" consulta \
  'aws rds describe-db-instances'

chk "RDS: instancia PostgreSQL real" "$BD" pesado \
  'aws rds create-db-instance --db-instance-identifier lab-postgres --engine postgres --db-instance-class db.t3.micro --allocated-storage 20 --master-username labadmin --master-user-password "Lab-$(date +%s)-x" && sleep 20 && aws rds describe-db-instances --db-instance-identifier lab-postgres --query "DBInstances[0].DBInstanceStatus" --output text | grep -E "available|creating"' \
  'aws rds describe-db-instances --db-instance-identifier lab-postgres --query "DBInstances[0].DBInstanceStatus" --output text | grep -E "available|creating|stopped"'

chk "Aurora: consultar clústeres" "$BD" consulta \
  'aws rds describe-db-clusters'

chk "ElastiCache" "$BD" consulta \
  'aws elasticache describe-cache-clusters'

chk "Redshift" "$BD" consulta \
  'aws redshift describe-clusters'

chk "DocumentDB" "$BD" consulta \
  'aws docdb describe-db-clusters'

chk "Neptune" "$BD" consulta \
  'aws neptune describe-db-clusters'

# ---------- Redes ----------
# El rango 10.213.0.0/24 se eligió para no chocar con redes domésticas ni con Docker.
chk "VPC: red, subred y grupo de seguridad" "$RED" estado \
  'aws ec2 create-vpc --cidr-block 10.213.0.0/24 --query Vpc.VpcId --output text > $TMP/vpc.id && aws ec2 create-subnet --vpc-id "$(cat $TMP/vpc.id)" --cidr-block 10.213.0.0/26 --query Subnet.SubnetId --output text > $TMP/subred.id && aws ec2 create-security-group --group-name lab-sg --description Laboratorio --vpc-id "$(cat $TMP/vpc.id)" --query GroupId --output text > $TMP/sg.id && aws ec2 authorize-security-group-ingress --group-id "$(cat $TMP/sg.id)" --protocol tcp --port 443 --cidr 0.0.0.0/0' \
  'aws ec2 describe-subnets --subnet-ids "$(cat $TMP/subred.id)" --query "Subnets[0].CidrBlock" --output text | grep 10.213.0.0/26 && aws ec2 describe-security-groups --group-ids "$(cat $TMP/sg.id)" --query "SecurityGroups[0].IpPermissions[0].ToPort" --output text | grep 443'

chk "VPC: puerta de enlace de internet y ACL de red" "$RED" estado \
  'aws ec2 create-internet-gateway --query InternetGateway.InternetGatewayId --output text > $TMP/igw.id && aws ec2 attach-internet-gateway --internet-gateway-id "$(cat $TMP/igw.id)" --vpc-id "$(cat $TMP/vpc.id)" && aws ec2 create-network-acl --vpc-id "$(cat $TMP/vpc.id)" --query NetworkAcl.NetworkAclId --output text > $TMP/nacl.id' \
  'aws ec2 describe-internet-gateways --internet-gateway-ids "$(cat $TMP/igw.id)" --query "InternetGateways[0].Attachments[0].VpcId" --output text | grep vpc- && aws ec2 describe-network-acls --network-acl-ids "$(cat $TMP/nacl.id)" --query "NetworkAcls[0].NetworkAclId" --output text | grep acl-'

chk "Route 53: zona alojada" "$RED" estado \
  'aws route53 create-hosted-zone --name lab.example.com --caller-reference lab-$OBJ-1 --query HostedZone.Id --output text > $TMP/zona.id' \
  'aws route53 get-hosted-zone --id "$(cat $TMP/zona.id)" --query HostedZone.Name --output text | grep lab.example.com'

chk "CloudFront" "$RED" consulta \
  'aws cloudfront list-distributions'

chk "API Gateway" "$RED" estado \
  'aws apigateway create-rest-api --name lab-api --query id --output text > $TMP/api.id' \
  'aws apigateway get-rest-api --rest-api-id "$(cat $TMP/api.id)" --query name --output text | grep lab-api'

chk "VPN: puerta de enlace privada virtual" "$RED" consulta \
  'aws ec2 describe-vpn-gateways'

chk "Direct Connect" "$RED" consulta \
  'aws directconnect describe-connections'

chk "Global Accelerator" "$RED" consulta \
  'aws globalaccelerator list-accelerators --region us-west-2'

# ---------- Integracion ----------
chk "SQS: cola y mensajes" "$INT" estado \
  'aws sqs create-queue --queue-name lab-cola --query QueueUrl --output text > $TMP/cola.url && aws sqs send-message --queue-url "$(cat $TMP/cola.url)" --message-body mensaje-persistente' \
  'aws sqs get-queue-attributes --queue-url "$(aws sqs get-queue-url --queue-name lab-cola --query QueueUrl --output text)" --attribute-names ApproximateNumberOfMessages --query Attributes.ApproximateNumberOfMessages --output text | grep 1'

chk "SNS: tema y suscripción" "$INT" estado \
  'aws sns create-topic --name lab-tema --query TopicArn --output text > $TMP/tema.arn && aws sns subscribe --topic-arn "$(cat $TMP/tema.arn)" --protocol sqs --notification-endpoint arn:aws:sqs:us-east-1:$CUENTA:lab-cola' \
  'aws sns list-subscriptions-by-topic --topic-arn "$(cat $TMP/tema.arn)" --query "Subscriptions[].Protocol" --output text | grep sqs'

chk "EventBridge: regla programada" "$INT" estado \
  'aws events put-rule --name lab-regla --schedule-expression "rate(5 minutes)"' \
  'aws events describe-rule --name lab-regla --query State --output text | grep ENABLED'

chk "Step Functions: máquina de estados" "$INT" estado \
  'aws stepfunctions create-state-machine --name lab-maquina --definition file://$A/maquina.json --role-arn arn:aws:iam::$CUENTA:role/lab-rol-lambda --query stateMachineArn --output text > $TMP/maquina.arn' \
  'aws stepfunctions describe-state-machine --state-machine-arn "$(cat $TMP/maquina.arn)" --query name --output text | grep lab-maquina'

chk "SES: identidad de correo" "$INT" estado \
  'aws ses verify-email-identity --email-address lab@example.com' \
  'aws ses list-identities --query "Identities" --output text | grep lab@example.com'

chk "Amazon MQ" "$INT" consulta \
  'aws mq list-brokers'

chk "AppSync" "$INT" consulta \
  'aws appsync list-graphql-apis'

# ---------- Gestion y gobierno ----------
chk "CloudWatch: alarmas y métricas" "$GES" estado \
  'aws cloudwatch put-metric-data --namespace Lab --metric-name Visitas --value 5 && aws cloudwatch put-metric-alarm --alarm-name lab-alarma --namespace Lab --metric-name Visitas --statistic Sum --period 60 --evaluation-periods 1 --threshold 100 --comparison-operator GreaterThanThreshold' \
  'aws cloudwatch describe-alarms --alarm-names lab-alarma --query "MetricAlarms[].AlarmName" --output text | grep lab-alarma'

chk "CloudWatch Logs: grupos de registros" "$GES" estado \
  'aws logs create-log-group --log-group-name /lab/app && aws logs create-log-stream --log-group-name /lab/app --log-stream-name principal' \
  'aws logs describe-log-streams --log-group-name /lab/app --query "logStreams[].logStreamName" --output text | grep principal'

chk "CloudTrail: registro de auditoría" "$GES" estado \
  'aws s3 mb s3://lab-auditoria-$OBJ && sed "s/BUCKET/lab-auditoria-$OBJ/g; s/CUENTA/$CUENTA/g" $A/politica-cloudtrail.json > $TMP/politica-cloudtrail.json && aws s3api put-bucket-policy --bucket lab-auditoria-$OBJ --policy file://$TMP/politica-cloudtrail.json && aws cloudtrail create-trail --name lab-rastro --s3-bucket-name lab-auditoria-$OBJ' \
  'aws cloudtrail describe-trails --trail-name-list lab-rastro --query "trailList[].Name" --output text | grep lab-rastro'

chk "CloudFormation: pila desde plantilla" "$GES" estado \
  'aws cloudformation create-stack --stack-name lab-pila --template-body file://$A/plantilla.yaml && sleep 4 && aws cloudformation describe-stacks --stack-name lab-pila --query "Stacks[0].StackStatus" --output text | grep CREATE_COMPLETE' \
  'aws cloudformation describe-stacks --stack-name lab-pila --query "Stacks[0].StackStatus" --output text | grep CREATE_COMPLETE && aws sqs get-queue-url --queue-name lab-cola-cfn'

chk "Systems Manager: Parameter Store" "$GES" estado \
  'aws ssm put-parameter --name /lab/config/modo --type String --value estudio' \
  'aws ssm get-parameter --name /lab/config/modo --query Parameter.Value --output text | grep estudio'

chk "Organizations: organización y cuentas" "$GES" estado \
  'aws organizations create-organization --feature-set ALL' \
  'aws organizations describe-organization --query Organization.FeatureSet --output text | grep ALL'

chk "Config" "$GES" consulta \
  'aws configservice describe-configuration-recorders'

chk "Trusted Advisor" "$GES" consulta \
  'aws support describe-trusted-advisor-checks --language en'

chk "Health Dashboard" "$GES" consulta \
  'aws health describe-events --max-results 10'

chk "Service Quotas" "$GES" consulta \
  'aws service-quotas list-services --max-results 5'

chk "Well-Architected Tool" "$GES" consulta \
  'aws wellarchitected list-lenses'

chk "Control Tower" "$GES" consulta \
  'aws controltower list-landing-zones'

chk "License Manager" "$GES" consulta \
  'aws license-manager list-license-configurations'

chk "Service Catalog" "$GES" consulta \
  'aws servicecatalog list-portfolios'

chk "Compute Optimizer" "$GES" consulta \
  'aws compute-optimizer get-enrollment-status'

chk "Resource Groups y etiquetas" "$GES" consulta \
  'aws resourcegroupstaggingapi get-resources --resources-per-page 5'

# ---------- Analitica ----------
chk "Kinesis: flujo de datos" "$ANA" estado \
  'aws kinesis create-stream --stream-name lab-flujo --shard-count 1' \
  'aws kinesis describe-stream-summary --stream-name lab-flujo --query StreamDescriptionSummary.StreamName --output text | grep lab-flujo'

chk "Glue: catálogo de datos" "$ANA" estado \
  'aws glue create-database --database-input Name=lab_catalogo' \
  'aws glue get-database --name lab_catalogo --query Database.Name --output text | grep lab_catalogo'

chk "Athena" "$ANA" consulta \
  'aws athena list-work-groups'

chk "EMR" "$ANA" consulta \
  'aws emr list-clusters'

chk "OpenSearch" "$ANA" consulta \
  'aws opensearch list-domain-names'

chk "QuickSight" "$ANA" consulta \
  'aws quicksight list-dashboards --aws-account-id $CUENTA'

chk "Data Firehose" "$ANA" consulta \
  'aws firehose list-delivery-streams'

# ---------- Inteligencia artificial ----------
chk "SageMaker" "$IA" consulta \
  'aws sagemaker list-models'

chk "Bedrock" "$IA" consulta \
  'aws bedrock list-foundation-models --query "modelSummaries[0].modelId" --output text'

chk "Rekognition" "$IA" consulta \
  'aws rekognition list-collections'

chk "Polly" "$IA" consulta \
  'aws polly describe-voices --language-code es-MX'

chk "Translate" "$IA" consulta \
  'aws translate translate-text --text "hola" --source-language-code es --target-language-code en'

chk "Comprehend" "$IA" consulta \
  'aws comprehend detect-dominant-language --text "Este es un laboratorio local"'

chk "Transcribe" "$IA" consulta \
  'aws transcribe list-transcription-jobs'

chk "Textract" "$IA" consulta \
  'aws textract detect-document-text --document "{\"Bytes\":\"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==\"}"'

chk "Lex" "$IA" consulta \
  'aws lexv2-models list-bots'

chk "Kendra" "$IA" consulta \
  'aws kendra list-indices'

# ---------- Migracion ----------
chk "Database Migration Service" "$MIG" consulta \
  'aws dms describe-replication-instances'

chk "DataSync" "$MIG" consulta \
  'aws datasync list-tasks'

chk "Transfer Family" "$MIG" consulta \
  'aws transfer list-servers'

chk "Snow Family" "$MIG" consulta \
  'aws snowball list-jobs'

chk "Application Migration Service" "$MIG" consulta \
  'aws mgn describe-source-servers'

# ---------- Herramientas de desarrollo ----------
chk "CodeBuild" "$DEV" consulta \
  'aws codebuild list-projects'

chk "CodePipeline" "$DEV" consulta \
  'aws codepipeline list-pipelines'

chk "CodeDeploy" "$DEV" consulta \
  'aws deploy list-applications'

chk "X-Ray" "$DEV" consulta \
  'aws xray get-sampling-rules'

chk "IoT Core" "$DEV" consulta \
  'aws iot list-things'

chk "WorkSpaces" "$DEV" consulta \
  'aws workspaces describe-workspaces'

# ---------- Facturacion y soporte ----------
chk "Budgets: presupuestos" "$FAC" estado \
  'aws budgets create-budget --account-id $CUENTA --budget "{\"BudgetName\":\"lab-presupuesto\",\"BudgetLimit\":{\"Amount\":\"10\",\"Unit\":\"USD\"},\"TimeUnit\":\"MONTHLY\",\"BudgetType\":\"COST\"}"' \
  'aws budgets describe-budget --account-id $CUENTA --budget-name lab-presupuesto --query Budget.BudgetName --output text | grep lab-presupuesto'

chk "Cost Explorer" "$FAC" consulta \
  'aws ce get-cost-and-usage --time-period Start=2026-11-01,End=2026-12-01 --granularity MONTHLY --metrics UnblendedCost'

chk "Pricing: lista de precios" "$FAC" consulta \
  'aws pricing describe-services --service-code AmazonEC2 --max-items 1'

chk "Support: casos de soporte" "$FAC" consulta \
  'aws support describe-cases'

chk "Cost and Usage Reports" "$FAC" consulta \
  'aws cur describe-report-definitions'

chk "Marketplace" "$FAC" consulta \
  'aws marketplace-catalog list-entities --catalog AWSMarketplace --entity-type SaaSProduct --max-results 1'
