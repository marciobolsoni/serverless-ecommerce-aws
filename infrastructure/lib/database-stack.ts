import * as cdk from "aws-cdk-lib";
import { Construct } from "constructs";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";

interface DatabaseStackProps extends cdk.StackProps {
  envName: string;
}

export class DatabaseStack extends cdk.Stack {
  public readonly productTable: dynamodb.Table;
  public readonly basketTable: dynamodb.Table;
  public readonly orderTable: dynamodb.Table;

  constructor(scope: Construct, id: string, props: DatabaseStackProps) {
    super(scope, id, props);

    // ─── Product Table ─────────────────────────────────────────────
    this.productTable = new dynamodb.Table(this, "ProductTable", {
      tableName: `${props.envName}-ecommerce-products`,
      partitionKey: {
        name: "id",
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      pointInTimeRecovery: true,
      stream: dynamodb.StreamViewType.NEW_AND_OLD_IMAGES,
    });

    // GSI for querying products by category
    this.productTable.addGlobalSecondaryIndex({
      indexName: "category-price-index",
      partitionKey: {
        name: "category",
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: "price",
        type: dynamodb.AttributeType.NUMBER,
      },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // ─── Basket Table ──────────────────────────────────────────────
    this.basketTable = new dynamodb.Table(this, "BasketTable", {
      tableName: `${props.envName}-ecommerce-baskets`,
      partitionKey: {
        name: "userId",
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      timeToLiveAttribute: "ttl",
    });

    // ─── Order Table ───────────────────────────────────────────────
    this.orderTable = new dynamodb.Table(this, "OrderTable", {
      tableName: `${props.envName}-ecommerce-orders`,
      partitionKey: {
        name: "userId",
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: "orderId",
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      pointInTimeRecovery: true,
      stream: dynamodb.StreamViewType.NEW_AND_OLD_IMAGES,
    });

    // GSI for querying orders by status
    this.orderTable.addGlobalSecondaryIndex({
      indexName: "order-status-index",
      partitionKey: {
        name: "status",
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: "orderDate",
        type: dynamodb.AttributeType.STRING,
      },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // GSI for querying orders by orderId alone
    this.orderTable.addGlobalSecondaryIndex({
      indexName: "orderId-index",
      partitionKey: {
        name: "orderId",
        type: dynamodb.AttributeType.STRING,
      },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // ─── Outputs ───────────────────────────────────────────────────
    new cdk.CfnOutput(this, "ProductTableName", {
      value: this.productTable.tableName,
      description: "DynamoDB Product Table Name",
      exportName: `${props.envName}-ProductTableName`,
    });

    new cdk.CfnOutput(this, "BasketTableName", {
      value: this.basketTable.tableName,
      description: "DynamoDB Basket Table Name",
      exportName: `${props.envName}-BasketTableName`,
    });

    new cdk.CfnOutput(this, "OrderTableName", {
      value: this.orderTable.tableName,
      description: "DynamoDB Order Table Name",
      exportName: `${props.envName}-OrderTableName`,
    });
  }
}
