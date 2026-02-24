import * as cdk from "aws-cdk-lib";
import { Construct } from "constructs";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as sfn from "aws-cdk-lib/aws-stepfunctions";
import * as tasks from "aws-cdk-lib/aws-stepfunctions-tasks";
import * as sqs from "aws-cdk-lib/aws-sqs";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import * as events from "aws-cdk-lib/aws-events";
import * as eventsources from "aws-cdk-lib/aws-lambda-event-sources";
import * as sns from "aws-cdk-lib/aws-sns";
import * as subscriptions from "aws-cdk-lib/aws-sns-subscriptions";
import * as logs from "aws-cdk-lib/aws-logs";
import * as path from "path";

interface OrderProcessingStackProps extends cdk.StackProps {
  envName: string;
  orderTable: dynamodb.Table;
  orderQueue: sqs.Queue;
  eventBus: events.EventBus;
}

export class OrderProcessingStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: OrderProcessingStackProps) {
    super(scope, id, props);

    // ─── SNS Topic for Order Notifications ─────────────────────────
    const orderNotificationTopic = new sns.Topic(this, "OrderNotificationTopic", {
      topicName: `${props.envName}-ecommerce-order-notifications`,
      displayName: "E-Commerce Order Notifications",
    });

    // ─── Lambda: Validate Order ────────────────────────────────────
    const validateOrderFn = new lambda.Function(this, "ValidateOrderFunction", {
      functionName: `${props.envName}-validate-order`,
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: "validate-order.handler",
      code: lambda.Code.fromAsset(path.join(__dirname, "../lambda/ordering")),
      memorySize: 256,
      timeout: cdk.Duration.seconds(30),
      environment: {
        ORDER_TABLE_NAME: props.orderTable.tableName,
        ENV_NAME: props.envName,
      },
      tracing: lambda.Tracing.ACTIVE,
      logRetention: logs.RetentionDays.ONE_WEEK,
    });
    props.orderTable.grantReadWriteData(validateOrderFn);

    // ─── Lambda: Process Payment ───────────────────────────────────
    const processPaymentFn = new lambda.Function(this, "ProcessPaymentFunction", {
      functionName: `${props.envName}-process-payment`,
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: "process-payment.handler",
      code: lambda.Code.fromAsset(path.join(__dirname, "../lambda/ordering")),
      memorySize: 256,
      timeout: cdk.Duration.seconds(30),
      environment: {
        ORDER_TABLE_NAME: props.orderTable.tableName,
        ENV_NAME: props.envName,
      },
      tracing: lambda.Tracing.ACTIVE,
      logRetention: logs.RetentionDays.ONE_WEEK,
    });
    props.orderTable.grantReadWriteData(processPaymentFn);

    // ─── Lambda: Update Inventory ──────────────────────────────────
    const updateInventoryFn = new lambda.Function(this, "UpdateInventoryFunction", {
      functionName: `${props.envName}-update-inventory`,
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: "update-inventory.handler",
      code: lambda.Code.fromAsset(path.join(__dirname, "../lambda/ordering")),
      memorySize: 256,
      timeout: cdk.Duration.seconds(30),
      environment: {
        ORDER_TABLE_NAME: props.orderTable.tableName,
        ENV_NAME: props.envName,
      },
      tracing: lambda.Tracing.ACTIVE,
      logRetention: logs.RetentionDays.ONE_WEEK,
    });
    props.orderTable.grantReadWriteData(updateInventoryFn);

    // ─── Lambda: Send Notification ─────────────────────────────────
    const sendNotificationFn = new lambda.Function(this, "SendNotificationFunction", {
      functionName: `${props.envName}-send-notification`,
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: "send-notification.handler",
      code: lambda.Code.fromAsset(path.join(__dirname, "../lambda/ordering")),
      memorySize: 256,
      timeout: cdk.Duration.seconds(30),
      environment: {
        ORDER_TABLE_NAME: props.orderTable.tableName,
        SNS_TOPIC_ARN: orderNotificationTopic.topicArn,
        ENV_NAME: props.envName,
      },
      tracing: lambda.Tracing.ACTIVE,
      logRetention: logs.RetentionDays.ONE_WEEK,
    });
    orderNotificationTopic.grantPublish(sendNotificationFn);
    props.orderTable.grantReadData(sendNotificationFn);

    // ─── Step Functions: Order Processing Workflow ──────────────────

    // Step 1: Validate Order
    const validateOrder = new tasks.LambdaInvoke(this, "ValidateOrder", {
      lambdaFunction: validateOrderFn,
      outputPath: "$.Payload",
      retryOnServiceExceptions: true,
    });

    // Step 2: Process Payment
    const processPayment = new tasks.LambdaInvoke(this, "ProcessPayment", {
      lambdaFunction: processPaymentFn,
      outputPath: "$.Payload",
      retryOnServiceExceptions: true,
    });

    // Step 3: Update Inventory
    const updateInventory = new tasks.LambdaInvoke(this, "UpdateInventory", {
      lambdaFunction: updateInventoryFn,
      outputPath: "$.Payload",
      retryOnServiceExceptions: true,
    });

    // Step 4: Send Notification
    const sendNotification = new tasks.LambdaInvoke(this, "SendNotification", {
      lambdaFunction: sendNotificationFn,
      outputPath: "$.Payload",
      retryOnServiceExceptions: true,
    });

    // Failure states
    const orderFailed = new sfn.Fail(this, "OrderFailed", {
      cause: "Order processing failed",
      error: "OrderProcessingError",
    });

    const orderSucceeded = new sfn.Succeed(this, "OrderSucceeded");

    // ─── State Machine Definition ──────────────────────────────────
    const definition = validateOrder
      .addCatch(orderFailed, { errors: ["States.ALL"], resultPath: "$.error" })
      .next(
        new sfn.Choice(this, "IsOrderValid?")
          .when(
            sfn.Condition.stringEquals("$.status", "VALIDATED"),
            processPayment
              .addCatch(orderFailed, { errors: ["States.ALL"], resultPath: "$.error" })
              .next(
                new sfn.Choice(this, "IsPaymentSuccessful?")
                  .when(
                    sfn.Condition.stringEquals("$.status", "PAYMENT_CONFIRMED"),
                    updateInventory
                      .addCatch(orderFailed, { errors: ["States.ALL"], resultPath: "$.error" })
                      .next(
                        sendNotification.next(orderSucceeded)
                      )
                  )
                  .otherwise(
                    new tasks.LambdaInvoke(this, "SendPaymentFailureNotification", {
                      lambdaFunction: sendNotificationFn,
                      outputPath: "$.Payload",
                    }).next(orderFailed)
                  )
              )
          )
          .otherwise(
            new tasks.LambdaInvoke(this, "SendValidationFailureNotification", {
              lambdaFunction: sendNotificationFn,
              outputPath: "$.Payload",
            }).next(orderFailed)
          )
      );

    const stateMachine = new sfn.StateMachine(this, "OrderProcessingStateMachine", {
      stateMachineName: `${props.envName}-order-processing`,
      definitionBody: sfn.DefinitionBody.fromChainable(definition),
      timeout: cdk.Duration.minutes(5),
      tracingEnabled: true,
      logs: {
        destination: new logs.LogGroup(this, "StateMachineLogGroup", {
          logGroupName: `/aws/stepfunctions/${props.envName}-order-processing`,
          retention: logs.RetentionDays.ONE_WEEK,
          removalPolicy: cdk.RemovalPolicy.DESTROY,
        }),
        level: sfn.LogLevel.ALL,
      },
    });

    // ─── Lambda: SQS Consumer (triggers Step Functions) ────────────
    const sqsConsumerFn = new lambda.Function(this, "SqsConsumerFunction", {
      functionName: `${props.envName}-sqs-order-consumer`,
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: "sqs-consumer.handler",
      code: lambda.Code.fromAsset(path.join(__dirname, "../lambda/ordering")),
      memorySize: 256,
      timeout: cdk.Duration.seconds(60),
      environment: {
        STATE_MACHINE_ARN: stateMachine.stateMachineArn,
        ENV_NAME: props.envName,
      },
      tracing: lambda.Tracing.ACTIVE,
      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    // Grant SQS consumer permission to start Step Functions execution
    stateMachine.grantStartExecution(sqsConsumerFn);

    // SQS Event Source for the consumer
    sqsConsumerFn.addEventSource(
      new eventsources.SqsEventSource(props.orderQueue, {
        batchSize: 1,
        maxBatchingWindow: cdk.Duration.seconds(5),
      })
    );

    // ─── Outputs ───────────────────────────────────────────────────
    new cdk.CfnOutput(this, "StateMachineArn", {
      value: stateMachine.stateMachineArn,
      description: "Order Processing State Machine ARN",
      exportName: `${props.envName}-StateMachineArn`,
    });

    new cdk.CfnOutput(this, "OrderNotificationTopicArn", {
      value: orderNotificationTopic.topicArn,
      description: "SNS Order Notification Topic ARN",
      exportName: `${props.envName}-OrderNotificationTopicArn`,
    });
  }
}
