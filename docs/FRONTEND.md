# Frontend Documentation

This document provides an overview of the frontend application, built with React, TypeScript, and Vite.

## Tech Stack

-   **Framework**: [React](https://react.dev/)
-   **Language**: [TypeScript](https://www.typescriptlang.org/)
-   **Build Tool**: [Vite](https://vitejs.dev/)
-   **Styling**: [Tailwind CSS](https://tailwindcss.com/)
-   **Routing**: [React Router](https://reactrouter.com/)
-   **State Management**: React Context API
-   **Icons**: [Lucide React](https://lucide.dev/)

## Project Structure

The `frontend` directory is structured as follows:

```
/frontend
├── public/             # Static assets
├── src/
│   ├── components/     # Reusable React components (Navbar, ProductCard, etc.)
│   ├── context/        # Global state management (AuthContext, CartContext)
│   ├── pages/          # Top-level page components (HomePage, ProductsPage, etc.)
│   ├── services/       # API and authentication service layers
│   ├── App.tsx         # Main app component with routing
│   ├── main.tsx        # Application entry point
│   └── index.css       # Global styles and Tailwind directives
├── .env.example        # Environment variable template
├── package.json
└── vite.config.ts      # Vite configuration
```

## State Management

Global state is managed using React's built-in Context API to avoid the need for external libraries like Redux.

-   **`AuthContext`**: Manages the user's authentication state, including the current user object, JWT tokens, and loading state. It provides methods for `signIn`, `signUp`, `signOut`, and `confirmSignUp` that interact with the `authService`.

-   **`CartContext`**: Manages the shopping cart's state, including the list of items, total price, and item count. It uses a `useReducer` hook for predictable state transitions and persists the cart to `localStorage`.

## Services

-   **`api.ts`**: A service layer that uses [Axios](https://axios-http.com/) to make requests to the backend API Gateway. It is configured with a base URL from the environment variables.

-   **`auth.ts`**: A service layer that encapsulates all interactions with Amazon Cognito using the `amazon-cognito-identity-js` library. It handles user registration, sign-in, session management, and attribute retrieval.

## Environment Variables

The frontend requires the following environment variables, which are provided by the CDK backend deployment:

-   `VITE_API_URL`: The base URL of the deployed API Gateway.
-   `VITE_USER_POOL_ID`: The ID of the Cognito User Pool.
-   `VITE_USER_POOL_CLIENT_ID`: The ID of the Cognito User Pool Client.
-   `VITE_AWS_REGION`: The AWS region where the backend is deployed.

These variables are loaded from a `.env` file at build time by Vite.

## Running Locally

To run the frontend development server locally:

1.  Ensure the backend is deployed and you have a configured `.env` file.
2.  Install dependencies with `npm install`.
3.  Start the server:

    ```bash
    npm run dev
    ```

This will start a hot-reloading development server, typically on `http://localhost:3000`.
