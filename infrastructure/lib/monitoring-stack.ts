import * as cdk from "aws-cdk-lib";
import { Construct } from "constructs";
import * as cloudwatch from "aws-cdk-lib/aws-cloudwatch";
import * as sns from "aws-cdk-lib/aws-sns";

interface MonitoringStackProps extends cdk.StackProps {
  envName: string;
}

export class MonitoringStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: MonitoringStackProps) {
    super(scope, id, props);

    // ─── SNS Topic for Alarms ──────────────────────────────────────
    const alarmTopic = new sns.Topic(this, "AlarmTopic", {
      topicName: `${props.envName}-ecommerce-alarms`,
      displayName: "E-Commerce Monitoring Alarms",
    });

    // ─── CloudWatch Dashboard ──────────────────────────────────────
    const dashboard = new cloudwatch.Dashboard(this, "EcommerceDashboard", {
      dashboardName: `${props.envName}-ecommerce-dashboard`,
    });

    // ─── API Gateway Metrics ───────────────────────────────────────
    const apiLatencyMetric = new cloudwatch.Metric({
      namespace: "AWS/ApiGateway",
      metricName: "Latency",
      dimensionsMap: {
        ApiName: `${props.envName}-ecommerce-api`,
      },
      statistic: "Average",
      period: cdk.Duration.minutes(5),
    });

    const api4xxMetric = new cloudwatch.Metric({
      namespace: "AWS/ApiGateway",
      metricName: "4XXError",
      dimensionsMap: {
        ApiName: `${props.envName}-ecommerce-api`,
      },
      statistic: "Sum",
      period: cdk.Duration.minutes(5),
    });

    const api5xxMetric = new cloudwatch.Metric({
      namespace: "AWS/ApiGateway",
      metricName: "5XXError",
      dimensionsMap: {
        ApiName: `${props.envName}-ecommerce-api`,
      },
      statistic: "Sum",
      period: cdk.Duration.minutes(5),
    });

    // ─── Lambda Metrics ────────────────────────────────────────────
    const lambdaErrorsMetric = new cloudwatch.Metric({
      namespace: "AWS/Lambda",
      metricName: "Errors",
      statistic: "Sum",
      period: cdk.Duration.minutes(5),
    });

    const lambdaDurationMetric = new cloudwatch.Metric({
      namespace: "AWS/Lambda",
      metricName: "Duration",
      statistic: "Average",
      period: cdk.Duration.minutes(5),
    });

    const lambdaThrottlesMetric = new cloudwatch.Metric({
      namespace: "AWS/Lambda",
      metricName: "Throttles",
      statistic: "Sum",
      period: cdk.Duration.minutes(5),
    });

    // ─── DynamoDB Metrics ──────────────────────────────────────────
    const dynamoReadCapacity = new cloudwatch.Metric({
      namespace: "AWS/DynamoDB",
      metricName: "ConsumedReadCapacityUnits",
      statistic: "Sum",
      period: cdk.Duration.minutes(5),
    });

    const dynamoWriteCapacity = new cloudwatch.Metric({
      namespace: "AWS/DynamoDB",
      metricName: "ConsumedWriteCapacityUnits",
      statistic: "Sum",
      period: cdk.Duration.minutes(5),
    });

    // ─── SQS Metrics ──────────────────────────────────────────────
    const sqsMessagesVisible = new cloudwatch.Metric({
      namespace: "AWS/SQS",
      metricName: "ApproximateNumberOfMessagesVisible",
      dimensionsMap: {
        QueueName: `${props.envName}-ecommerce-order-queue`,
      },
      statistic: "Average",
      period: cdk.Duration.minutes(5),
    });

    const sqsDlqMessages = new cloudwatch.Metric({
      namespace: "AWS/SQS",
      metricName: "ApproximateNumberOfMessagesVisible",
      dimensionsMap: {
        QueueName: `${props.envName}-ecommerce-order-dlq`,
      },
      statistic: "Sum",
      period: cdk.Duration.minutes(5),
    });

    // ─── Dashboard Widgets ─────────────────────────────────────────
    dashboard.addWidgets(
      new cloudwatch.TextWidget({
        markdown: "# Serverless E-Commerce Platform Monitoring",
        width: 24,
        height: 1,
      })
    );

    dashboard.addWidgets(
      new cloudwatch.GraphWidget({
        title: "API Gateway Latency",
        left: [apiLatencyMetric],
        width: 8,
      }),
      new cloudwatch.GraphWidget({
        title: "API Gateway Errors",
        left: [api4xxMetric, api5xxMetric],
        width: 8,
      }),
      new cloudwatch.GraphWidget({
        title: "Lambda Errors & Throttles",
        left: [lambdaErrorsMetric, lambdaThrottlesMetric],
        width: 8,
      })
    );

    dashboard.addWidgets(
      new cloudwatch.GraphWidget({
        title: "Lambda Duration",
        left: [lambdaDurationMetric],
        width: 8,
      }),
      new cloudwatch.GraphWidget({
        title: "DynamoDB Capacity",
        left: [dynamoReadCapacity, dynamoWriteCapacity],
        width: 8,
      }),
      new cloudwatch.GraphWidget({
        title: "SQS Queue Depth",
        left: [sqsMessagesVisible, sqsDlqMessages],
        width: 8,
      })
    );

    // ─── Alarms ────────────────────────────────────────────────────
    const api5xxAlarm = new cloudwatch.Alarm(this, "Api5xxAlarm", {
      alarmName: `${props.envName}-api-5xx-errors`,
      alarmDescription: "API Gateway 5XX errors exceeded threshold",
      metric: api5xxMetric,
      threshold: 10,
      evaluationPeriods: 2,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
    });

    const lambdaErrorAlarm = new cloudwatch.Alarm(this, "LambdaErrorAlarm", {
      alarmName: `${props.envName}-lambda-errors`,
      alarmDescription: "Lambda function errors exceeded threshold",
      metric: lambdaErrorsMetric,
      threshold: 5,
      evaluationPeriods: 2,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
    });

    const dlqAlarm = new cloudwatch.Alarm(this, "DlqAlarm", {
      alarmName: `${props.envName}-dlq-messages`,
      alarmDescription: "Messages in Dead Letter Queue",
      metric: sqsDlqMessages,
      threshold: 1,
      evaluationPeriods: 1,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
    });

    // ─── Outputs ───────────────────────────────────────────────────
    new cdk.CfnOutput(this, "DashboardUrl", {
      value: `https://console.aws.amazon.com/cloudwatch/home?region=${this.region}#dashboards:name=${props.envName}-ecommerce-dashboard`,
      description: "CloudWatch Dashboard URL",
    });

    new cdk.CfnOutput(this, "AlarmTopicArn", {
      value: alarmTopic.topicArn,
      description: "SNS Alarm Topic ARN",
    });
  }
}
