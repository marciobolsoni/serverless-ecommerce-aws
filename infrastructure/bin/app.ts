#!/usr/bin/env node
import "source-map-support/register";
import * as cdk from "aws-cdk-lib";
import { DatabaseStack } from "../lib/database-stack";
import { AuthStack } from "../lib/auth-stack";
import { ApiStack } from "../lib/api-stack";
import { EventBusStack } from "../lib/eventbus-stack";
import { QueueStack } from "../lib/queue-stack";
import { OrderProcessingStack } from "../lib/order-processing-stack";
import { FrontendStack } from "../lib/frontend-stack";
import { MonitoringStack } from "../lib/monitoring-stack";

const app = new cdk.App();

const envName = app.node.tryGetContext("env") || "dev";

const envConfig = {
  account: process.env.CDK_DEFAULT_ACCOUNT,
  region: process.env.CDK_DEFAULT_REGION || "us-east-1",
};

const tags = {
  Project: "ServerlessEcommerce",
  Environment: envName,
  ManagedBy: "AWS-CDK",
};

// ─── 1. Database Stack ───────────────────────────────────────────────
const databaseStack = new DatabaseStack(app, `EcommerceDatabase-${envName}`, {
  env: envConfig,
  tags,
  envName,
});

// ─── 2. Auth Stack (Cognito) ─────────────────────────────────────────
const authStack = new AuthStack(app, `EcommerceAuth-${envName}`, {
  env: envConfig,
  tags,
  envName,
});

// ─── 3. Event Bus Stack (EventBridge) ────────────────────────────────
const eventBusStack = new EventBusStack(app, `EcommerceEventBus-${envName}`, {
  env: envConfig,
  tags,
  envName,
});

// ─── 4. Queue Stack (SQS) ───────────────────────────────────────────
const queueStack = new QueueStack(app, `EcommerceQueue-${envName}`, {
  env: envConfig,
  tags,
  envName,
  eventBus: eventBusStack.orderEventBus,
});

// ─── 5. API Stack (API Gateway + Lambda) ─────────────────────────────
const apiStack = new ApiStack(app, `EcommerceApi-${envName}`, {
  env: envConfig,
  tags,
  envName,
  productTable: databaseStack.productTable,
  basketTable: databaseStack.basketTable,
  orderTable: databaseStack.orderTable,
  userPool: authStack.userPool,
  eventBus: eventBusStack.orderEventBus,
});

// ─── 6. Order Processing Stack (Step Functions) ──────────────────────
const orderProcessingStack = new OrderProcessingStack(
  app,
  `EcommerceOrderProcessing-${envName}`,
  {
    env: envConfig,
    tags,
    envName,
    orderTable: databaseStack.orderTable,
    orderQueue: queueStack.orderQueue,
    eventBus: eventBusStack.orderEventBus,
  }
);

// ─── 7. Frontend Hosting Stack (S3 + CloudFront) ─────────────────────
const frontendStack = new FrontendStack(app, `EcommerceFrontend-${envName}`, {
  env: envConfig,
  tags,
  envName,
});

// ─── 8. Monitoring Stack (CloudWatch) ────────────────────────────────
const monitoringStack = new MonitoringStack(
  app,
  `EcommerceMonitoring-${envName}`,
  {
    env: envConfig,
    tags,
    envName,
  }
);

// ─── Stack Dependencies ──────────────────────────────────────────────
apiStack.addDependency(databaseStack);
apiStack.addDependency(authStack);
apiStack.addDependency(eventBusStack);
queueStack.addDependency(eventBusStack);
orderProcessingStack.addDependency(databaseStack);
orderProcessingStack.addDependency(queueStack);
orderProcessingStack.addDependency(eventBusStack);

app.synth();
