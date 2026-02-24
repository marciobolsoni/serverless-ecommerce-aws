# Infrastructure Documentation

This document provides a detailed overview of the backend infrastructure, which is managed entirely by the AWS Cloud Development Kit (CDK).

## AWS CDK Stacks

The infrastructure is organized into 8 modular and interdependent CDK stacks. This separation of concerns makes the infrastructure easier to manage, update, and reason about.

![CDK Stacks](./images/cdk-stacks.png)

### 1. `DatabaseStack`

-   **Purpose**: Defines all DynamoDB tables required by the application.
-   **Resources**:
    -   `ProductTable`: Stores product catalog information.
    -   `BasketTable`: Stores user shopping cart contents.
    -   `OrderTable`: Stores order history and status.
-   **Design**: All tables use a single-table design approach with a composite primary key (`PK`, `SK`) for efficient data access patterns.

### 2. `AuthStack`

-   **Purpose**: Manages user authentication and authorization.
-   **Resources**:
    -   `Cognito User Pool`: The user directory.
    -   `User Pool Client`: Allows the frontend application to interact with the User Pool.
    -   `User Groups`: Defines user roles (e.g., `customer`, `admin`).

### 3. `EventBusStack`

-   **Purpose**: Creates the central event bus for asynchronous communication.
-   **Resources**:
    -   `EventBridge Event Bus`: A custom event bus named `EcommerceEventBus`.
    -   `Event Archive`: Archives all events sent to the bus for debugging and replay purposes.

### 4. `QueueStack`

-   **Purpose**: Manages the SQS queue for the order processing workflow.
-   **Resources**:
    -   `OrderQueue`: An SQS standard queue that receives `CheckoutBasket` events from EventBridge.
    -   `DeadLetterQueue`: An SQS queue to capture messages that fail processing in the `OrderQueue` after multiple retries.
    -   `EventBridge Rule`: A rule that filters for `CheckoutBasket` events and routes them to the `OrderQueue`.

### 5. `ApiStack`

-   **Purpose**: Defines the main REST API and the Lambda functions that back it.
-   **Resources**:
    -   `API Gateway REST API`: The public-facing API.
    -   `ProductMicroservice`: Lambda function for product-related operations (e.g., `getProducts`, `getProductById`).
    -   `BasketMicroservice`: Lambda function for shopping cart operations (e.g., `getBasket`, `updateBasket`, `checkout`).
    -   `OrderingMicroservice`: Lambda function for order-related operations (e.g., `getOrdersByUser`).
    -   `Lambda Layer`: A shared Lambda layer for common dependencies (e.g., `aws-sdk`).

### 6. `OrderProcessingStack`

-   **Purpose**: Defines the AWS Step Functions state machine for order processing.
-   **Resources**:
    -   `Step Functions State Machine`: Orchestrates the order workflow.
    -   `SQS Consumer Lambda`: A Lambda function triggered by the `OrderQueue` that starts the Step Functions execution.
    -   `Workflow Lambdas`: A set of Lambda functions for each step in the workflow (Validate, Payment, Inventory, Notify).
    -   `SNS Topic`: An SNS topic for sending order confirmation notifications.

### 7. `FrontendStack`

-   **Purpose**: Sets up the hosting and delivery for the React frontend.
-   **Resources**:
    -   `S3 Bucket`: A private S3 bucket to store the static web assets (HTML, CSS, JS).
    -   `CloudFront Distribution`: A CDN that sits in front of the S3 bucket to provide fast, global content delivery and HTTPS.
    -   `Origin Access Identity (OAI)`: Restricts access to the S3 bucket so that it can only be accessed through CloudFront.

### 8. `MonitoringStack`

-   **Purpose**: Provides centralized monitoring and observability.
-   **Resources**:
    -   `CloudWatch Dashboard`: A custom dashboard that visualizes key metrics from API Gateway, Lambda, DynamoDB, and Step Functions.
    -   `CloudWatch Alarms`: A set of alarms that trigger on high error rates, high latency, or other anomalous behavior.
