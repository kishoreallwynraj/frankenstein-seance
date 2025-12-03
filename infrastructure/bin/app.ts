#!/usr/bin/env node
/// <reference types="node" />
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { FrankensteinStack } from '../lib/frankenstein-stack';

const app = new cdk.App();

// Get environment configuration from context or environment variables
const account = process.env.CDK_DEFAULT_ACCOUNT || process.env.AWS_ACCOUNT_ID;
const region = process.env.CDK_DEFAULT_REGION || process.env.AWS_REGION || 'us-east-1';

new FrankensteinStack(app, 'FrankensteinSeanceStack', {
  env: {
    account,
    region
  },
  description: 'Frankenstein\'s Séance - AI-powered code analysis with polyglot architecture',
  tags: {
    Project: 'FrankensteinSeance',
    Environment: 'Production',
    ManagedBy: 'CDK'
  }
});

app.synth();
