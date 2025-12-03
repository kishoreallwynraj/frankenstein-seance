import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as apigatewayv2 from 'aws-cdk-lib/aws-apigatewayv2';
import * as apigatewayv2Integrations from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as rds from 'aws-cdk-lib/aws-rds';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as ecs from 'aws-cdk-lib/aws-ecs';
import * as elbv2 from 'aws-cdk-lib/aws-elasticloadbalancingv2';
import * as servicediscovery from 'aws-cdk-lib/aws-servicediscovery';
import * as secretsmanager from 'aws-cdk-lib/aws-secretsmanager';
import * as kms from 'aws-cdk-lib/aws-kms';
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch';
import * as sns from 'aws-cdk-lib/aws-sns';
import * as sqs from 'aws-cdk-lib/aws-sqs';
import * as cloudwatchActions from 'aws-cdk-lib/aws-cloudwatch-actions';

export class FrankensteinStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // VPC for private resources
    const vpc = new ec2.Vpc(this, 'VPC', {
      maxAzs: 2,
      natGateways: 1,
      subnetConfiguration: [
        {
          cidrMask: 24,
          name: 'Public',
          subnetType: ec2.SubnetType.PUBLIC,
        },
        {
          cidrMask: 24,
          name: 'Private',
          subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS,
        },
      ],
    });

    // ========================================
    // KMS Key for Data Encryption
    // ========================================

    // KMS key for encrypting sensitive code content
    const encryptionKey = new kms.Key(this, 'EncryptionKey', {
      description: 'KMS key for encrypting code content in Frankenstein Seance',
      enableKeyRotation: true,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      alias: 'frankenstein-seance-encryption',
    });

    // ========================================
    // RDS PostgreSQL Database
    // ========================================

    // Security group for RDS
    const dbSecurityGroup = new ec2.SecurityGroup(this, 'DatabaseSecurityGroup', {
      vpc,
      description: 'Security group for RDS PostgreSQL instance',
      allowAllOutbound: false,
    });

    // Database credentials secret
    const dbSecret = new secretsmanager.Secret(this, 'DatabaseSecret', {
      secretName: 'frankenstein-seance-db-credentials',
      description: 'Database credentials for Frankenstein Seance RDS instance',
      generateSecretString: {
        secretStringTemplate: JSON.stringify({ username: 'frankenstein_admin' }),
        generateStringKey: 'password',
        excludePunctuation: true,
        includeSpace: false,
        passwordLength: 32,
      },
    });

    // Parameter group for PostgreSQL 15
    const parameterGroup = new rds.ParameterGroup(this, 'DatabaseParameterGroup', {
      engine: rds.DatabaseInstanceEngine.postgres({
        version: rds.PostgresEngineVersion.VER_15,
      }),
      description: 'Parameter group for Frankenstein Seance PostgreSQL 15',
      parameters: {
        'shared_preload_libraries': 'pg_stat_statements',
        'log_statement': 'all',
        'log_min_duration_statement': '1000', // Log queries taking more than 1 second
        'max_connections': '100',
      },
    });

    // RDS PostgreSQL instance
    const database = new rds.DatabaseInstance(this, 'Database', {
      engine: rds.DatabaseInstanceEngine.postgres({
        version: rds.PostgresEngineVersion.VER_15,
      }),
      instanceType: ec2.InstanceType.of(
        ec2.InstanceClass.T4G,
        ec2.InstanceSize.MICRO
      ),
      vpc,
      vpcSubnets: {
        subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS,
      },
      securityGroups: [dbSecurityGroup],
      credentials: rds.Credentials.fromSecret(dbSecret),
      databaseName: 'frankenstein_seance',
      allocatedStorage: 20,
      maxAllocatedStorage: 100,
      storageType: rds.StorageType.GP3,
      storageEncrypted: true,
      
      // Backup configuration
      backupRetention: cdk.Duration.days(7),
      preferredBackupWindow: '03:00-04:00',
      preferredMaintenanceWindow: 'sun:04:00-sun:05:00',
      
      // Monitoring
      monitoringInterval: cdk.Duration.seconds(60),
      enablePerformanceInsights: true,
      performanceInsightRetention: rds.PerformanceInsightRetention.DEFAULT,
      cloudwatchLogsExports: ['postgresql', 'upgrade'],
      
      // High availability (disabled for cost savings in demo)
      multiAz: false,
      
      // Deletion protection (disabled for easy cleanup)
      deletionProtection: false,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      
      // Parameter group
      parameterGroup,
      
      // Auto minor version upgrade
      autoMinorVersionUpgrade: true,
    });

    // ========================================
    // SNS Topic and DLQ for Async Analysis
    // ========================================

    // Dead Letter Queue for failed SNS messages
    const analysisDeadLetterQueue = new sqs.Queue(this, 'AnalysisDeadLetterQueue', {
      queueName: 'frankenstein-analysis-dlq',
      retentionPeriod: cdk.Duration.days(14),
      encryption: sqs.QueueEncryption.KMS_MANAGED,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // SNS Topic for async analysis processing
    const analysisTopic = new sns.Topic(this, 'AnalysisTopic', {
      topicName: 'frankenstein-analysis-queue',
      displayName: 'Frankenstein Analysis Queue',
      // Enable encryption at rest
      masterKey: kms.Alias.fromAliasName(this, 'SnsKey', 'alias/aws/sns'),
    });

    // Note: CloudWatch Alarm for DLQ will be created after the alarm topic is defined
    // This is a forward reference that will be resolved later in the stack

    // S3 bucket for frontend hosting
    // Note: Do NOT enable website hosting (websiteIndexDocument/websiteErrorDocument)
    // as it's incompatible with CloudFront Origin Access Identity (OAI)
    const websiteBucket = new s3.Bucket(this, 'WebsiteBucket', {
      publicReadAccess: false,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
      encryption: s3.BucketEncryption.S3_MANAGED,
    });

    // S3 bucket for uploaded code files
    const codeBucket = new s3.Bucket(this, 'CodeBucket', {
      publicReadAccess: false,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
      encryption: s3.BucketEncryption.S3_MANAGED,
      lifecycleRules: [
        {
          expiration: cdk.Duration.days(30),
          id: 'DeleteOldCode',
        },
      ],
    });

    // CloudFront Origin Access Identity
    const originAccessIdentity = new cloudfront.OriginAccessIdentity(this, 'OAI', {
      comment: 'OAI for Frankenstein Seance website',
    });

    websiteBucket.grantRead(originAccessIdentity);

    // CloudFront distribution for frontend
    const distribution = new cloudfront.Distribution(this, 'Distribution', {
      defaultBehavior: {
        origin: new origins.S3Origin(websiteBucket, {
          originAccessIdentity,
        }),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
        allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD_OPTIONS,
      },
      defaultRootObject: 'index.html',
      errorResponses: [
        {
          httpStatus: 404,
          responseHttpStatus: 200,
          responsePagePath: '/index.html',
          ttl: cdk.Duration.minutes(5),
        },
        {
          httpStatus: 403,
          responseHttpStatus: 200,
          responsePagePath: '/index.html',
          ttl: cdk.Duration.minutes(5),
        },
      ],
      priceClass: cloudfront.PriceClass.PRICE_CLASS_100,
    });

    // CloudWatch Log Group for API Gateway
    const apiLogGroup = new logs.LogGroup(this, 'ApiLogGroup', {
      logGroupName: '/aws/apigateway/frankenstein-seance',
      retention: logs.RetentionDays.ONE_WEEK,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // API Gateway REST API
    const api = new apigateway.RestApi(this, 'Api', {
      restApiName: 'Frankenstein Seance API',
      description: 'API for Frankenstein\'s Séance code analysis',
      deployOptions: {
        stageName: 'prod',
        loggingLevel: apigateway.MethodLoggingLevel.INFO,
        dataTraceEnabled: true,
        metricsEnabled: true,
        accessLogDestination: new apigateway.LogGroupLogDestination(apiLogGroup),
        accessLogFormat: apigateway.AccessLogFormat.jsonWithStandardFields({
          caller: true,
          httpMethod: true,
          ip: true,
          protocol: true,
          requestTime: true,
          resourcePath: true,
          responseLength: true,
          status: true,
          user: true,
        }),
      },
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: [
          'Content-Type',
          'X-Amz-Date',
          'Authorization',
          'X-Api-Key',
          'X-Session-Id',
          'X-Requested-With',
        ],
        maxAge: cdk.Duration.hours(1),
      },
      cloudWatchRole: true,
    });

    // Request validators
    const requestValidator = new apigateway.RequestValidator(this, 'RequestValidator', {
      restApi: api,
      requestValidatorName: 'request-body-validator',
      validateRequestBody: true,
      validateRequestParameters: true,
    });

    // Request models for validation
    const uploadRequestModel = new apigateway.Model(this, 'UploadRequestModel', {
      restApi: api,
      contentType: 'application/json',
      modelName: 'UploadRequest',
      schema: {
        type: apigateway.JsonSchemaType.OBJECT,
        required: ['filename', 'language'],
        properties: {
          filename: { type: apigateway.JsonSchemaType.STRING },
          language: { type: apigateway.JsonSchemaType.STRING },
          fileSize: { type: apigateway.JsonSchemaType.NUMBER },
        },
      },
    });

    const analyzeRequestModel = new apigateway.Model(this, 'AnalyzeRequestModel', {
      restApi: api,
      contentType: 'application/json',
      modelName: 'AnalyzeRequest',
      schema: {
        type: apigateway.JsonSchemaType.OBJECT,
        required: ['sessionId'],
        properties: {
          sessionId: { type: apigateway.JsonSchemaType.STRING },
          code: { type: apigateway.JsonSchemaType.STRING },
          sampleId: { type: apigateway.JsonSchemaType.STRING },
          filename: { type: apigateway.JsonSchemaType.STRING },
          language: { type: apigateway.JsonSchemaType.STRING },
        },
      },
    });

    // Placeholder Lambda functions (will be implemented in later tasks)
    // These are just stubs to complete the infrastructure setup

    // Upload Handler Lambda
    const uploadHandler = new lambda.Function(this, 'UploadHandler', {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('../backend/upload-handler/dist'),
      timeout: cdk.Duration.seconds(30),
      memorySize: 512,
      environment: {
        CODE_BUCKET_NAME: codeBucket.bucketName,
        AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
      },
      logRetention: logs.RetentionDays.ONE_WEEK,
      description: 'Handles file uploads and stores them in S3',
    });

    codeBucket.grantReadWrite(uploadHandler);

    // Analyze Handler Lambda (API entry point - publishes to SNS)
    const analyzeHandler = new lambda.Function(this, 'AnalyzeHandler', {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('../backend/analyze-handler/dist'),
      timeout: cdk.Duration.seconds(10),
      memorySize: 256,
      environment: {
        SNS_TOPIC_ARN: analysisTopic.topicArn,
        AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
      },
      logRetention: logs.RetentionDays.ONE_WEEK,
      description: 'API handler that queues analysis requests via SNS',
    });

    // Grant SNS publish permissions
    analysisTopic.grantPublish(analyzeHandler);

    // Analysis Orchestrator Lambda (SNS subscriber - performs actual analysis)
    const orchestrator = new lambda.Function(this, 'Orchestrator', {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.snsHandler',
      code: lambda.Code.fromAsset('../backend/orchestrator/dist'),
      timeout: cdk.Duration.minutes(5),
      memorySize: 1024,
      reservedConcurrentExecutions: 10, // Limit concurrent executions to prevent overwhelming Bedrock
      environment: {
        BEDROCK_MODEL_ID: 'anthropic.claude-3-sonnet-20240229-v1:0',
        CODE_BUCKET_NAME: codeBucket.bucketName,
        DB_SECRET_ARN: dbSecret.secretArn,
        DB_HOST: database.dbInstanceEndpointAddress,
        DB_PORT: database.dbInstanceEndpointPort,
        DB_NAME: 'frankenstein_seance',
        KMS_KEY_ID: encryptionKey.keyId,
        AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
        NODE_ENV: 'production',
      },
      vpc,
      logRetention: logs.RetentionDays.ONE_WEEK,
      description: 'Orchestrates AI analysis with Bedrock and polyglot services',
    });

    // Grant Bedrock permissions
    orchestrator.addToRolePolicy(new iam.PolicyStatement({
      actions: ['bedrock:InvokeModel'],
      resources: ['*'],
    }));

    codeBucket.grantRead(orchestrator);
    
    // Grant database access
    dbSecret.grantRead(orchestrator);
    database.connections.allowFrom(orchestrator, ec2.Port.tcp(5432), 'Allow Lambda orchestrator to access database');
    
    // Grant KMS permissions
    encryptionKey.grantEncryptDecrypt(orchestrator);

    // History Handler Lambda
    const historyHandler = new lambda.Function(this, 'HistoryHandler', {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'dist/index.handler',
      code: lambda.Code.fromAsset('../backend/history-handler', {
        exclude: ['node_modules/@types', 'src', '*.test.ts', 'tests', 'coverage', 'node_modules/.bin']
      }),
      timeout: cdk.Duration.seconds(10),
      memorySize: 256,
      environment: {
        DB_SECRET_ARN: dbSecret.secretArn,
        DB_HOST: database.dbInstanceEndpointAddress,
        DB_PORT: database.dbInstanceEndpointPort,
        DB_NAME: 'frankenstein_seance',
        KMS_KEY_ID: encryptionKey.keyId,
        AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
        NODE_ENV: 'production',
      },
      vpc,
      logRetention: logs.RetentionDays.ONE_WEEK,
      description: 'Retrieves analysis history',
    });
    
    // Grant database access
    dbSecret.grantRead(historyHandler);
    database.connections.allowFrom(historyHandler, ec2.Port.tcp(5432), 'Allow Lambda history handler to access database');
    
    // Grant KMS permissions
    encryptionKey.grantDecrypt(historyHandler);

    // Samples Handler Lambda
    const samplesHandler = new lambda.Function(this, 'SamplesHandler', {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'dist/index.handler',
      code: lambda.Code.fromAsset('../backend/samples-handler', {
        exclude: ['node_modules/@types', 'src', '*.test.ts', 'tests', 'coverage', 'node_modules/.bin']
      }),
      timeout: cdk.Duration.seconds(10),
      memorySize: 256,
      environment: {
        DB_SECRET_ARN: dbSecret.secretArn,
        DB_HOST: database.dbInstanceEndpointAddress,
        DB_PORT: database.dbInstanceEndpointPort,
        DB_NAME: 'frankenstein_seance',
        AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
        NODE_ENV: 'production',
      },
      vpc,
      logRetention: logs.RetentionDays.ONE_WEEK,
      description: 'Retrieves sample codes from database with SSL (v2)',
    });
    
    // Grant database access
    dbSecret.grantRead(samplesHandler);
    database.connections.allowFrom(samplesHandler, ec2.Port.tcp(5432), 'Allow Lambda samples handler to access database');

    // API Gateway routes with validation
    const upload = api.root.addResource('upload');
    upload.addMethod('POST', new apigateway.LambdaIntegration(uploadHandler, {
      proxy: true,
      integrationResponses: [
        {
          statusCode: '200',
          responseParameters: {
            'method.response.header.Access-Control-Allow-Origin': "'*'",
          },
        },
      ],
    }), {
      requestValidator,
      requestModels: {
        'application/json': uploadRequestModel,
      },
      methodResponses: [
        {
          statusCode: '200',
          responseParameters: {
            'method.response.header.Access-Control-Allow-Origin': true,
          },
        },
        {
          statusCode: '400',
          responseParameters: {
            'method.response.header.Access-Control-Allow-Origin': true,
          },
        },
      ],
    });

    const analyze = api.root.addResource('analyze');
    analyze.addMethod('POST', new apigateway.LambdaIntegration(analyzeHandler, {
      proxy: true,
      integrationResponses: [
        {
          statusCode: '202',
          responseParameters: {
            'method.response.header.Access-Control-Allow-Origin': "'*'",
          },
        },
      ],
    }), {
      requestValidator,
      requestModels: {
        'application/json': analyzeRequestModel,
      },
      methodResponses: [
        {
          statusCode: '202',
          responseParameters: {
            'method.response.header.Access-Control-Allow-Origin': true,
          },
        },
        {
          statusCode: '400',
          responseParameters: {
            'method.response.header.Access-Control-Allow-Origin': true,
          },
        },
        {
          statusCode: '500',
          responseParameters: {
            'method.response.header.Access-Control-Allow-Origin': true,
          },
        },
      ],
    });

    const history = api.root.addResource('history');
    history.addMethod('GET', new apigateway.LambdaIntegration(historyHandler, {
      proxy: true,
    }), {
      requestParameters: {
        'method.request.header.X-Session-Id': true,
      },
      methodResponses: [
        {
          statusCode: '200',
          responseParameters: {
            'method.response.header.Access-Control-Allow-Origin': true,
          },
        },
      ],
    });
    
    history.addMethod('DELETE', new apigateway.LambdaIntegration(historyHandler, {
      proxy: true,
    }), {
      requestParameters: {
        'method.request.header.X-Session-Id': true,
      },
      methodResponses: [
        {
          statusCode: '200',
          responseParameters: {
            'method.response.header.Access-Control-Allow-Origin': true,
          },
        },
      ],
    });

    const historyItem = history.addResource('{id}');
    historyItem.addMethod('GET', new apigateway.LambdaIntegration(historyHandler, {
      proxy: true,
    }), {
      requestParameters: {
        'method.request.path.id': true,
        'method.request.header.X-Session-Id': true,
      },
      methodResponses: [
        {
          statusCode: '200',
          responseParameters: {
            'method.response.header.Access-Control-Allow-Origin': true,
          },
        },
      ],
    });

    const samples = api.root.addResource('samples');
    samples.addMethod('GET', new apigateway.LambdaIntegration(samplesHandler, {
      proxy: true,
    }), {
      methodResponses: [
        {
          statusCode: '200',
          responseParameters: {
            'method.response.header.Access-Control-Allow-Origin': true,
          },
        },
      ],
    });

    const sampleItem = samples.addResource('{id}');
    sampleItem.addMethod('GET', new apigateway.LambdaIntegration(samplesHandler, {
      proxy: true,
    }), {
      requestParameters: {
        'method.request.path.id': true,
      },
      methodResponses: [
        {
          statusCode: '200',
          responseParameters: {
            'method.response.header.Access-Control-Allow-Origin': true,
          },
        },
      ],
    });

    // ========================================
    // WebSocket API for Real-Time Updates
    // ========================================

    // DynamoDB table for WebSocket connections
    const connectionsTable = new dynamodb.Table(this, 'ConnectionsTable', {
      tableName: 'frankenstein-websocket-connections',
      partitionKey: {
        name: 'connectionId',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      timeToLiveAttribute: 'ttl',
    });

    // Add GSI for sessionId lookups
    connectionsTable.addGlobalSecondaryIndex({
      indexName: 'sessionId-index',
      partitionKey: {
        name: 'sessionId',
        type: dynamodb.AttributeType.STRING,
      },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // WebSocket Connect Handler
    const wsConnectHandler = new lambda.Function(this, 'WsConnectHandler', {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromInline(`
        const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
        const { DynamoDBDocumentClient, PutCommand } = require('@aws-sdk/lib-dynamodb');
        
        const client = new DynamoDBClient({});
        const docClient = DynamoDBDocumentClient.from(client);
        
        exports.handler = async (event) => {
          console.log('WebSocket connect event:', JSON.stringify(event));
          
          const connectionId = event.requestContext.connectionId;
          const sessionId = event.queryStringParameters?.sessionId || 'anonymous';
          
          console.log('ConnectionId:', connectionId, 'SessionId:', sessionId);
          
          try {
            const item = {
              connectionId,
              sessionId,
              connectedAt: new Date().toISOString(),
              ttl: Math.floor(Date.now() / 1000) + 7200, // 2 hours
            };
            
            console.log('Storing connection:', JSON.stringify(item));
            
            await docClient.send(new PutCommand({
              TableName: process.env.CONNECTIONS_TABLE,
              Item: item,
            }));
            
            console.log('Connection stored successfully');
            return { statusCode: 200, body: 'Connected' };
          } catch (error) {
            console.error('Connect error:', error);
            return { statusCode: 500, body: 'Failed to connect' };
          }
        };
      `),
      timeout: cdk.Duration.seconds(10),
      memorySize: 256,
      environment: {
        CONNECTIONS_TABLE: connectionsTable.tableName,
      },
      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    connectionsTable.grantWriteData(wsConnectHandler);

    // WebSocket Disconnect Handler
    const wsDisconnectHandler = new lambda.Function(this, 'WsDisconnectHandler', {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromInline(`
        const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
        const { DynamoDBDocumentClient, DeleteCommand } = require('@aws-sdk/lib-dynamodb');
        
        const client = new DynamoDBClient({});
        const docClient = DynamoDBDocumentClient.from(client);
        
        exports.handler = async (event) => {
          const connectionId = event.requestContext.connectionId;
          
          try {
            await docClient.send(new DeleteCommand({
              TableName: process.env.CONNECTIONS_TABLE,
              Key: { connectionId },
            }));
            
            return { statusCode: 200, body: 'Disconnected' };
          } catch (error) {
            console.error('Disconnect error:', error);
            return { statusCode: 500, body: 'Failed to disconnect' };
          }
        };
      `),
      timeout: cdk.Duration.seconds(10),
      memorySize: 256,
      environment: {
        CONNECTIONS_TABLE: connectionsTable.tableName,
      },
      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    connectionsTable.grantWriteData(wsDisconnectHandler);

    // WebSocket Default Handler (for messages)
    const wsDefaultHandler = new lambda.Function(this, 'WsDefaultHandler', {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromInline(`
        exports.handler = async (event) => {
          console.log('WebSocket message received:', event);
          return { statusCode: 200, body: 'Message received' };
        };
      `),
      timeout: cdk.Duration.seconds(10),
      memorySize: 256,
      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    // CloudWatch Log Group for WebSocket API
    const wsLogGroup = new logs.LogGroup(this, 'WsLogGroup', {
      logGroupName: '/aws/apigateway/frankenstein-seance-websocket',
      retention: logs.RetentionDays.ONE_WEEK,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // WebSocket API
    const webSocketApi = new apigatewayv2.WebSocketApi(this, 'WebSocketApi', {
      apiName: 'Frankenstein Seance WebSocket API',
      description: 'WebSocket API for real-time analysis updates',
      connectRouteOptions: {
        integration: new apigatewayv2Integrations.WebSocketLambdaIntegration(
          'ConnectIntegration',
          wsConnectHandler
        ),
      },
      disconnectRouteOptions: {
        integration: new apigatewayv2Integrations.WebSocketLambdaIntegration(
          'DisconnectIntegration',
          wsDisconnectHandler
        ),
      },
      defaultRouteOptions: {
        integration: new apigatewayv2Integrations.WebSocketLambdaIntegration(
          'DefaultIntegration',
          wsDefaultHandler
        ),
      },
    });

    // WebSocket Stage (without CloudWatch logging to avoid account-level configuration requirement)
    const webSocketStage = new apigatewayv2.WebSocketStage(this, 'WebSocketStage', {
      webSocketApi,
      stageName: 'prod',
      autoDeploy: true,
    });

    // Grant orchestrator permission to post to WebSocket connections
    orchestrator.addToRolePolicy(new iam.PolicyStatement({
      actions: ['execute-api:ManageConnections'],
      resources: [
        `arn:aws:execute-api:${this.region}:${this.account}:${webSocketApi.apiId}/${webSocketStage.stageName}/POST/@connections/*`,
      ],
    }));

    // Grant orchestrator access to connections table
    connectionsTable.grantReadData(orchestrator);

    // Update orchestrator environment with WebSocket info
    orchestrator.addEnvironment('WEBSOCKET_API_ENDPOINT', webSocketStage.callbackUrl);
    orchestrator.addEnvironment('CONNECTIONS_TABLE', connectionsTable.tableName);

    // Update analyze handler environment with WebSocket info
    analyzeHandler.addEnvironment('WEBSOCKET_API_ENDPOINT', webSocketStage.callbackUrl);
    analyzeHandler.addEnvironment('CONNECTIONS_TABLE', connectionsTable.tableName);

    // Grant analyze handler access to connections table
    connectionsTable.grantReadData(analyzeHandler);

    // Grant analyze handler permission to post to WebSocket connections
    analyzeHandler.addToRolePolicy(new iam.PolicyStatement({
      actions: ['execute-api:ManageConnections'],
      resources: [
        `arn:aws:execute-api:${this.region}:${this.account}:${webSocketApi.apiId}/${webSocketStage.stageName}/POST/@connections/*`,
      ],
    }));

    // Subscribe orchestrator to SNS topic for async analysis
    const snsSubscription = new sns.Subscription(this, 'OrchestratorSnsSubscription', {
      topic: analysisTopic,
      protocol: sns.SubscriptionProtocol.LAMBDA,
      endpoint: orchestrator.functionArn,
      deadLetterQueue: analysisDeadLetterQueue,
    });

    // Grant SNS permission to invoke orchestrator
    orchestrator.addPermission('AllowSnsInvoke', {
      principal: new iam.ServicePrincipal('sns.amazonaws.com'),
      action: 'lambda:InvokeFunction',
      sourceArn: analysisTopic.topicArn,
    });

    // ========================================
    // ECS Cluster for Polyglot Services
    // ========================================

    // ECS Cluster
    const cluster = new ecs.Cluster(this, 'PolyglotCluster', {
      vpc,
      clusterName: 'frankenstein-polyglot-services',
      containerInsights: true,
    });

    // Cloud Map namespace for service discovery
    const namespace = new servicediscovery.PrivateDnsNamespace(this, 'ServiceNamespace', {
      name: 'polyglot.local',
      vpc,
      description: 'Private namespace for polyglot services',
    });

    // Application Load Balancer for polyglot services
    const alb = new elbv2.ApplicationLoadBalancer(this, 'PolyglotALB', {
      vpc,
      internetFacing: false,
      loadBalancerName: 'frankenstein-polyglot-alb',
      vpcSubnets: {
        subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS,
      },
    });

    // Security group for ALB
    const albSecurityGroup = new ec2.SecurityGroup(this, 'AlbSecurityGroup', {
      vpc,
      description: 'Security group for polyglot services ALB',
      allowAllOutbound: true,
    });

    // Allow Lambda to access ALB
    albSecurityGroup.addIngressRule(
      ec2.Peer.ipv4(vpc.vpcCidrBlock),
      ec2.Port.tcp(80),
      'Allow HTTP from VPC'
    );

    // Python Service (Port 8001)
    const pythonService = this.createFargateService(
      cluster,
      alb,
      namespace,
      {
        serviceName: 'python-service',
        containerPort: 8001,
        healthCheckPath: '/health',
        dockerfilePath: '../services/python-service',
        cpu: 256,
        memoryLimitMiB: 512,
      }
    );

    // Node.js Service (Port 8002)
    const nodejsService = this.createFargateService(
      cluster,
      alb,
      namespace,
      {
        serviceName: 'nodejs-service',
        containerPort: 8002,
        healthCheckPath: '/health',
        dockerfilePath: '../services/nodejs-service',
        cpu: 256,
        memoryLimitMiB: 512,
      }
    );

    // Rust Service (Port 8003)
    const rustService = this.createFargateService(
      cluster,
      alb,
      namespace,
      {
        serviceName: 'rust-service',
        containerPort: 8003,
        healthCheckPath: '/health',
        dockerfilePath: '../services/rust-service',
        cpu: 256,
        memoryLimitMiB: 512,
      }
    );

    // Update orchestrator environment with service URLs
    orchestrator.addEnvironment('PYTHON_SERVICE_URL', `http://python-service.polyglot.local:8001`);
    orchestrator.addEnvironment('NODEJS_SERVICE_URL', `http://nodejs-service.polyglot.local:8002`);
    orchestrator.addEnvironment('RUST_SERVICE_URL', `http://rust-service.polyglot.local:8003`);

    // Grant orchestrator access to call services directly via service discovery
    pythonService.connections.allowFrom(orchestrator, ec2.Port.tcp(8001), 'Allow Lambda to access Python service');
    nodejsService.connections.allowFrom(orchestrator, ec2.Port.tcp(8002), 'Allow Lambda to access Node.js service');
    rustService.connections.allowFrom(orchestrator, ec2.Port.tcp(8003), 'Allow Lambda to access Rust service');
    
    // Grant orchestrator access to call services through ALB (backup)
    alb.connections.allowFrom(orchestrator, ec2.Port.tcp(80), 'Allow Lambda to access polyglot services');

    // ========================================
    // CloudWatch Monitoring and Alarms
    // ========================================

    // SNS Topic for critical alarms
    const alarmTopic = new sns.Topic(this, 'AlarmTopic', {
      topicName: 'frankenstein-seance-alarms',
      displayName: 'Frankenstein Seance Critical Alarms',
    });

    // CloudWatch Alarm for Analysis DLQ depth
    const dlqAlarm = new cloudwatch.Alarm(this, 'AnalysisDLQAlarm', {
      alarmName: 'frankenstein-analysis-dlq-depth',
      alarmDescription: 'Alert when messages appear in the analysis DLQ',
      metric: analysisDeadLetterQueue.metricApproximateNumberOfMessagesVisible(),
      threshold: 1,
      evaluationPeriods: 1,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
    });

    // Add SNS action to DLQ alarm
    dlqAlarm.addAlarmAction(new cloudwatchActions.SnsAction(alarmTopic));

    // CloudWatch Dashboard
    const dashboard = new cloudwatch.Dashboard(this, 'MonitoringDashboard', {
      dashboardName: 'FrankensteinSeance',
    });

    // ========================================
    // API Gateway Metrics
    // ========================================

    // API Gateway - Request Count
    const apiRequestsMetric = new cloudwatch.Metric({
      namespace: 'AWS/ApiGateway',
      metricName: 'Count',
      dimensionsMap: {
        ApiName: api.restApiName,
      },
      statistic: 'Sum',
      period: cdk.Duration.minutes(5),
    });

    // API Gateway - 4XX Errors
    const api4xxErrorsMetric = new cloudwatch.Metric({
      namespace: 'AWS/ApiGateway',
      metricName: '4XXError',
      dimensionsMap: {
        ApiName: api.restApiName,
      },
      statistic: 'Sum',
      period: cdk.Duration.minutes(5),
    });

    // API Gateway - 5XX Errors
    const api5xxErrorsMetric = new cloudwatch.Metric({
      namespace: 'AWS/ApiGateway',
      metricName: '5XXError',
      dimensionsMap: {
        ApiName: api.restApiName,
      },
      statistic: 'Sum',
      period: cdk.Duration.minutes(5),
    });

    // API Gateway - Latency
    const apiLatencyMetric = new cloudwatch.Metric({
      namespace: 'AWS/ApiGateway',
      metricName: 'Latency',
      dimensionsMap: {
        ApiName: api.restApiName,
      },
      statistic: 'Average',
      period: cdk.Duration.minutes(5),
    });

    // Alarm for high API error rate
    const apiErrorAlarm = new cloudwatch.Alarm(this, 'ApiErrorAlarm', {
      alarmName: 'FrankensteinSeance-API-HighErrorRate',
      alarmDescription: 'Alert when API error rate exceeds 10% of requests',
      metric: api5xxErrorsMetric,
      threshold: 10,
      evaluationPeriods: 2,
      datapointsToAlarm: 2,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
    });
    apiErrorAlarm.addAlarmAction(new cloudwatchActions.SnsAction(alarmTopic));

    // Alarm for high API latency
    const apiLatencyAlarm = new cloudwatch.Alarm(this, 'ApiLatencyAlarm', {
      alarmName: 'FrankensteinSeance-API-HighLatency',
      alarmDescription: 'Alert when API latency exceeds 5 seconds',
      metric: apiLatencyMetric,
      threshold: 5000, // 5 seconds in milliseconds
      evaluationPeriods: 3,
      datapointsToAlarm: 2,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
    });
    apiLatencyAlarm.addAlarmAction(new cloudwatchActions.SnsAction(alarmTopic));

    // ========================================
    // Lambda Function Metrics
    // ========================================

    // Helper function to create Lambda metrics
    const createLambdaMetrics = (lambdaFunction: lambda.Function, name: string) => {
      const invocations = lambdaFunction.metricInvocations({
        statistic: 'Sum',
        period: cdk.Duration.minutes(5),
      });

      const errors = lambdaFunction.metricErrors({
        statistic: 'Sum',
        period: cdk.Duration.minutes(5),
      });

      const duration = lambdaFunction.metricDuration({
        statistic: 'Average',
        period: cdk.Duration.minutes(5),
      });

      const throttles = lambdaFunction.metricThrottles({
        statistic: 'Sum',
        period: cdk.Duration.minutes(5),
      });

      // Alarm for Lambda errors
      const errorAlarm = new cloudwatch.Alarm(this, `${name}ErrorAlarm`, {
        alarmName: `FrankensteinSeance-${name}-Errors`,
        alarmDescription: `Alert when ${name} Lambda has errors`,
        metric: errors,
        threshold: 5,
        evaluationPeriods: 2,
        datapointsToAlarm: 2,
        comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
        treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
      });
      errorAlarm.addAlarmAction(new cloudwatchActions.SnsAction(alarmTopic));

      // Alarm for Lambda throttles
      const throttleAlarm = new cloudwatch.Alarm(this, `${name}ThrottleAlarm`, {
        alarmName: `FrankensteinSeance-${name}-Throttles`,
        alarmDescription: `Alert when ${name} Lambda is throttled`,
        metric: throttles,
        threshold: 1,
        evaluationPeriods: 1,
        comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
        treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
      });
      throttleAlarm.addAlarmAction(new cloudwatchActions.SnsAction(alarmTopic));

      return { invocations, errors, duration, throttles };
    };

    // Create metrics for each Lambda function
    const uploadMetrics = createLambdaMetrics(uploadHandler, 'UploadHandler');
    const orchestratorMetrics = createLambdaMetrics(orchestrator, 'Orchestrator');
    const historyMetrics = createLambdaMetrics(historyHandler, 'HistoryHandler');
    const samplesMetrics = createLambdaMetrics(samplesHandler, 'SamplesHandler');

    // ========================================
    // Async Processing Specific Alarms
    // ========================================

    // Alarm for orchestrator processing duration > 4 minutes (240 seconds)
    const orchestratorDurationAlarm = new cloudwatch.Alarm(this, 'OrchestratorDurationAlarm', {
      alarmName: 'FrankensteinSeance-Orchestrator-LongDuration',
      alarmDescription: 'Alert when orchestrator processing exceeds 4 minutes',
      metric: orchestrator.metricDuration({
        statistic: 'Maximum',
        period: cdk.Duration.minutes(5),
      }),
      threshold: 240000, // 4 minutes in milliseconds
      evaluationPeriods: 1,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
    });
    orchestratorDurationAlarm.addAlarmAction(new cloudwatchActions.SnsAction(alarmTopic));

    // ========================================
    // SNS Topic Metrics for Async Processing
    // ========================================

    // SNS - Messages Published
    const snsMessagesPublished = new cloudwatch.Metric({
      namespace: 'AWS/SNS',
      metricName: 'NumberOfMessagesPublished',
      dimensionsMap: {
        TopicName: analysisTopic.topicName,
      },
      statistic: 'Sum',
      period: cdk.Duration.minutes(5),
    });

    // SNS - Messages Delivered
    const snsMessagesDelivered = new cloudwatch.Metric({
      namespace: 'AWS/SNS',
      metricName: 'NumberOfNotificationsDelivered',
      dimensionsMap: {
        TopicName: analysisTopic.topicName,
      },
      statistic: 'Sum',
      period: cdk.Duration.minutes(5),
    });

    // SNS - Messages Failed
    const snsMessagesFailed = new cloudwatch.Metric({
      namespace: 'AWS/SNS',
      metricName: 'NumberOfNotificationsFailed',
      dimensionsMap: {
        TopicName: analysisTopic.topicName,
      },
      statistic: 'Sum',
      period: cdk.Duration.minutes(5),
    });

    // Alarm for SNS publish failures
    const snsFailureAlarm = new cloudwatch.Alarm(this, 'SnsFailureAlarm', {
      alarmName: 'FrankensteinSeance-SNS-PublishFailures',
      alarmDescription: 'Alert when SNS message delivery fails',
      metric: snsMessagesFailed,
      threshold: 1,
      evaluationPeriods: 1,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
    });
    snsFailureAlarm.addAlarmAction(new cloudwatchActions.SnsAction(alarmTopic));

    // ========================================
    // DLQ Metrics
    // ========================================

    // DLQ - Approximate Number of Messages Visible
    const dlqMessagesVisible = analysisDeadLetterQueue.metricApproximateNumberOfMessagesVisible({
      statistic: 'Maximum',
      period: cdk.Duration.minutes(5),
    });

    // DLQ - Approximate Age of Oldest Message
    const dlqOldestMessage = analysisDeadLetterQueue.metricApproximateAgeOfOldestMessage({
      statistic: 'Maximum',
      period: cdk.Duration.minutes(5),
    });

    // ========================================
    // ECS Service Metrics
    // ========================================

    // Helper function to create ECS metrics
    const createEcsMetrics = (service: ecs.FargateService, serviceName: string) => {
      const cpuUtilization = new cloudwatch.Metric({
        namespace: 'AWS/ECS',
        metricName: 'CPUUtilization',
        dimensionsMap: {
          ServiceName: service.serviceName,
          ClusterName: cluster.clusterName,
        },
        statistic: 'Average',
        period: cdk.Duration.minutes(5),
      });

      const memoryUtilization = new cloudwatch.Metric({
        namespace: 'AWS/ECS',
        metricName: 'MemoryUtilization',
        dimensionsMap: {
          ServiceName: service.serviceName,
          ClusterName: cluster.clusterName,
        },
        statistic: 'Average',
        period: cdk.Duration.minutes(5),
      });

      // Alarm for high CPU
      const cpuAlarm = new cloudwatch.Alarm(this, `${serviceName}CpuAlarm`, {
        alarmName: `FrankensteinSeance-${serviceName}-HighCPU`,
        alarmDescription: `Alert when ${serviceName} CPU exceeds 80%`,
        metric: cpuUtilization,
        threshold: 80,
        evaluationPeriods: 3,
        datapointsToAlarm: 2,
        comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
        treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
      });
      cpuAlarm.addAlarmAction(new cloudwatchActions.SnsAction(alarmTopic));

      // Alarm for high memory
      const memoryAlarm = new cloudwatch.Alarm(this, `${serviceName}MemoryAlarm`, {
        alarmName: `FrankensteinSeance-${serviceName}-HighMemory`,
        alarmDescription: `Alert when ${serviceName} memory exceeds 80%`,
        metric: memoryUtilization,
        threshold: 80,
        evaluationPeriods: 3,
        datapointsToAlarm: 2,
        comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
        treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
      });
      memoryAlarm.addAlarmAction(new cloudwatchActions.SnsAction(alarmTopic));

      return { cpuUtilization, memoryUtilization };
    };

    const pythonMetrics = createEcsMetrics(pythonService, 'PythonService');
    const nodejsMetrics = createEcsMetrics(nodejsService, 'NodejsService');
    const rustMetrics = createEcsMetrics(rustService, 'RustService');

    // ========================================
    // RDS Metrics
    // ========================================

    const dbConnections = new cloudwatch.Metric({
      namespace: 'AWS/RDS',
      metricName: 'DatabaseConnections',
      dimensionsMap: {
        DBInstanceIdentifier: database.instanceIdentifier,
      },
      statistic: 'Average',
      period: cdk.Duration.minutes(5),
    });

    const dbCpuUtilization = new cloudwatch.Metric({
      namespace: 'AWS/RDS',
      metricName: 'CPUUtilization',
      dimensionsMap: {
        DBInstanceIdentifier: database.instanceIdentifier,
      },
      statistic: 'Average',
      period: cdk.Duration.minutes(5),
    });

    const dbFreeableMemory = new cloudwatch.Metric({
      namespace: 'AWS/RDS',
      metricName: 'FreeableMemory',
      dimensionsMap: {
        DBInstanceIdentifier: database.instanceIdentifier,
      },
      statistic: 'Average',
      period: cdk.Duration.minutes(5),
    });

    const dbReadLatency = new cloudwatch.Metric({
      namespace: 'AWS/RDS',
      metricName: 'ReadLatency',
      dimensionsMap: {
        DBInstanceIdentifier: database.instanceIdentifier,
      },
      statistic: 'Average',
      period: cdk.Duration.minutes(5),
    });

    const dbWriteLatency = new cloudwatch.Metric({
      namespace: 'AWS/RDS',
      metricName: 'WriteLatency',
      dimensionsMap: {
        DBInstanceIdentifier: database.instanceIdentifier,
      },
      statistic: 'Average',
      period: cdk.Duration.minutes(5),
    });

    // Alarm for high DB CPU
    const dbCpuAlarm = new cloudwatch.Alarm(this, 'DbCpuAlarm', {
      alarmName: 'FrankensteinSeance-RDS-HighCPU',
      alarmDescription: 'Alert when RDS CPU exceeds 80%',
      metric: dbCpuUtilization,
      threshold: 80,
      evaluationPeriods: 3,
      datapointsToAlarm: 2,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
    });
    dbCpuAlarm.addAlarmAction(new cloudwatchActions.SnsAction(alarmTopic));

    // Alarm for low freeable memory
    const dbMemoryAlarm = new cloudwatch.Alarm(this, 'DbMemoryAlarm', {
      alarmName: 'FrankensteinSeance-RDS-LowMemory',
      alarmDescription: 'Alert when RDS freeable memory is below 100MB',
      metric: dbFreeableMemory,
      threshold: 100000000, // 100MB in bytes
      evaluationPeriods: 3,
      datapointsToAlarm: 2,
      comparisonOperator: cloudwatch.ComparisonOperator.LESS_THAN_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
    });
    dbMemoryAlarm.addAlarmAction(new cloudwatchActions.SnsAction(alarmTopic));

    // Alarm for high DB connections
    const dbConnectionsAlarm = new cloudwatch.Alarm(this, 'DbConnectionsAlarm', {
      alarmName: 'FrankensteinSeance-RDS-HighConnections',
      alarmDescription: 'Alert when RDS connections exceed 80',
      metric: dbConnections,
      threshold: 80,
      evaluationPeriods: 2,
      datapointsToAlarm: 2,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
    });
    dbConnectionsAlarm.addAlarmAction(new cloudwatchActions.SnsAction(alarmTopic));

    // ========================================
    // Dashboard Widgets
    // ========================================

    // API Gateway Section
    dashboard.addWidgets(
      new cloudwatch.TextWidget({
        markdown: '# API Gateway Metrics',
        width: 24,
        height: 1,
      })
    );

    dashboard.addWidgets(
      new cloudwatch.GraphWidget({
        title: 'API Requests',
        left: [apiRequestsMetric],
        width: 12,
        height: 6,
      }),
      new cloudwatch.GraphWidget({
        title: 'API Errors',
        left: [api4xxErrorsMetric, api5xxErrorsMetric],
        width: 12,
        height: 6,
      })
    );

    dashboard.addWidgets(
      new cloudwatch.GraphWidget({
        title: 'API Latency',
        left: [apiLatencyMetric],
        width: 12,
        height: 6,
      }),
      new cloudwatch.SingleValueWidget({
        title: 'Current Error Rate',
        metrics: [api5xxErrorsMetric],
        width: 12,
        height: 6,
      })
    );

    // Async Processing Section
    dashboard.addWidgets(
      new cloudwatch.TextWidget({
        markdown: '# Async Analysis Processing\n\nMonitoring for SNS-based async analysis queue',
        width: 24,
        height: 2,
      })
    );

    dashboard.addWidgets(
      new cloudwatch.GraphWidget({
        title: 'SNS Messages Published vs Delivered',
        left: [snsMessagesPublished, snsMessagesDelivered],
        width: 12,
        height: 6,
      }),
      new cloudwatch.GraphWidget({
        title: 'SNS Message Failures',
        left: [snsMessagesFailed],
        width: 12,
        height: 6,
      })
    );

    dashboard.addWidgets(
      new cloudwatch.GraphWidget({
        title: 'DLQ Messages',
        left: [dlqMessagesVisible],
        width: 12,
        height: 6,
      }),
      new cloudwatch.GraphWidget({
        title: 'DLQ Oldest Message Age',
        left: [dlqOldestMessage],
        width: 12,
        height: 6,
      })
    );

    dashboard.addWidgets(
      new cloudwatch.SingleValueWidget({
        title: 'Current DLQ Depth',
        metrics: [dlqMessagesVisible],
        width: 8,
        height: 6,
      }),
      new cloudwatch.SingleValueWidget({
        title: 'Orchestrator Max Duration (5min)',
        metrics: [orchestratorMetrics.duration],
        width: 8,
        height: 6,
      }),
      new cloudwatch.SingleValueWidget({
        title: 'SNS Publish Failures (5min)',
        metrics: [snsMessagesFailed],
        width: 8,
        height: 6,
      })
    );

    // Lambda Functions Section
    dashboard.addWidgets(
      new cloudwatch.TextWidget({
        markdown: '# Lambda Functions',
        width: 24,
        height: 1,
      })
    );

    dashboard.addWidgets(
      new cloudwatch.GraphWidget({
        title: 'Lambda Invocations',
        left: [
          uploadMetrics.invocations,
          orchestratorMetrics.invocations,
          historyMetrics.invocations,
          samplesMetrics.invocations,
        ],
        width: 12,
        height: 6,
      }),
      new cloudwatch.GraphWidget({
        title: 'Lambda Errors',
        left: [
          uploadMetrics.errors,
          orchestratorMetrics.errors,
          historyMetrics.errors,
          samplesMetrics.errors,
        ],
        width: 12,
        height: 6,
      })
    );

    dashboard.addWidgets(
      new cloudwatch.GraphWidget({
        title: 'Lambda Duration',
        left: [
          uploadMetrics.duration,
          orchestratorMetrics.duration,
          historyMetrics.duration,
          samplesMetrics.duration,
        ],
        width: 12,
        height: 6,
      }),
      new cloudwatch.GraphWidget({
        title: 'Lambda Throttles',
        left: [
          uploadMetrics.throttles,
          orchestratorMetrics.throttles,
          historyMetrics.throttles,
          samplesMetrics.throttles,
        ],
        width: 12,
        height: 6,
      })
    );

    // ECS Services Section
    dashboard.addWidgets(
      new cloudwatch.TextWidget({
        markdown: '# Polyglot Services (ECS)',
        width: 24,
        height: 1,
      })
    );

    dashboard.addWidgets(
      new cloudwatch.GraphWidget({
        title: 'ECS CPU Utilization',
        left: [
          pythonMetrics.cpuUtilization,
          nodejsMetrics.cpuUtilization,
          rustMetrics.cpuUtilization,
        ],
        width: 12,
        height: 6,
      }),
      new cloudwatch.GraphWidget({
        title: 'ECS Memory Utilization',
        left: [
          pythonMetrics.memoryUtilization,
          nodejsMetrics.memoryUtilization,
          rustMetrics.memoryUtilization,
        ],
        width: 12,
        height: 6,
      })
    );

    // RDS Section
    dashboard.addWidgets(
      new cloudwatch.TextWidget({
        markdown: '# RDS PostgreSQL Database',
        width: 24,
        height: 1,
      })
    );

    dashboard.addWidgets(
      new cloudwatch.GraphWidget({
        title: 'Database Connections',
        left: [dbConnections],
        width: 8,
        height: 6,
      }),
      new cloudwatch.GraphWidget({
        title: 'Database CPU',
        left: [dbCpuUtilization],
        width: 8,
        height: 6,
      }),
      new cloudwatch.GraphWidget({
        title: 'Database Memory',
        left: [dbFreeableMemory],
        width: 8,
        height: 6,
      })
    );

    dashboard.addWidgets(
      new cloudwatch.GraphWidget({
        title: 'Database Read Latency',
        left: [dbReadLatency],
        width: 12,
        height: 6,
      }),
      new cloudwatch.GraphWidget({
        title: 'Database Write Latency',
        left: [dbWriteLatency],
        width: 12,
        height: 6,
      })
    );

    // Alarms Summary Section
    dashboard.addWidgets(
      new cloudwatch.TextWidget({
        markdown: '# Active Alarms\n\nCritical alarms will be sent to SNS topic: ' + alarmTopic.topicName,
        width: 24,
        height: 2,
      })
    );

    // Stack Outputs
    new cdk.CfnOutput(this, 'WebsiteURL', {
      value: `https://${distribution.distributionDomainName}`,
      description: 'CloudFront distribution URL for the frontend',
      exportName: 'FrankensteinWebsiteURL',
    });

    new cdk.CfnOutput(this, 'ApiURL', {
      value: api.url,
      description: 'API Gateway URL',
      exportName: 'FrankensteinApiURL',
    });

    new cdk.CfnOutput(this, 'WebsiteBucketName', {
      value: websiteBucket.bucketName,
      description: 'S3 bucket name for website hosting',
      exportName: 'FrankensteinWebsiteBucket',
    });

    new cdk.CfnOutput(this, 'CodeBucketName', {
      value: codeBucket.bucketName,
      description: 'S3 bucket name for uploaded code files',
      exportName: 'FrankensteinCodeBucket',
    });

    new cdk.CfnOutput(this, 'DistributionId', {
      value: distribution.distributionId,
      description: 'CloudFront distribution ID',
      exportName: 'FrankensteinDistributionId',
    });

    new cdk.CfnOutput(this, 'VpcId', {
      value: vpc.vpcId,
      description: 'VPC ID for private resources',
      exportName: 'FrankensteinVpcId',
    });

    new cdk.CfnOutput(this, 'WebSocketURL', {
      value: webSocketStage.url,
      description: 'WebSocket API URL for real-time updates',
      exportName: 'FrankensteinWebSocketURL',
    });

    new cdk.CfnOutput(this, 'ConnectionsTableName', {
      value: connectionsTable.tableName,
      description: 'DynamoDB table for WebSocket connections',
      exportName: 'FrankensteinConnectionsTable',
    });

    new cdk.CfnOutput(this, 'PolyglotALBDnsName', {
      value: alb.loadBalancerDnsName,
      description: 'DNS name of the polyglot services ALB',
      exportName: 'FrankensteinPolyglotALB',
    });

    new cdk.CfnOutput(this, 'EcsClusterName', {
      value: cluster.clusterName,
      description: 'ECS cluster name for polyglot services',
      exportName: 'FrankensteinEcsCluster',
    });

    new cdk.CfnOutput(this, 'DatabaseEndpoint', {
      value: database.dbInstanceEndpointAddress,
      description: 'RDS PostgreSQL endpoint address',
      exportName: 'FrankensteinDatabaseEndpoint',
    });

    new cdk.CfnOutput(this, 'DatabasePort', {
      value: database.dbInstanceEndpointPort,
      description: 'RDS PostgreSQL port',
      exportName: 'FrankensteinDatabasePort',
    });

    new cdk.CfnOutput(this, 'DatabaseName', {
      value: 'frankenstein_seance',
      description: 'RDS PostgreSQL database name',
      exportName: 'FrankensteinDatabaseName',
    });

    new cdk.CfnOutput(this, 'DashboardURL', {
      value: `https://console.aws.amazon.com/cloudwatch/home?region=${this.region}#dashboards:name=${dashboard.dashboardName}`,
      description: 'CloudWatch Dashboard URL',
      exportName: 'FrankensteinDashboardURL',
    });

    new cdk.CfnOutput(this, 'AlarmTopicArn', {
      value: alarmTopic.topicArn,
      description: 'SNS Topic ARN for critical alarms',
      exportName: 'FrankensteinAlarmTopicArn',
    });

    new cdk.CfnOutput(this, 'DatabaseSecretArn', {
      value: dbSecret.secretArn,
      description: 'ARN of the secret containing database credentials',
      exportName: 'FrankensteinDatabaseSecretArn',
    });

    new cdk.CfnOutput(this, 'EncryptionKeyId', {
      value: encryptionKey.keyId,
      description: 'KMS key ID for data encryption',
      exportName: 'FrankensteinEncryptionKeyId',
    });

    new cdk.CfnOutput(this, 'EncryptionKeyArn', {
      value: encryptionKey.keyArn,
      description: 'KMS key ARN for data encryption',
      exportName: 'FrankensteinEncryptionKeyArn',
    });

    new cdk.CfnOutput(this, 'AnalysisTopicArn', {
      value: analysisTopic.topicArn,
      description: 'SNS Topic ARN for async analysis processing',
      exportName: 'FrankensteinAnalysisTopicArn',
    });

    new cdk.CfnOutput(this, 'AnalysisDLQUrl', {
      value: analysisDeadLetterQueue.queueUrl,
      description: 'SQS Dead Letter Queue URL for failed analysis messages',
      exportName: 'FrankensteinAnalysisDLQUrl',
    });

    new cdk.CfnOutput(this, 'AnalysisDLQArn', {
      value: analysisDeadLetterQueue.queueArn,
      description: 'SQS Dead Letter Queue ARN for failed analysis messages',
      exportName: 'FrankensteinAnalysisDLQArn',
    });
  }

  /**
   * Create a Fargate service with ALB integration and service discovery
   */
  private createFargateService(
    cluster: ecs.ICluster,
    alb: elbv2.ApplicationLoadBalancer,
    namespace: servicediscovery.IPrivateDnsNamespace,
    config: {
      serviceName: string;
      containerPort: number;
      healthCheckPath: string;
      dockerfilePath: string;
      cpu: number;
      memoryLimitMiB: number;
    }
  ): ecs.FargateService {
    // Task Definition
    const taskDefinition = new ecs.FargateTaskDefinition(this, `${config.serviceName}-task`, {
      family: `frankenstein-${config.serviceName}`,
      cpu: config.cpu,
      memoryLimitMiB: config.memoryLimitMiB,
    });

    // Container Definition
    const container = taskDefinition.addContainer(config.serviceName, {
      image: ecs.ContainerImage.fromAsset(config.dockerfilePath),
      logging: ecs.LogDrivers.awsLogs({
        streamPrefix: config.serviceName,
        logRetention: logs.RetentionDays.ONE_WEEK,
      }),
      environment: {
        PORT: config.containerPort.toString(),
        NODE_ENV: 'production',
      },
      // Note: Container health check removed - ALB target group health check is sufficient
      // and avoids needing curl installed in minimal container images
    });

    container.addPortMappings({
      containerPort: config.containerPort,
      protocol: ecs.Protocol.TCP,
    });

    // Fargate Service
    const service = new ecs.FargateService(this, `${config.serviceName}-service`, {
      cluster,
      taskDefinition,
      serviceName: config.serviceName,
      desiredCount: 1,
      minHealthyPercent: 50,
      maxHealthyPercent: 200,
      circuitBreaker: {
        rollback: true,
      },
      cloudMapOptions: {
        name: config.serviceName,
        cloudMapNamespace: namespace,
        dnsRecordType: servicediscovery.DnsRecordType.A,
      },
    });

    // Target Group
    const targetGroup = new elbv2.ApplicationTargetGroup(this, `${config.serviceName}-tg`, {
      vpc: cluster.vpc,
      port: config.containerPort,
      protocol: elbv2.ApplicationProtocol.HTTP,
      targetType: elbv2.TargetType.IP,
      healthCheck: {
        path: config.healthCheckPath,
        interval: cdk.Duration.seconds(30),
        timeout: cdk.Duration.seconds(5),
        healthyThresholdCount: 2,
        unhealthyThresholdCount: 3,
        healthyHttpCodes: '200',
      },
      deregistrationDelay: cdk.Duration.seconds(30),
    });

    // Add service to target group
    targetGroup.addTarget(service);

    // ALB Listener
    const listener = alb.addListener(`${config.serviceName}-listener`, {
      port: config.containerPort,
      protocol: elbv2.ApplicationProtocol.HTTP,
      defaultTargetGroups: [targetGroup],
    });

    // Auto Scaling
    const scaling = service.autoScaleTaskCount({
      minCapacity: 1,
      maxCapacity: 3,
    });

    scaling.scaleOnCpuUtilization(`${config.serviceName}-cpu-scaling`, {
      targetUtilizationPercent: 70,
      scaleInCooldown: cdk.Duration.seconds(60),
      scaleOutCooldown: cdk.Duration.seconds(60),
    });

    scaling.scaleOnMemoryUtilization(`${config.serviceName}-memory-scaling`, {
      targetUtilizationPercent: 80,
      scaleInCooldown: cdk.Duration.seconds(60),
      scaleOutCooldown: cdk.Duration.seconds(60),
    });

    return service;
  }
}
