import React from "react";
import { Store, Github, Linkedin, Globe } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Brand */}
          <div>
            <div className="flex items-center space-x-2 mb-4">
              <Store className="h-6 w-6 text-indigo-400" />
              <span className="text-lg font-bold text-white">CloudShop</span>
            </div>
            <p className="text-sm text-gray-400">
              A serverless e-commerce platform built with AWS Lambda, API Gateway,
              DynamoDB, EventBridge, SQS, Step Functions, and more.
            </p>
          </div>

          {/* Tech Stack */}
          <div>
            <h3 className="text-white font-semibold mb-4">Tech Stack</h3>
            <ul className="space-y-2 text-sm text-gray-400">
              <li>AWS CDK (Infrastructure as Code)</li>
              <li>AWS Lambda + API Gateway</li>
              <li>Amazon DynamoDB</li>
              <li>Amazon EventBridge + SQS</li>
              <li>AWS Step Functions</li>
              <li>Amazon Cognito + CloudFront</li>
              <li>React + TypeScript</li>
            </ul>
          </div>

          {/* Links */}
          <div>
            <h3 className="text-white font-semibold mb-4">Project Links</h3>
            <div className="flex space-x-4">
              <a
                href="https://github.com/yourusername/serverless-ecommerce-aws"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-400 hover:text-white transition-colors"
              >
                <Github className="h-6 w-6" />
              </a>
              <a
                href="https://linkedin.com/in/yourprofile"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-400 hover:text-white transition-colors"
              >
                <Linkedin className="h-6 w-6" />
              </a>
              <a
                href="https://yourportfolio.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-400 hover:text-white transition-colors"
              >
                <Globe className="h-6 w-6" />
              </a>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-800 mt-8 pt-8 text-center text-sm text-gray-500">
          <p>Serverless E-Commerce Platform — Portfolio Project</p>
          <p className="mt-1">
            Built with AWS Serverless Services &amp; React
          </p>
        </div>
      </div>
    </footer>
  );
}
