#!/bin/bash

# Script to find the ALB endpoint for polyglot services
# Run this if get-endpoints.sh couldn't find the ALB

set -e

echo "========================================="
echo "Finding ALB Endpoint for Polyglot Services"
echo "========================================="
echo ""

REGION=${1:-us-east-1}

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}Searching for Application Load Balancers...${NC}"
echo ""

# Method 1: Find by tags
echo "Method 1: Searching by tags..."
ALB_DNS=$(aws elbv2 describe-load-balancers \
    --region "$REGION" \
    --query "LoadBalancers[?contains(LoadBalancerName, 'Frankenstein') || contains(LoadBalancerName, 'Polyglot')].DNSName" \
    --output text 2>/dev/null | head -1)

if [ -n "$ALB_DNS" ]; then
    echo -e "${GREEN}✓ Found ALB:${NC} $ALB_DNS"
else
    echo "Not found by name pattern"
fi

# Method 2: Find by VPC
if [ -z "$ALB_DNS" ]; then
    echo ""
    echo "Method 2: Searching by VPC..."
    
    # Find VPC with Frankenstein tag
    VPC_ID=$(aws ec2 describe-vpcs \
        --region "$REGION" \
        --filters "Name=tag:Name,Values=*Frankenstein*" \
        --query "Vpcs[0].VpcId" \
        --output text 2>/dev/null)
    
    if [ -n "$VPC_ID" ] && [ "$VPC_ID" != "None" ]; then
        echo "Found VPC: $VPC_ID"
        
        ALB_DNS=$(aws elbv2 describe-load-balancers \
            --region "$REGION" \
            --query "LoadBalancers[?VpcId=='$VPC_ID'].DNSName" \
            --output text 2>/dev/null | head -1)
        
        if [ -n "$ALB_DNS" ]; then
            echo -e "${GREEN}✓ Found ALB in VPC:${NC} $ALB_DNS"
        fi
    fi
fi

# Method 3: Find by ECS service
if [ -z "$ALB_DNS" ]; then
    echo ""
    echo "Method 3: Searching via ECS services..."
    
    # Find ECS cluster
    CLUSTER=$(aws ecs list-clusters \
        --region "$REGION" \
        --query "clusterArns[?contains(@, 'Frankenstein') || contains(@, 'Polyglot')]" \
        --output text 2>/dev/null | head -1)
    
    if [ -n "$CLUSTER" ]; then
        echo "Found ECS cluster: $(basename $CLUSTER)"
        
        # Get target group from ECS service
        TARGET_GROUP=$(aws ecs describe-services \
            --cluster "$CLUSTER" \
            --services $(aws ecs list-services --cluster "$CLUSTER" --region "$REGION" --query "serviceArns[0]" --output text) \
            --region "$REGION" \
            --query "services[0].loadBalancers[0].targetGroupArn" \
            --output text 2>/dev/null)
        
        if [ -n "$TARGET_GROUP" ] && [ "$TARGET_GROUP" != "None" ]; then
            # Get ALB from target group
            ALB_ARN=$(aws elbv2 describe-target-groups \
                --target-group-arns "$TARGET_GROUP" \
                --region "$REGION" \
                --query "TargetGroups[0].LoadBalancerArns[0]" \
                --output text 2>/dev/null)
            
            if [ -n "$ALB_ARN" ]; then
                ALB_DNS=$(aws elbv2 describe-load-balancers \
                    --load-balancer-arns "$ALB_ARN" \
                    --region "$REGION" \
                    --query "LoadBalancers[0].DNSName" \
                    --output text 2>/dev/null)
                
                if [ -n "$ALB_DNS" ]; then
                    echo -e "${GREEN}✓ Found ALB via ECS:${NC} $ALB_DNS"
                fi
            fi
        fi
    fi
fi

# Method 4: List all ALBs
if [ -z "$ALB_DNS" ]; then
    echo ""
    echo "Method 4: Listing all Application Load Balancers..."
    
    aws elbv2 describe-load-balancers \
        --region "$REGION" \
        --query "LoadBalancers[?Type=='application'].[LoadBalancerName,DNSName,Scheme]" \
        --output table 2>/dev/null
    
    echo ""
    echo -e "${YELLOW}Please identify your ALB from the list above${NC}"
fi

echo ""
echo "========================================="
echo "Results"
echo "========================================="
echo ""

if [ -n "$ALB_DNS" ]; then
    echo -e "${GREEN}✓ ALB Endpoint Found${NC}"
    echo ""
    echo "Add these to your .env file:"
    echo ""
    echo "PYTHON_SERVICE_URL=http://${ALB_DNS}:8001"
    echo "NODEJS_SERVICE_URL=http://${ALB_DNS}:8002"
    echo "RUST_SERVICE_URL=http://${ALB_DNS}:8003"
    echo ""
    
    # Test if ALB is accessible
    echo "Testing accessibility..."
    if curl -s --connect-timeout 5 "http://${ALB_DNS}:8001/health" &> /dev/null; then
        echo -e "${GREEN}✓ ALB is accessible from this machine${NC}"
    else
        echo -e "${YELLOW}⚠ ALB is not accessible from this machine${NC}"
        echo "This is normal if the ALB is in a private subnet."
        echo ""
        echo "To access private services:"
        echo "  1. Run tests from EC2 instance in same VPC"
        echo "  2. Use VPN connection"
        echo "  3. Use AWS Systems Manager Session Manager"
        echo "  4. Set up bastion host"
    fi
else
    echo -e "${YELLOW}⚠ Could not automatically find ALB${NC}"
    echo ""
    echo "Manual steps:"
    echo "  1. Go to AWS Console → EC2 → Load Balancers"
    echo "  2. Find the Application Load Balancer for your stack"
    echo "  3. Copy the DNS name"
    echo "  4. Add to .env file:"
    echo ""
    echo "     PYTHON_SERVICE_URL=http://your-alb-dns:8001"
    echo "     NODEJS_SERVICE_URL=http://your-alb-dns:8002"
    echo "     RUST_SERVICE_URL=http://your-alb-dns:8003"
fi

echo ""
