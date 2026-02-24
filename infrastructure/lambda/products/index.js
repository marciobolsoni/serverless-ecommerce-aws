const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  DeleteCommand,
  ScanCommand,
  QueryCommand,
  UpdateCommand,
} = require("@aws-sdk/lib-dynamodb");
const { v4: uuidv4 } = require("uuid");

const client = new DynamoDBClient({});
const dynamodb = DynamoDBDocumentClient.from(client);
const TABLE_NAME = process.env.PRODUCT_TABLE_NAME;

// ─── Main Handler ────────────────────────────────────────────────────
exports.handler = async (event) => {
  console.log("Product Lambda invoked:", JSON.stringify(event, null, 2));

  const httpMethod = event.httpMethod;
  const path = event.resource;
  const pathParameters = event.pathParameters;
  const body = event.body ? JSON.parse(event.body) : null;
  const queryParams = event.queryStringParameters || {};

  try {
    switch (httpMethod) {
      case "GET":
        if (path === "/products/{id}") {
          return await getProduct(pathParameters.id);
        } else if (path === "/products/category/{category}") {
          return await getProductsByCategory(pathParameters.category, queryParams);
        } else {
          return await getAllProducts(queryParams);
        }

      case "POST":
        return await createProduct(body);

      case "PUT":
        return await updateProduct(pathParameters.id, body);

      case "DELETE":
        return await deleteProduct(pathParameters.id);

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

// ─── Get All Products ────────────────────────────────────────────────
async function getAllProducts(queryParams) {
  const params = {
    TableName: TABLE_NAME,
  };

  if (queryParams.limit) {
    params.Limit = parseInt(queryParams.limit);
  }

  if (queryParams.lastKey) {
    params.ExclusiveStartKey = JSON.parse(
      Buffer.from(queryParams.lastKey, "base64").toString()
    );
  }

  const result = await dynamodb.send(new ScanCommand(params));

  const response = {
    products: result.Items,
    count: result.Count,
  };

  if (result.LastEvaluatedKey) {
    response.lastKey = Buffer.from(
      JSON.stringify(result.LastEvaluatedKey)
    ).toString("base64");
  }

  return buildResponse(200, response);
}

// ─── Get Product by ID ──────────────────────────────────────────────
async function getProduct(productId) {
  const result = await dynamodb.send(
    new GetCommand({
      TableName: TABLE_NAME,
      Key: { id: productId },
    })
  );

  if (!result.Item) {
    return buildResponse(404, { message: "Product not found" });
  }

  return buildResponse(200, result.Item);
}

// ─── Get Products by Category ───────────────────────────────────────
async function getProductsByCategory(category, queryParams) {
  const params = {
    TableName: TABLE_NAME,
    IndexName: "category-price-index",
    KeyConditionExpression: "category = :category",
    ExpressionAttributeValues: {
      ":category": category,
    },
  };

  if (queryParams.minPrice && queryParams.maxPrice) {
    params.KeyConditionExpression +=
      " AND price BETWEEN :minPrice AND :maxPrice";
    params.ExpressionAttributeValues[":minPrice"] = parseFloat(
      queryParams.minPrice
    );
    params.ExpressionAttributeValues[":maxPrice"] = parseFloat(
      queryParams.maxPrice
    );
  }

  const result = await dynamodb.send(new QueryCommand(params));

  return buildResponse(200, {
    products: result.Items,
    count: result.Count,
    category,
  });
}

// ─── Create Product ─────────────────────────────────────────────────
async function createProduct(body) {
  if (!body || !body.name || !body.price || !body.category) {
    return buildResponse(400, {
      message: "Missing required fields: name, price, category",
    });
  }

  const product = {
    id: uuidv4(),
    name: body.name,
    description: body.description || "",
    category: body.category,
    price: parseFloat(body.price),
    imageUrl: body.imageUrl || "",
    stock: parseInt(body.stock) || 0,
    rating: 0,
    reviewCount: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  await dynamodb.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: product,
    })
  );

  return buildResponse(201, {
    message: "Product created successfully",
    product,
  });
}

// ─── Update Product ─────────────────────────────────────────────────
async function updateProduct(productId, body) {
  if (!body) {
    return buildResponse(400, { message: "Request body is required" });
  }

  // Check if product exists
  const existing = await dynamodb.send(
    new GetCommand({
      TableName: TABLE_NAME,
      Key: { id: productId },
    })
  );

  if (!existing.Item) {
    return buildResponse(404, { message: "Product not found" });
  }

  const updateExpressions = [];
  const expressionAttributeNames = {};
  const expressionAttributeValues = {};

  const allowedFields = [
    "name",
    "description",
    "category",
    "price",
    "imageUrl",
    "stock",
  ];

  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      updateExpressions.push(`#${field} = :${field}`);
      expressionAttributeNames[`#${field}`] = field;
      expressionAttributeValues[`:${field}`] =
        field === "price"
          ? parseFloat(body[field])
          : field === "stock"
          ? parseInt(body[field])
          : body[field];
    }
  }

  updateExpressions.push("#updatedAt = :updatedAt");
  expressionAttributeNames["#updatedAt"] = "updatedAt";
  expressionAttributeValues[":updatedAt"] = new Date().toISOString();

  const result = await dynamodb.send(
    new UpdateCommand({
      TableName: TABLE_NAME,
      Key: { id: productId },
      UpdateExpression: `SET ${updateExpressions.join(", ")}`,
      ExpressionAttributeNames: expressionAttributeNames,
      ExpressionAttributeValues: expressionAttributeValues,
      ReturnValues: "ALL_NEW",
    })
  );

  return buildResponse(200, {
    message: "Product updated successfully",
    product: result.Attributes,
  });
}

// ─── Delete Product ─────────────────────────────────────────────────
async function deleteProduct(productId) {
  const existing = await dynamodb.send(
    new GetCommand({
      TableName: TABLE_NAME,
      Key: { id: productId },
    })
  );

  if (!existing.Item) {
    return buildResponse(404, { message: "Product not found" });
  }

  await dynamodb.send(
    new DeleteCommand({
      TableName: TABLE_NAME,
      Key: { id: productId },
    })
  );

  return buildResponse(200, { message: "Product deleted successfully" });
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
