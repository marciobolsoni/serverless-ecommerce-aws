const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  DeleteCommand,
  ScanCommand,
} = require("@aws-sdk/lib-dynamodb");
const {
  EventBridgeClient,
  PutEventsCommand,
} = require("@aws-sdk/client-eventbridge");
const { v4: uuidv4 } = require("uuid");

const dynamoClient = new DynamoDBClient({});
const dynamodb = DynamoDBDocumentClient.from(dynamoClient);
const eventBridge = new EventBridgeClient({});

const TABLE_NAME = process.env.BASKET_TABLE_NAME;
const EVENT_BUS_NAME = process.env.EVENT_BUS_NAME;

// ─── Main Handler ────────────────────────────────────────────────────
exports.handler = async (event) => {
  console.log("Basket Lambda invoked:", JSON.stringify(event, null, 2));

  const httpMethod = event.httpMethod;
  const path = event.resource;
  const pathParameters = event.pathParameters;
  const body = event.body ? JSON.parse(event.body) : null;

  try {
    switch (httpMethod) {
      case "GET":
        if (path === "/baskets/{userId}") {
          return await getBasket(pathParameters.userId);
        }
        return await getAllBaskets();

      case "POST":
        if (path === "/baskets/{userId}/checkout") {
          return await checkoutBasket(pathParameters.userId, body);
        }
        return await addToBasket(pathParameters.userId, body);

      case "DELETE":
        return await deleteBasket(pathParameters.userId);

      default:
        return buildResponse(405, { message: "Method not allowed" });
    }
  } catch (error) {
    console.error("Error:", error);
    return buildResponse(500, {
      message: "Internal server error",
      error: error.message,
    });
  }
};

// ─── Get Basket ─────────────────────────────────────────────────────
async function getBasket(userId) {
  const result = await dynamodb.send(
    new GetCommand({
      TableName: TABLE_NAME,
      Key: { userId },
    })
  );

  if (!result.Item) {
    return buildResponse(200, {
      userId,
      items: [],
      totalPrice: 0,
    });
  }

  return buildResponse(200, result.Item);
}

// ─── Get All Baskets (Admin) ────────────────────────────────────────
async function getAllBaskets() {
  const result = await dynamodb.send(
    new ScanCommand({
      TableName: TABLE_NAME,
    })
  );

  return buildResponse(200, {
    baskets: result.Items,
    count: result.Count,
  });
}

// ─── Add Item to Basket ─────────────────────────────────────────────
async function addToBasket(userId, body) {
  if (!body || !body.items || !Array.isArray(body.items)) {
    return buildResponse(400, {
      message: "Missing required field: items (array)",
    });
  }

  // Calculate total price
  const totalPrice = body.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const basket = {
    userId,
    items: body.items.map((item) => ({
      productId: item.productId,
      productName: item.productName,
      price: parseFloat(item.price),
      quantity: parseInt(item.quantity),
      imageUrl: item.imageUrl || "",
    })),
    totalPrice: Math.round(totalPrice * 100) / 100,
    itemCount: body.items.reduce((sum, item) => sum + item.quantity, 0),
    updatedAt: new Date().toISOString(),
    ttl: Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60, // 7 days TTL
  };

  await dynamodb.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: basket,
    })
  );

  return buildResponse(200, {
    message: "Basket updated successfully",
    basket,
  });
}

// ─── Checkout Basket ────────────────────────────────────────────────
async function checkoutBasket(userId, body) {
  // Get current basket
  const basketResult = await dynamodb.send(
    new GetCommand({
      TableName: TABLE_NAME,
      Key: { userId },
    })
  );

  if (!basketResult.Item || basketResult.Item.items.length === 0) {
    return buildResponse(400, { message: "Basket is empty" });
  }

  const basket = basketResult.Item;

  // Create checkout event payload
  const checkoutEvent = {
    orderId: uuidv4(),
    userId,
    items: basket.items,
    totalPrice: basket.totalPrice,
    shippingAddress: body?.shippingAddress || {},
    paymentMethod: body?.paymentMethod || "credit_card",
    orderDate: new Date().toISOString(),
    status: "PENDING",
  };

  // Publish checkout event to EventBridge
  await eventBridge.send(
    new PutEventsCommand({
      Entries: [
        {
          Source: "com.ecommerce.basket",
          DetailType: "CheckoutBasket",
          Detail: JSON.stringify(checkoutEvent),
          EventBusName: EVENT_BUS_NAME,
        },
      ],
    })
  );

  console.log("Checkout event published:", JSON.stringify(checkoutEvent));

  // Clear the basket after checkout
  await dynamodb.send(
    new DeleteCommand({
      TableName: TABLE_NAME,
      Key: { userId },
    })
  );

  return buildResponse(200, {
    message: "Checkout successful. Order is being processed.",
    orderId: checkoutEvent.orderId,
    totalPrice: checkoutEvent.totalPrice,
  });
}

// ─── Delete Basket ──────────────────────────────────────────────────
async function deleteBasket(userId) {
  await dynamodb.send(
    new DeleteCommand({
      TableName: TABLE_NAME,
      Key: { userId },
    })
  );

  return buildResponse(200, { message: "Basket deleted successfully" });
}

// ─── Response Builder ───────────────────────────────────────────────
function buildResponse(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
      "Access-Control-Allow-Headers":
        "Content-Type,X-Amz-Date,Authorization,X-Api-Key",
    },
    body: JSON.stringify(body),
  };
}
