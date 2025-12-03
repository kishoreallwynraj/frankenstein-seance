# AWS CDK Architecture Conventions

## Project Setup
- Use AWS CDK v2 with TypeScript
- Use constructs for reusable infrastructure
- Use environment variables for configuration
- Use CDK context for parameters

## Project Structure
```
infrastructure/
├── bin/
│   └── app.ts
├── lib/
│   ├── frankenstein-stack.ts
│   ├── constructs/
│   │   ├── frontend-construct.ts
│   │   ├── api-construct.ts
│   │   └── database-construct.ts
├── test/
│   └── stack.test.ts
├── cdk.json
└── package.json
```

## Stack Definition

### Main Stack
```typescript
import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as rds from 'aws-cdk-lib/aws-rds';
import * as ec2 from 'aws-cdk-lib/aws-ec2';

export class FrankensteinStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);
    
    // VPC for private resources
    const vpc = new ec2.Vpc(this, 'VPC', {
      maxAzs: 2,
      natGateways: 1
    });
    
    // Frontend hosting
    const frontend = new FrontendConstruct(this, 'Frontend');
    
    // API Gateway and Lambda
    const api = new ApiConstruct(this, 'Api', { vpc });
    
    // Database
    const database = new DatabaseConstruct(this, 'Database', { vpc });
    
    // Outputs
    new cdk.CfnOutput(this, 'WebsiteURL', {
      value: frontend.distributionUrl,
      description: 'CloudFront distribution URL'
    });
    
    new cdk.CfnOutput(this, 'ApiURL', {
      value: api.apiUrl,
      description: 'API Gateway URL'
    });
  }
}
```

## Frontend Construct

### S3 + CloudFront
```typescript
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as s3deploy from 'aws-cdk-lib/aws-s3-deployment';
import { Construct } from 'constructs';

export class FrontendConstruct extends Construct {
  public readonly distributionUrl: string;
  
  constructor(scope: Construct, id: string) {
    super(scope, id);
    
    // S3 bucket for website
    const websiteBucket = new s3.Bucket(this, 'WebsiteBucket', {
      websiteIndexDocument: 'index.html',
      websiteErrorDocument: 'index.html',
      publicReadAccess: false,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true
    });
    
    // CloudFront distribution
    const distribution = new cloudfront.Distribution(this, 'Distribution', {
      defaultBehavior: {
        origin: new origins.S3Origin(websiteBucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED
      },
      defaultRootObject: 'index.html',
      errorResponses: [
        {
          httpStatus: 404,
          responseHttpStatus: 200,
          responsePagePath: '/index.html'
        }
      ]
    });
    
    // Deploy website
    new s3deploy.BucketDeployment(this, 'DeployWebsite', {
      sources: [s3deploy.Source.asset('../frontend/dist')],
      destinationBucket: websiteBucket,
      distribution,
      distributionPaths: ['/*']
    });
    
    this.distributionUrl = distribution.distributionDomainName;
  }
}
```

## API Construct

### API Gateway + Lambda
```typescript
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as logs from 'aws-cdk-lib/aws-logs';
import { Construct } from 'constructs';

interface ApiConstructProps {
  vpc: ec2.IVpc;
}

export class ApiConstruct extends Construct {
  public readonly apiUrl: string;
  
  constructor(scope: Construct, id: string, props: ApiConstructProps) {
    super(scope, id);
    
    // Lambda function for orchestration
    const orchestrator = new lambda.Function(this, 'Orchestrator', {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('../backend/orchestrator/dist'),
      timeout: cdk.Duration.minutes(5),
      memorySize: 1024,
      environment: {
        BEDROCK_MODEL_ID: 'anthropic.claude-3-sonnet-20240229-v1:0',
        PYTHON_SERVICE_URL: 'http://python-service:8001',
        NODEJS_SERVICE_URL: 'http://nodejs-service:8002',
        RUST_SERVICE_URL: 'http://rust-service:8003'
      },
      vpc: props.vpc,
      logRetention: logs.RetentionDays.ONE_WEEK
    });
    
    // Grant Bedrock permissions
    orchestrator.addToRolePolicy(new iam.PolicyStatement({
      actions: ['bedrock:InvokeModel'],
      resources: ['*']
    }));
    
    // API Gateway
    const api = new apigateway.RestApi(this, 'Api', {
      restApiName: 'Frankenstein Seance API',
      deployOptions: {
        stageName: 'prod',
        loggingLevel: apigateway.MethodLoggingLevel.INFO,
        dataTraceEnabled: true
      },
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS
      }
    });
    
    // Routes
    const analyze = api.root.addResource('analyze');
    analyze.addMethod('POST', new apigateway.LambdaIntegration(orchestrator));
    
    this.apiUrl = api.url;
  }
}
```

## Database Construct

### RDS PostgreSQL
```typescript
import * as rds from 'aws-cdk-lib/aws-rds';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as secretsmanager from 'aws-cdk-lib/aws-secretsmanager';
import { Construct } from 'constructs';

interface DatabaseConstructProps {
  vpc: ec2.IVpc;
}

export class DatabaseConstruct extends Construct {
  public readonly instance: rds.DatabaseInstance;
  public readonly secret: secretsmanager.ISecret;
  
  constructor(scope: Construct, id: string, props: DatabaseConstructProps) {
    super(scope, id);
    
    // Database credentials
    const dbSecret = new secretsmanager.Secret(this, 'DBSecret', {
      generateSecretString: {
        secretStringTemplate: JSON.stringify({ username: 'admin' }),
        generateStringKey: 'password',
        excludePunctuation: true
      }
    });
    
    // RDS instance
    this.instance = new rds.DatabaseInstance(this, 'Instance', {
      engine: rds.DatabaseInstanceEngine.postgres({
        version: rds.PostgresEngineVersion.VER_15
      }),
      instanceType: ec2.InstanceType.of(
        ec2.InstanceClass.T4G,
        ec2.InstanceSize.MICRO
      ),
      vpc: props.vpc,
      vpcSubnets: {
        subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS
      },
      credentials: rds.Credentials.fromSecret(dbSecret),
      databaseName: 'frankenstein_seance',
      allocatedStorage: 20,
      maxAllocatedStorage: 100,
      backupRetention: cdk.Duration.days(7),
      deletionProtection: false,
      removalPolicy: cdk.RemovalPolicy.DESTROY
    });
    
    this.secret = dbSecret;
  }
}
```

## ECS Construct

### Fargate Services
```typescript
import * as ecs from 'aws-cdk-lib/aws-ecs';
import * as ecr from 'aws-cdk-lib/aws-ecr';
import * as elbv2 from 'aws-cdk-lib/aws-elasticloadbalancingv2';
import { Construct } from 'constructs';

export class PolyglotServicesConstruct extends Construct {
  constructor(scope: Construct, id: string, props: { vpc: ec2.IVpc }) {
    super(scope, id);
    
    // ECS Cluster
    const cluster = new ecs.Cluster(this, 'Cluster', {
      vpc: props.vpc,
      containerInsights: true
    });
    
    // Application Load Balancer
    const alb = new elbv2.ApplicationLoadBalancer(this, 'ALB', {
      vpc: props.vpc,
      internetFacing: false
    });
    
    // Python Service
    this.createService(cluster, alb, {
      name: 'python-service',
      port: 8001,
      image: ecs.ContainerImage.fromAsset('../services/python-service')
    });
    
    // Node.js Service
    this.createService(cluster, alb, {
      name: 'nodejs-service',
      port: 8002,
      image: ecs.ContainerImage.fromAsset('../services/nodejs-service')
    });
    
    // Rust Service
    this.createService(cluster, alb, {
      name: 'rust-service',
      port: 8003,
      image: ecs.ContainerImage.fromAsset('../services/rust-service')
    });
  }
  
  private createService(
    cluster: ecs.ICluster,
    alb: elbv2.ApplicationLoadBalancer,
    config: { name: string; port: number; image: ecs.ContainerImage }
  ) {
    const taskDef = new ecs.FargateTaskDefinition(this, `${config.name}-task`, {
      memoryLimitMiB: 512,
      cpu: 256
    });
    
    taskDef.addContainer(config.name, {
      image: config.image,
      portMappings: [{ containerPort: config.port }],
      logging: ecs.LogDrivers.awsLogs({ streamPrefix: config.name })
    });
    
    const service = new ecs.FargateService(this, `${config.name}-service`, {
      cluster,
      taskDefinition: taskDef,
      desiredCount: 1
    });
    
    const targetGroup = alb.addListener(`${config.name}-listener`, {
      port: config.port,
      protocol: elbv2.ApplicationProtocol.HTTP
    }).addTargets(`${config.name}-target`, {
      port: config.port,
      targets: [service],
      healthCheck: {
        path: '/health',
        interval: cdk.Duration.seconds(30)
      }
    });
  }
}
```

## Best Practices
- Use constructs for reusable components
- Use removal policies appropriately
- Enable logging and monitoring
- Use secrets manager for credentials
- Use VPC for private resources
- Tag all resources
- Use CDK context for configuration
- Write infrastructure tests
- Use least privilege IAM policies
- Enable encryption at rest
- Use CloudWatch alarms
- Document stack outputs
