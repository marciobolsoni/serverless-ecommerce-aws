const { SNSClient, PublishCommand } = require("@aws-sdk/client-sns");
const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, UpdateCommand } = require("@aws-sdk/lib-dynamodb");

const snsClient = new SNSClient({});
const dynamoClient = new DynamoDBClient({});
const dynamodb = DynamoDBDocumentClient.from(dynamoClient);

const TABLE_NAME = process.env.ORDER_TABLE_NAME;
const SNS_TOPIC_ARN = process.env.SNS_TOPIC_ARN;

// ─── Send Notification Handler ───────────────────────────────────────
// Step 4 (final step) in the Order Processing workflow.
// Sends order confirmation or failure notifications via SNS.
// Updates the final order status to "COMPLETED" or "FAILED".
// ──────────────────────────────────────────────────────────────────────
exports.handler = async (event) => {
  console.log("Send Notification invoked:", JSON.stringify(event, null, 2));

  const { orderId, userId, totalPrice, status, items } = event;

  try {
    const isSuccess =
      status === "INVENTORY_UPDATED" || status === "PAYMENT_CONFIRMED";
    const finalStatus = isSuccess ? "COMPLETED" : "FAILED";

    // ─── Build Notification Message ──────────────────────────────
    let subject, message;

    if (isSuccess) {
      subject = `Order Confirmed - #${orderId}`;
      message = JSON.stringify(
        {
          type: "ORDER_CONFIRMATION",
          orderId,
          userId,
          totalPrice,
          itemCount: items ? items.length : 0,
          status: finalStatus,
          message: `Your order #${orderId} has been confirmed and is being prepared for shipping.`,
          estimatedDelivery: getEstimatedDelivery(),
          timestamp: new Date().toISOString(),
        },
        null,
        2
      );
    } else {
      subject = `Order Failed - #${orderId}`;
      message = JSON.stringify(
        {
          type: "ORDER_FAILURE",
          orderId,
          userId,
          status: finalStatus,
          reason: event.validationErrors
            ? "Order validation failed"
            : "Payment processing failed",
          message: `We're sorry, but your order #${orderId} could not be processed. Please try again.`,
          timestamp: new Date().toISOString(),
        },
        null,
        2
      );
    }

    // ─── Publish to SNS ──────────────────────────────────────────
    if (SNS_TOPIC_ARN) {
      await snsClient.send(
        new PublishCommand({
          TopicArn: SNS_TOPIC_ARN,
          Subject: subject,
          Message: message,
          MessageAttributes: {
            orderStatus: {
              DataType: "String",
              StringValue: finalStatus,
            },
            userId: {
              DataType: "String",
              StringValue: userId,
            },
          },
        })
      );
      console.log("Notification sent via SNS");
    }

    // ─── Update Final Order Status ───────────────────────────────
    await dynamodb.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: { userId, orderId },
        UpdateExpression:
          "SET #status = :status, #completedAt = :completedAt, #updatedAt = :updatedAt",
        ExpressionAttributeNames: {
          "#status": "status",
          "#completedAt": "completedAt",
          "#updatedAt": "updatedAt",
        },
        ExpressionAttributeValues: {
          ":status": finalStatus,
          ":completedAt": new Date().toISOString(),
          ":updatedAt": new Date().toISOString(),
        },
      })
    );

    console.log(`Order ${orderId} final status: ${finalStatus}`);

    return {
      ...event,
      status: finalStatus,
      notificationSent: true,
      completedAt: new Date().toISOString(),
    };
  } catch (error) {
    console.error("Notification error:", error);
    throw error;
  }
};

// ─── Helper: Estimated Delivery ─────────────────────────────────────
function getEstimatedDelivery() {
  const deliveryDate = new Date();
  deliveryDate.setDate(deliveryDate.getDate() + 5); // 5 business days
  return deliveryDate.toISOString().split("T")[0];
}
