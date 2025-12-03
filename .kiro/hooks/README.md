# Kiro Agent Hooks for Frankenstein's Séance

This directory contains Kiro agent hooks that automate common development and deployment tasks.

## Available Hooks

### Backend/Lambda Hooks

#### 🔨 build-all-lambdas.yml
**Purpose**: Compile all Lambda functions  
**When to use**: Before deployment or when you want to ensure all Lambdas are built  
**What it does**:
- Builds upload-handler
- Builds orchestrator
- Builds history-handler

#### 🧪 test-all-lambdas.yml
**Purpose**: Run unit tests for all Lambda functions  
**When to use**: Before committing code or deploying  
**What it does**:
- Runs tests for upload-handler
- Runs tests for orchestrator
- Runs tests for history-handler

#### ✅ build-and-test-lambdas.yml
**Purpose**: Test then build all Lambda functions  
**When to use**: Complete validation before deployment  
**What it does**:
- Runs all Lambda tests
- If tests pass, builds all Lambdas
- Ensures code quality before deployment

### Infrastructure Hooks

#### 🏗️ build-infrastructure.yml
**Purpose**: Compile CDK infrastructure code  
**When to use**: After modifying CDK stack definitions  
**What it does**:
- Installs CDK dependencies
- Compiles TypeScript CDK code

#### 📋 cdk-synth.yml
**Purpose**: Generate CloudFormation templates from CDK  
**When to use**: To preview what will be deployed  
**What it does**:
- Builds all Lambda functions
- Builds infrastructure code
- Synthesizes CloudFormation templates
- Output available in `infrastructure/cdk.out/`

#### 🚀 deploy-to-aws.yml
**Purpose**: Complete deployment pipeline  
**When to use**: Deploy the entire stack to AWS  
**What it does**:
- Runs all Lambda tests
- Builds all Lambda functions
- Builds infrastructure
- Deploys to AWS using CDK
- **Note**: Requires AWS credentials configured

### Frontend Hooks

#### 🎨 build-frontend.yml
**Purpose**: Build all frontend microfrontends  
**When to use**: Before deploying frontend or testing integration  
**What it does**:
- Builds Vue header component
- Builds Svelte uploader component
- Builds Angular personas component
- Builds Solid.js results component
- Builds React shell application

## How to Use Hooks

### In Kiro IDE

1. Open the **Agent Hooks** panel in Kiro
2. Find the hook you want to run
3. Click the ▶️ button to execute
4. Watch the progress in the output panel

### From Command Palette

1. Open Command Palette (Ctrl/Cmd + Shift + P)
2. Type "Run Agent Hook"
3. Select the hook you want to run

### Recommended Workflow

#### During Development
```
1. Make code changes
2. Run: test-all-lambdas.yml
3. Fix any failing tests
4. Run: build-all-lambdas.yml
```

#### Before Deployment
```
1. Run: build-and-test-lambdas.yml
2. Run: cdk-synth.yml (to preview changes)
3. Review CloudFormation template
4. Run: deploy-to-aws.yml
```

#### Frontend Development
```
1. Make changes to microfrontends
2. Run: build-frontend.yml
3. Test in browser
```

## Hook Configuration

All hooks are YAML files with the following structure:

```yaml
name: Hook Name
description: What this hook does
trigger: manual  # or on_save, on_file_change, etc.

steps:
  - name: Step Name
    command: command to run
    workingDirectory: relative/path
```

## Adding New Hooks

To create a new hook:

1. Create a new `.yml` file in `.kiro/hooks/`
2. Follow the structure above
3. Test the hook manually
4. Document it in this README

## Tips

- **Parallel Execution**: Hooks run steps sequentially by default
- **Error Handling**: If a step fails, the hook stops
- **Output**: All command output is shown in Kiro's output panel
- **Working Directory**: Paths are relative to workspace root

## Future Enhancements (Task 33)

These basic hooks will be expanded in Task 33 with:
- Auto-compile on file save
- Watch mode for continuous testing
- Sample code analyzer
- Rollback automation
- More sophisticated error handling

## Troubleshooting

### Hook fails with "command not found"
- Ensure npm dependencies are installed
- Check that you're in the correct workspace

### AWS deployment fails
- Verify AWS credentials are configured
- Check AWS CLI is installed
- Ensure you have necessary permissions

### Tests fail
- Run tests individually to identify the issue
- Check test output for specific errors
- Ensure all dependencies are installed

## Benefits for Hackathon

These hooks demonstrate:
- ✅ Automation of repetitive tasks
- ✅ Consistent build and deployment process
- ✅ Reduced human error
- ✅ Faster iteration cycles
- ✅ Better developer experience with Kiro

Perfect for showing how Kiro improves the development workflow!
