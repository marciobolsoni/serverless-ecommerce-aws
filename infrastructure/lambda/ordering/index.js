const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} = require("@aws-sdk/lib-dynamodb");

const client = new DynamoDBClient({});
const dynamodb = DynamoDBDocumentClient.from(client);
const TABLE_NAME = process.env.ORDER_TABLE_NAME;

// ─── Main Handler (API Gateway) ──────────────────────────────────────
exports.handler = async (event) => {
  console.log("Order Lambda invoked:", JSON.stringify(event, null, 2));

  const httpMethod = event.httpMethod;
  const path = event.resource;
  const pathParameters = event.pathParameters;
  const queryParams = event.queryStringParameters || {};

  try {
    switch (httpMethod) {
      case "GET":
        if (path === "/orders/{userId}/{orderId}") {
          return await getOrder(pathParameters.userId, pathParameters.orderId);
        } else if (path === "/orders/{userId}") {
          return await getOrdersByUser(pathParameters.userId, queryParams);
        }
        return await getAllOrders(queryParams);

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

// ─── Get All Orders (Admin) ─────────────────────────────────────────
async function getAllOrders(queryParams) {
  const params = {
    TableName: TABLE_NAME,
  };

  if (queryParams.status) {
    params.IndexName = "order-status-index";
    params.KeyConditionExpression = "#status = :status";
    params.ExpressionAttributeNames = { "#status": "status" };
    params.ExpressionAttributeValues = { ":status": queryParams.status };

    const result = await dynamodb.send(new QueryCommand(params));
    return buildResponse(200, {
      orders: result.Items,
      count: result.Count,
    });
  }

  const { ScanCommand } = require("@aws-sdk/lib-dynamodb");
  const result = await dynamodb.send(new ScanCommand(params));
  return buildResponse(200, {
    orders: result.Items,
    count: result.Count,
  });
}

// ─── Get Orders by User ─────────────────────────────────────────────
async function getOrdersByUser(userId, queryParams) {
  const params = {
    TableName: TABLE_NAME,
    KeyConditionExpression: "userId = :userId",
    ExpressionAttributeValues: {
      ":userId": userId,
    },
    ScanIndexForward: false, // Most recent first
  };

  if (queryParams.limit) {
    params.Limit = parseInt(queryParams.limit);
  }

  const result = await dynamodb.send(new QueryCommand(params));

  return buildResponse(200, {
    orders: result.Items,
    count: result.Count,
    userId,
  });
}

// ─── Get Single Order ───────────────────────────────────────────────
async function getOrder(userId, orderId) {
  const result = await dynamodb.send(
    new GetCommand({
      TableName: TABLE_NAME,
      Key: { userId, orderId },
    })
  );

  if (!result.Item) {
    return buildResponse(404, { message: "Order not found" });
  }

  return buildResponse(200, result.Item);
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
