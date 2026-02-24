import * as cdk from "aws-cdk-lib";
import { Construct } from "constructs";
import * as apigateway from "aws-cdk-lib/aws-apigateway";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import * as cognito from "aws-cdk-lib/aws-cognito";
import * as events from "aws-cdk-lib/aws-events";
import * as iam from "aws-cdk-lib/aws-iam";
import * as logs from "aws-cdk-lib/aws-logs";
import * as path from "path";

interface ApiStackProps extends cdk.StackProps {
  envName: string;
  productTable: dynamodb.Table;
  basketTable: dynamodb.Table;
  orderTable: dynamodb.Table;
  userPool: cognito.UserPool;
  eventBus: events.EventBus;
}

export class ApiStack extends cdk.Stack {
  public readonly api: apigateway.RestApi;

  constructor(scope: Construct, id: string, props: ApiStackProps) {
    super(scope, id, props);

    // ─── Shared Lambda Layer ───────────────────────────────────────
    const sharedLayer = new lambda.LayerVersion(this, "SharedLayer", {
      layerVersionName: `${props.envName}-ecommerce-shared-layer`,
      description: "Shared utilities and dependencies",
      code: lambda.Code.fromAsset(path.join(__dirname, "../lambda/shared")),
      compatibleRuntimes: [lambda.Runtime.NODEJS_20_X],
    });

    // ─── Product Microservice Lambda ───────────────────────────────
    const productFunction = new lambda.Function(this, "ProductFunction", {
      functionName: `${props.envName}-ecommerce-product`,
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: "index.handler",
      code: lambda.Code.fromAsset(path.join(__dirname, "../lambda/products")),
      memorySize: 256,
      timeout: cdk.Duration.seconds(30),
      environment: {
        PRODUCT_TABLE_NAME: props.productTable.tableName,
        ENV_NAME: props.envName,
      },
      tracing: lambda.Tracing.ACTIVE,
      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    props.productTable.grantReadWriteData(productFunction);

    // ─── Basket Microservice Lambda ────────────────────────────────
    const basketFunction = new lambda.Function(this, "BasketFunction", {
      functionName: `${props.envName}-ecommerce-basket`,
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: "index.handler",
      code: lambda.Code.fromAsset(path.join(__dirname, "../lambda/basket")),
      memorySize: 256,
      timeout: cdk.Duration.seconds(30),
      environment: {
        BASKET_TABLE_NAME: props.basketTable.tableName,
        EVENT_BUS_NAME: props.eventBus.eventBusName,
        ENV_NAME: props.envName,
      },
      tracing: lambda.Tracing.ACTIVE,
      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    props.basketTable.grantReadWriteData(basketFunction);
    props.eventBus.grantPutEventsTo(basketFunction);

    // ─── Ordering Microservice Lambda ──────────────────────────────
    const orderFunction = new lambda.Function(this, "OrderFunction", {
      functionName: `${props.envName}-ecommerce-ordering`,
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: "index.handler",
      code: lambda.Code.fromAsset(path.join(__dirname, "../lambda/ordering")),
      memorySize: 256,
      timeout: cdk.Duration.seconds(30),
      environment: {
        ORDER_TABLE_NAME: props.orderTable.tableName,
        EVENT_BUS_NAME: props.eventBus.eventBusName,
        ENV_NAME: props.envName,
      },
      tracing: lambda.Tracing.ACTIVE,
      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    props.orderTable.grantReadWriteData(orderFunction);
    props.eventBus.grantPutEventsTo(orderFunction);

    // ─── API Gateway ───────────────────────────────────────────────
    this.api = new apigateway.RestApi(this, "EcommerceApi", {
      restApiName: `${props.envName}-ecommerce-api`,
      description: "Serverless E-Commerce REST API",
      deployOptions: {
        stageName: props.envName,
        tracingEnabled: true,
        loggingLevel: apigateway.MethodLoggingLevel.INFO,
        dataTraceEnabled: true,
        metricsEnabled: true,
      },
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: [
          "Content-Type",
          "X-Amz-Date",
          "Authorization",
          "X-Api-Key",
          "X-Amz-Security-Token",
        ],
      },
    });

    // ─── Cognito Authorizer ────────────────────────────────────────
    const cognitoAuthorizer = new apigateway.CognitoUserPoolsAuthorizer(
      this,
      "CognitoAuthorizer",
      {
        cognitoUserPools: [props.userPool],
        authorizerName: `${props.envName}-cognito-authorizer`,
        identitySource: "method.request.header.Authorization",
      }
    );

    // ─── Product API Routes ────────────────────────────────────────
    const products = this.api.root.addResource("products");
    const productById = products.addResource("{id}");
    const productsByCategory = products.addResource("category");
    const productsByCategoryValue = productsByCategory.addResource("{category}");

    // Public endpoints (no auth required)
    products.addMethod("GET", new apigateway.LambdaIntegration(productFunction));
    productById.addMethod("GET", new apigateway.LambdaIntegration(productFunction));
    productsByCategoryValue.addMethod("GET", new apigateway.LambdaIntegration(productFunction));

    // Protected endpoints (auth required)
    products.addMethod("POST", new apigateway.LambdaIntegration(productFunction), {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });
    productById.addMethod("PUT", new apigateway.LambdaIntegration(productFunction), {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });
    productById.addMethod("DELETE", new apigateway.LambdaIntegration(productFunction), {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });

    // ─── Basket API Routes ─────────────────────────────────────────
    const baskets = this.api.root.addResource("baskets");
    const basketByUser = baskets.addResource("{userId}");
    const basketCheckout = basketByUser.addResource("checkout");

    baskets.addMethod("GET", new apigateway.LambdaIntegration(basketFunction), {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });
    basketByUser.addMethod("GET", new apigateway.LambdaIntegration(basketFunction), {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });
    basketByUser.addMethod("POST", new apigateway.LambdaIntegration(basketFunction), {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });
    basketByUser.addMethod("DELETE", new apigateway.LambdaIntegration(basketFunction), {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });
    basketCheckout.addMethod("POST", new apigateway.LambdaIntegration(basketFunction), {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });

    // ─── Order API Routes ──────────────────────────────────────────
    const orders = this.api.root.addResource("orders");
    const orderByUser = orders.addResource("{userId}");
    const orderById = orderByUser.addResource("{orderId}");

    orders.addMethod("GET", new apigateway.LambdaIntegration(orderFunction), {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });
    orderByUser.addMethod("GET", new apigateway.LambdaIntegration(orderFunction), {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });
    orderById.addMethod("GET", new apigateway.LambdaIntegration(orderFunction), {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });

    // ─── Outputs ───────────────────────────────────────────────────
    new cdk.CfnOutput(this, "ApiGatewayUrl", {
      value: this.api.url,
      description: "API Gateway URL",
      exportName: `${props.envName}-ApiGatewayUrl`,
    });

    new cdk.CfnOutput(this, "ApiGatewayId", {
      value: this.api.restApiId,
      description: "API Gateway ID",
      exportName: `${props.envName}-ApiGatewayId`,
    });
  }
}
