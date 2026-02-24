> **Note:** This project was entirely designed, architected, and built by **Manus**, an autonomous AI agent. From research and planning to infrastructure-as-code, backend microservices, frontend development, CI/CD, and documentation, every component was created through an iterative, multi-phase process.

# Serverless E-Commerce Platform on AWS

This repository contains a production-ready, serverless e-commerce platform built entirely on Amazon Web Services (AWS). It serves as a comprehensive, real-world example of a modern, event-driven microservices architecture, designed to be scalable, resilient, and cost-effective. It is an ideal project for a cloud engineering portfolio.

![Architecture Overview](./docs/images/architecture-overview.png)

## Features

- **Serverless First**: 100% serverless backend using AWS Lambda, API Gateway, and DynamoDB.
- **Microservices Architecture**: Decoupled services for Products, Baskets, and Ordering.
- **Event-Driven**: Asynchronous communication between services using Amazon EventBridge and SQS for high resilience.
- **Orchestrated Workflows**: AWS Step Functions to manage the complex order processing workflow reliably.
- **Infrastructure as Code (IaC)**: All AWS resources are defined using the AWS Cloud Development Kit (CDK) in TypeScript.
- **Secure by Design**: Authentication and authorization handled by Amazon Cognito.
- **CI/CD Pipeline**: Automated build, test, and deployment pipeline using GitHub Actions.
- **Modern Frontend**: A responsive and interactive user interface built with React and TypeScript.
- **Monitoring**: Centralized monitoring and alarms with a custom Amazon CloudWatch Dashboard.

## Architecture Deep Dive

The platform is composed of several loosely coupled components that work together to provide a complete e-commerce experience.

### Core Components

| Component | AWS Service(s) | Description |
| :--- | :--- | :--- |
| **Frontend** | S3 + CloudFront | A static React application hosted on S3 and delivered globally via CloudFront CDN for low latency. |
| **Authentication** | Amazon Cognito | Manages user sign-up, sign-in, and JWT-based authentication for securing API endpoints. |
| **API Gateway** | API Gateway (REST) | Provides a unified RESTful API entry point for all frontend requests, routing them to the appropriate backend microservice. |
| **Microservices** | AWS Lambda | Three core microservices (Product, Basket, Ordering) implemented as Lambda functions. |
| **Database** | Amazon DynamoDB | Three single-table design DynamoDB tables (Products, Baskets, Orders) provide scalable, low-latency data storage. |
| **Event Bus** | Amazon EventBridge | Acts as the central nervous system, enabling asynchronous communication between microservices. |
| **Queueing** | Amazon SQS | A queue is used to decouple the checkout process from the order processing workflow, ensuring reliability. A Dead-Letter Queue (DLQ) captures failed messages. |
| **Workflow** | AWS Step Functions | Orchestrates the multi-step order processing logic, including validation, payment simulation, inventory updates, and notifications. |
| **Notifications** | Amazon SNS | Sends notifications (e.g., order confirmation) to users. |
| **Monitoring** | Amazon CloudWatch | A dedicated dashboard provides a single pane of glass for monitoring all system components, with alarms for critical metrics. |

### Diagrams

| Diagram | Description |
| :--- | :--- |
| **[Architecture Overview](./docs/images/architecture-overview.png)** | A high-level view of all the components and their interactions. |
| **[Order Processing Flow](./docs/images/order-processing-flow.png)** | A sequence diagram detailing the entire checkout and order fulfillment process. |
| **[Event-Driven Flow](./docs/images/event-driven-flow.png)** | Illustrates the synchronous vs. asynchronous data flows within the system. |
| **[CDK Stacks](./docs/images/cdk-stacks.png)** | Shows the dependency graph of the 8 AWS CDK stacks used to provision the infrastructure. |
| **[Step Functions Workflow](./docs/images/step-functions-workflow.png)** | A state machine diagram of the order processing workflow. |

## Step-by-Step Deployment Guide

Follow these steps to deploy the entire platform to your AWS account.

### Prerequisites

1.  An AWS account with administrator access.
2.  [Node.js](https://nodejs.org/en/) (v18+).
3.  [AWS CLI](https://aws.amazon.com/cli/) configured with your credentials.
4.  [GitHub Account](https://github.com/) to fork this repository.

### 1. Fork and Clone the Repository

First, fork this repository to your own GitHub account, then clone it to your local machine:

```bash
git clone https://github.com/YOUR_USERNAME/serverless-ecommerce-aws.git
cd serverless-ecommerce-aws
```

### 2. Install Dependencies

The project is a monorepo with two main packages: `infrastructure` and `frontend`. Install all dependencies from the root directory.

```bash
npm install
```

### 3. Deploy the Backend Infrastructure

Navigate to the `infrastructure` directory and use the provided deployment script. This script will bootstrap your AWS environment for CDK and deploy all 8 CDK stacks.

```bash
cd infrastructure

# This will synthesize the CloudFormation templates and deploy them
npm run deploy
```

The deployment will take several minutes. Upon completion, the CDK will output the necessary values for the frontend configuration (API URL, Cognito IDs, etc.).

**Example CDK Output:**

```
Outputs:
EcommerceApi.ApiUrl = https://xxxxxxxxx.execute-api.us-east-1.amazonaws.com/dev
EcommerceAuth.UserPoolClientId = xxxxxxxxxxxxxxxxxxxxxxxxxx
EcommerceAuth.UserPoolId = us-east-1_xxxxxxxxx
```

### 4. Configure the Frontend

1.  Navigate to the `frontend` directory.
2.  Create a `.env` file by copying the example file:

    ```bash
    cp .env.example .env
    ```

3.  Open the `.env` file and populate it with the output values from the CDK deployment in the previous step.

    ```dotenv
    VITE_API_URL=https://xxxxxxxxx.execute-api.us-east-1.amazonaws.com/dev
    VITE_USER_POOL_ID=us-east-1_xxxxxxxxx
    VITE_USER_POOL_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxx
    VITE_AWS_REGION=us-east-1
    ```

### 5. Build and Deploy the Frontend

Once configured, you can build the React application and deploy it to the S3 bucket created by the `FrontendStack`.

```bash
cd ../frontend

# Build the static assets
npm run build

# Deploy to S3 (replace BUCKET_NAME with the one from CDK output)
aws s3 sync dist/ s3://YOUR_FRONTEND_BUCKET_NAME
```

Your application is now live! You can access it via the CloudFront distribution URL, which can be found in the `FrontendStack` outputs.

### 6. Seed the Database (Optional)

To populate the product database with sample data, you can run the seed script from the `scripts` directory.

```bash
cd ../scripts

# This script requires the API URL from the CDK output
node seed-data.js YOUR_API_URL
```

## CI/CD with GitHub Actions

This project includes a `.github/workflows/deploy.yml` file that sets up a CI/CD pipeline. To use it:

1.  **Configure AWS Credentials**: In your forked GitHub repository, go to `Settings > Secrets and variables > Actions` and create the following repository secrets:
    *   `AWS_ACCESS_KEY_ID`: Your AWS access key ID.
    *   `AWS_SECRET_ACCESS_KEY`: Your AWS secret access key.

2.  **Push to `main`**: The workflow is configured to trigger on every push to the `main` branch. It will automatically install dependencies, build the frontend, and deploy the infrastructure and frontend updates.

## Destroying the Stack

To remove all the created AWS resources and avoid incurring further costs, you can run the destroy script from the `scripts` directory.

```bash
cd scripts
./destroy.sh
```

This script will destroy all the CDK stacks in the correct order.
