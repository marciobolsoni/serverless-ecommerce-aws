const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, UpdateCommand } = require("@aws-sdk/lib-dynamodb");

const client = new DynamoDBClient({});
const dynamodb = DynamoDBDocumentClient.from(client);
const TABLE_NAME = process.env.ORDER_TABLE_NAME;

// ─── Process Payment Handler ─────────────────────────────────────────
// Step 2 in the Order Processing workflow.
// Simulates payment processing (in production, this would integrate
// with Stripe, PayPal, or another payment gateway).
// Updates the order status to "PAYMENT_CONFIRMED" or "PAYMENT_FAILED".
// ──────────────────────────────────────────────────────────────────────
exports.handler = async (event) => {
  console.log("Process Payment invoked:", JSON.stringify(event, null, 2));

  const { orderId, userId, totalPrice, paymentMethod } = event;

  try {
    // ─── Simulate Payment Processing ─────────────────────────────
    // In production, integrate with a real payment gateway here:
    //   - Stripe: stripe.charges.create(...)
    //   - PayPal: paypal.payment.create(...)
    //   - AWS Payment Cryptography for PCI compliance
    console.log(`Processing payment of $${totalPrice} via ${paymentMethod}`);

    // Simulate processing delay
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Simulate payment success (95% success rate for demo)
    const paymentSuccessful = Math.random() < 0.95;

    const paymentResult = {
      transactionId: `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      amount: totalPrice,
      currency: "USD",
      method: paymentMethod,
      processedAt: new Date().toISOString(),
      status: paymentSuccessful ? "CONFIRMED" : "FAILED",
    };

    // ─── Update Order Status ─────────────────────────────────────
    const newStatus = paymentSuccessful ? "PAYMENT_CONFIRMED" : "PAYMENT_FAILED";

    await dynamodb.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: { userId, orderId },
        UpdateExpression:
          "SET #status = :status, #payment = :payment, #updatedAt = :updatedAt",
        ExpressionAttributeNames: {
          "#status": "status",
          "#payment": "paymentDetails",
          "#updatedAt": "updatedAt",
        },
        ExpressionAttributeValues: {
          ":status": newStatus,
          ":payment": paymentResult,
          ":updatedAt": new Date().toISOString(),
        },
      })
    );

    console.log(`Payment ${newStatus} for order ${orderId}`);

    return {
      ...event,
      status: newStatus,
      paymentDetails: paymentResult,
    };
  } catch (error) {
    console.error("Payment processing error:", error);
    throw error;
  }
};
