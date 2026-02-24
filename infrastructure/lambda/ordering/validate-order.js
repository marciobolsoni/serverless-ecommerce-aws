const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient,
  PutCommand,
  UpdateCommand,
} = require("@aws-sdk/lib-dynamodb");

const client = new DynamoDBClient({});
const dynamodb = DynamoDBDocumentClient.from(client);
const TABLE_NAME = process.env.ORDER_TABLE_NAME;

// ─── Validate Order Handler ──────────────────────────────────────────
// Step 1 in the Order Processing workflow.
// Validates the order data and creates the initial order record
// in DynamoDB with status "VALIDATED".
// ──────────────────────────────────────────────────────────────────────
exports.handler = async (event) => {
  console.log("Validate Order invoked:", JSON.stringify(event, null, 2));

  const { orderId, userId, items, totalPrice, shippingAddress, paymentMethod, orderDate } = event;

  try {
    // ─── Validation Rules ────────────────────────────────────────
    const errors = [];

    if (!orderId) errors.push("orderId is required");
    if (!userId) errors.push("userId is required");
    if (!items || items.length === 0) errors.push("Order must contain at least one item");
    if (!totalPrice || totalPrice <= 0) errors.push("Total price must be greater than 0");
    if (!shippingAddress || !shippingAddress.street) {
      // Allow orders without address for demo purposes
      console.warn("Shipping address is incomplete — proceeding for demo");
    }

    // Validate each item
    if (items) {
      items.forEach((item, index) => {
        if (!item.productId) errors.push(`Item ${index}: productId is required`);
        if (!item.quantity || item.quantity <= 0) errors.push(`Item ${index}: quantity must be > 0`);
        if (!item.price || item.price <= 0) errors.push(`Item ${index}: price must be > 0`);
      });
    }

    if (errors.length > 0) {
      console.error("Validation errors:", errors);

      // Save failed order to DynamoDB
      await dynamodb.send(
        new PutCommand({
          TableName: TABLE_NAME,
          Item: {
            userId,
            orderId,
            items: items || [],
            totalPrice: totalPrice || 0,
            shippingAddress: shippingAddress || {},
            paymentMethod: paymentMethod || "unknown",
            orderDate: orderDate || new Date().toISOString(),
            status: "VALIDATION_FAILED",
            validationErrors: errors,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        })
      );

      return {
        ...event,
        status: "VALIDATION_FAILED",
        validationErrors: errors,
      };
    }

    // ─── Create Order Record ─────────────────────────────────────
    const orderRecord = {
      userId,
      orderId,
      items,
      totalPrice,
      shippingAddress: shippingAddress || {},
      paymentMethod: paymentMethod || "credit_card",
      orderDate: orderDate || new Date().toISOString(),
      status: "VALIDATED",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await dynamodb.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: orderRecord,
      })
    );

    console.log("Order validated and saved:", orderId);

    return {
      ...event,
      status: "VALIDATED",
      message: "Order validated successfully",
    };
  } catch (error) {
    console.error("Validation error:", error);
    throw error;
  }
};
