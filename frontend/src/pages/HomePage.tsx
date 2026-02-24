import React from "react";
import { Link } from "react-router-dom";
import {
  Zap,
  Shield,
  TrendingUp,
  Cloud,
  ArrowRight,
  Server,
  Database,
  Lock,
} from "lucide-react";

export default function HomePage() {
  const features = [
    {
      icon: <Zap className="h-8 w-8 text-indigo-600" />,
      title: "Serverless Architecture",
      description:
        "Built entirely on AWS serverless services — zero server management, automatic scaling, and pay-per-use pricing.",
    },
    {
      icon: <Shield className="h-8 w-8 text-indigo-600" />,
      title: "Event-Driven Design",
      description:
        "Microservices communicate asynchronously via EventBridge and SQS, ensuring loose coupling and high resilience.",
    },
    {
      icon: <TrendingUp className="h-8 w-8 text-indigo-600" />,
      title: "Auto-Scaling",
      description:
        "Lambda functions and DynamoDB on-demand capacity scale automatically to handle any traffic volume.",
    },
    {
      icon: <Lock className="h-8 w-8 text-indigo-600" />,
      title: "Secure by Default",
      description:
        "Amazon Cognito for authentication, API Gateway authorizers, and IAM least-privilege policies.",
    },
    {
      icon: <Database className="h-8 w-8 text-indigo-600" />,
      title: "Infrastructure as Code",
      description:
        "All resources defined with AWS CDK in TypeScript — reproducible, version-controlled, and auditable.",
    },
    {
      icon: <Cloud className="h-8 w-8 text-indigo-600" />,
      title: "CI/CD Pipeline",
      description:
        "GitHub Actions workflow for automated testing, building, and deploying to AWS on every push.",
    },
  ];

  const awsServices = [
    "AWS Lambda",
    "API Gateway",
    "DynamoDB",
    "EventBridge",
    "SQS",
    "SNS",
    "Step Functions",
    "Cognito",
    "S3",
    "CloudFront",
    "CloudWatch",
    "AWS CDK",
  ];

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-indigo-600 via-purple-600 to-indigo-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            <div className="flex justify-center mb-6">
              <span className="inline-flex items-center px-4 py-1.5 rounded-full text-sm font-medium bg-indigo-500/30 text-indigo-100 border border-indigo-400/30">
                <Server className="h-4 w-4 mr-2" />
                AWS Serverless Architecture
              </span>
            </div>
            <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight">
              Serverless E-Commerce
              <br />
              <span className="text-indigo-200">Platform</span>
            </h1>
            <p className="mt-6 text-xl text-indigo-100 max-w-3xl mx-auto">
              A production-ready, event-driven microservices architecture built
              with 12+ AWS services. Featuring Lambda, API Gateway, DynamoDB,
              EventBridge, Step Functions, and more.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row justify-center gap-4">
              <Link
                to="/products"
                className="inline-flex items-center px-8 py-3 rounded-lg bg-white text-indigo-600 font-semibold hover:bg-indigo-50 transition-colors"
              >
                Browse Products
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
              <a
                href="https://github.com/yourusername/serverless-ecommerce-aws"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center px-8 py-3 rounded-lg border-2 border-white/30 text-white font-semibold hover:bg-white/10 transition-colors"
              >
                View on GitHub
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* AWS Services Banner */}
      <section className="bg-gray-900 py-6 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex flex-wrap justify-center gap-4">
            {awsServices.map((service) => (
              <span
                key={service}
                className="px-4 py-2 bg-gray-800 text-gray-300 rounded-full text-sm font-medium"
              >
                {service}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900">
              Architecture Highlights
            </h2>
            <p className="mt-4 text-lg text-gray-600 max-w-2xl mx-auto">
              This project demonstrates real-world AWS serverless patterns and
              best practices for building scalable cloud applications.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="p-6 bg-gray-50 rounded-xl hover:shadow-md transition-shadow"
              >
                <div className="mb-4">{feature.icon}</div>
                <h3 className="text-lg font-semibold text-gray-900">
                  {feature.title}
                </h3>
                <p className="mt-2 text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Architecture Overview */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900">
              How It Works
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              {
                step: "1",
                title: "Browse & Add to Cart",
                desc: "React frontend calls API Gateway REST endpoints backed by Lambda functions.",
              },
              {
                step: "2",
                title: "Checkout",
                desc: "Basket service publishes a CheckoutBasket event to EventBridge.",
              },
              {
                step: "3",
                title: "Order Processing",
                desc: "EventBridge routes to SQS, which triggers Step Functions for order workflow.",
              },
              {
                step: "4",
                title: "Confirmation",
                desc: "Step Functions orchestrates validation, payment, inventory, and SNS notification.",
              },
            ].map((item) => (
              <div key={item.step} className="text-center">
                <div className="w-12 h-12 bg-indigo-600 text-white rounded-full flex items-center justify-center text-xl font-bold mx-auto">
                  {item.step}
                </div>
                <h3 className="mt-4 text-lg font-semibold text-gray-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-gray-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
