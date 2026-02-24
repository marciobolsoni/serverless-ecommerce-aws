import * as cdk from "aws-cdk-lib";
import { Construct } from "constructs";
import * as events from "aws-cdk-lib/aws-events";

interface EventBusStackProps extends cdk.StackProps {
  envName: string;
}

export class EventBusStack extends cdk.Stack {
  public readonly orderEventBus: events.EventBus;

  constructor(scope: Construct, id: string, props: EventBusStackProps) {
    super(scope, id, props);

    // ─── Custom Event Bus ──────────────────────────────────────────
    this.orderEventBus = new events.EventBus(this, "EcommerceEventBus", {
      eventBusName: `${props.envName}-ecommerce-event-bus`,
    });

    // ─── Event Bus Archive (for replay capability) ─────────────────
    this.orderEventBus.archive("EcommerceEventArchive", {
      archiveName: `${props.envName}-ecommerce-event-archive`,
      description: "Archive for all e-commerce events",
      eventPattern: {
        account: [cdk.Stack.of(this).account],
      },
      retention: cdk.Duration.days(30),
    });

    // ─── Outputs ───────────────────────────────────────────────────
    new cdk.CfnOutput(this, "EventBusName", {
      value: this.orderEventBus.eventBusName,
      description: "EventBridge Event Bus Name",
      exportName: `${props.envName}-EventBusName`,
    });

    new cdk.CfnOutput(this, "EventBusArn", {
      value: this.orderEventBus.eventBusArn,
      description: "EventBridge Event Bus ARN",
      exportName: `${props.envName}-EventBusArn`,
    });
  }
}
