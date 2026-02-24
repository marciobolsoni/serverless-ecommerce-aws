const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, UpdateCommand } = require("@aws-sdk/lib-dynamodb");

const client = new DynamoDBClient({});
const dynamodb = DynamoDBDocumentClient.from(client);
const TABLE_NAME = process.env.ORDER_TABLE_NAME;

// ─── Update Inventory Handler ────────────────────────────────────────
// Step 3 in the Order Processing workflow.
// Updates inventory counts after successful payment.
// In production, this would also update the Product table stock levels.
// Updates the order status to "INVENTORY_UPDATED".
// ──────────────────────────────────────────────────────────────────────
exports.handler = async (event) => {
  console.log("Update Inventory invoked:", JSON.stringify(event, null, 2));

  const { orderId, userId, items } = event;

  try {
    // ─── Simulate Inventory Update ───────────────────────────────
    // In production, this would:
    //   1. Check stock availability for each item
    //   2. Decrement stock counts in the Product table
    //   3. Handle out-of-stock scenarios with compensation
    //   4. Use DynamoDB transactions for atomicity

    const inventoryUpdates = items.map((item) => ({
      productId: item.productId,
      productName: item.productName,
      quantityReserved: item.quantity,
      updatedAt: new Date().toISOString(),
    }));

    console.log("Inventory updates:", JSON.stringify(inventoryUpdates));

    // Simulate processing
    await new Promise((resolve) => setTimeout(resolve, 300));

    // ─── Update Order Status ─────────────────────────────────────
    await dynamodb.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: { userId, orderId },
        UpdateExpression:
          "SET #status = :status, #inventory = :inventory, #updatedAt = :updatedAt",
        ExpressionAttributeNames: {
          "#status": "status",
          "#inventory": "inventoryUpdates",
          "#updatedAt": "updatedAt",
        },
        ExpressionAttributeValues: {
          ":status": "INVENTORY_UPDATED",
          ":inventory": inventoryUpdates,
          ":updatedAt": new Date().toISOString(),
        },
      })
    );

    console.log(`Inventory updated for order ${orderId}`);

    return {
      ...event,
      status: "INVENTORY_UPDATED",
      inventoryUpdates,
    };
  } catch (error) {
    console.error("Inventory update error:", error);
    throw error;
  }
};
