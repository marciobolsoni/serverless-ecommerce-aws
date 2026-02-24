const { SFNClient, StartExecutionCommand } = require("@aws-sdk/client-sfn");

const sfnClient = new SFNClient({});
const STATE_MACHINE_ARN = process.env.STATE_MACHINE_ARN;

// ─── SQS Consumer Handler ────────────────────────────────────────────
// This Lambda is triggered by SQS messages from the order queue.
// It receives checkout events published by the Basket microservice
// via EventBridge → SQS (Topic-Queue Chaining pattern) and starts
// the Step Functions order processing workflow.
// ──────────────────────────────────────────────────────────────────────
exports.handler = async (event) => {
  console.log("SQS Consumer invoked:", JSON.stringify(event, null, 2));

  const results = [];

  for (const record of event.Records) {
    try {
      // Parse the EventBridge event wrapper from SQS
      const eventBridgeEvent = JSON.parse(record.body);
      const orderDetail = eventBridgeEvent.detail;

      console.log("Processing order:", JSON.stringify(orderDetail, null, 2));

      // Start Step Functions execution for order processing
      const executionResult = await sfnClient.send(
        new StartExecutionCommand({
          stateMachineArn: STATE_MACHINE_ARN,
          name: `order-${orderDetail.orderId}-${Date.now()}`,
          input: JSON.stringify({
            orderId: orderDetail.orderId,
            userId: orderDetail.userId,
            items: orderDetail.items,
            totalPrice: orderDetail.totalPrice,
            shippingAddress: orderDetail.shippingAddress,
            paymentMethod: orderDetail.paymentMethod,
            orderDate: orderDetail.orderDate,
            status: "RECEIVED",
          }),
        })
      );

      console.log(
        "Step Functions execution started:",
        executionResult.executionArn
      );

      results.push({
        orderId: orderDetail.orderId,
        executionArn: executionResult.executionArn,
        status: "STARTED",
      });
    } catch (error) {
      console.error("Error processing SQS record:", error);
      // Throwing error will cause the message to be retried
      // After maxReceiveCount failures, it goes to DLQ
      throw error;
    }
  }

  return {
    statusCode: 200,
    body: JSON.stringify({
      message: `Processed ${results.length} order(s)`,
      results,
    }),
  };
};
