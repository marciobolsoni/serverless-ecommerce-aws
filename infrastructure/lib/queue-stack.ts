import * as cdk from "aws-cdk-lib";
import { Construct } from "constructs";
import * as sqs from "aws-cdk-lib/aws-sqs";
import * as events from "aws-cdk-lib/aws-events";
import * as targets from "aws-cdk-lib/aws-events-targets";

interface QueueStackProps extends cdk.StackProps {
  envName: string;
  eventBus: events.EventBus;
}

export class QueueStack extends cdk.Stack {
  public readonly orderQueue: sqs.Queue;
  public readonly orderDLQ: sqs.Queue;

  constructor(scope: Construct, id: string, props: QueueStackProps) {
    super(scope, id, props);

    // ─── Dead Letter Queue ─────────────────────────────────────────
    this.orderDLQ = new sqs.Queue(this, "OrderDeadLetterQueue", {
      queueName: `${props.envName}-ecommerce-order-dlq`,
      retentionPeriod: cdk.Duration.days(14),
      visibilityTimeout: cdk.Duration.seconds(300),
    });

    // ─── Order Processing Queue ────────────────────────────────────
    this.orderQueue = new sqs.Queue(this, "OrderQueue", {
      queueName: `${props.envName}-ecommerce-order-queue`,
      visibilityTimeout: cdk.Duration.seconds(60),
      retentionPeriod: cdk.Duration.days(4),
      receiveMessageWaitTimeSeconds: 20, // Long polling
      deadLetterQueue: {
        queue: this.orderDLQ,
        maxReceiveCount: 3, // After 3 failed attempts, move to DLQ
      },
    });

    // ─── EventBridge Rule → SQS (Topic-Queue Chaining) ────────────
    const checkoutRule = new events.Rule(this, "CheckoutEventRule", {
      ruleName: `${props.envName}-checkout-to-order-queue`,
      description: "Routes checkout events from basket to order queue",
      eventBus: props.eventBus,
      eventPattern: {
        source: ["com.ecommerce.basket"],
        detailType: ["CheckoutBasket"],
      },
    });

    checkoutRule.addTarget(new targets.SqsQueue(this.orderQueue));

    // ─── EventBridge Rule for Order Status Updates ─────────────────
    const orderStatusRule = new events.Rule(this, "OrderStatusRule", {
      ruleName: `${props.envName}-order-status-updates`,
      description: "Captures order status change events",
      eventBus: props.eventBus,
      eventPattern: {
        source: ["com.ecommerce.ordering"],
        detailType: ["OrderStatusChanged"],
      },
    });

    // ─── Outputs ───────────────────────────────────────────────────
    new cdk.CfnOutput(this, "OrderQueueUrl", {
      value: this.orderQueue.queueUrl,
      description: "SQS Order Queue URL",
      exportName: `${props.envName}-OrderQueueUrl`,
    });

    new cdk.CfnOutput(this, "OrderQueueArn", {
      value: this.orderQueue.queueArn,
      description: "SQS Order Queue ARN",
      exportName: `${props.envName}-OrderQueueArn`,
    });

    new cdk.CfnOutput(this, "OrderDLQUrl", {
      value: this.orderDLQ.queueUrl,
      description: "SQS Order Dead Letter Queue URL",
      exportName: `${props.envName}-OrderDLQUrl`,
    });
  }
}
