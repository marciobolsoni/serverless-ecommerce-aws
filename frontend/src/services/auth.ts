import {
  CognitoUserPool,
  CognitoUser,
  AuthenticationDetails,
  CognitoUserAttribute,
  CognitoUserSession,
} from "amazon-cognito-identity-js";

// ─── Cognito Configuration ──────────────────────────────────────────
const poolData = {
  UserPoolId: import.meta.env.VITE_USER_POOL_ID || "us-east-1_XXXXXXXXX",
  ClientId: import.meta.env.VITE_USER_POOL_CLIENT_ID || "xxxxxxxxxxxxxxxxxxxxxxxxxx",
};

const userPool = new CognitoUserPool(poolData);

// ─── Types ──────────────────────────────────────────────────────────
export interface AuthUser {
  username: string;
  email: string;
  name: string;
  sub: string;
}

// ═══════════════════════════════════════════════════════════════════════
// Authentication Service
// ═══════════════════════════════════════════════════════════════════════
export const authService = {
  // ─── Sign Up ────────────────────────────────────────────────────
  signUp: (
    username: string,
    password: string,
    email: string,
    name: string
  ): Promise<any> => {
    return new Promise((resolve, reject) => {
      const attributeList = [
        new CognitoUserAttribute({ Name: "email", Value: email }),
        new CognitoUserAttribute({ Name: "name", Value: name }),
      ];

      userPool.signUp(username, password, attributeList, [], (err, result) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(result);
      });
    });
  },

  // ─── Confirm Sign Up ───────────────────────────────────────────
  confirmSignUp: (username: string, code: string): Promise<any> => {
    return new Promise((resolve, reject) => {
      const cognitoUser = new CognitoUser({
        Username: username,
        Pool: userPool,
      });

      cognitoUser.confirmRegistration(code, true, (err, result) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(result);
      });
    });
  },

  // ─── Sign In ───────────────────────────────────────────────────
  signIn: (username: string, password: string): Promise<CognitoUserSession> => {
    return new Promise((resolve, reject) => {
      const cognitoUser = new CognitoUser({
        Username: username,
        Pool: userPool,
      });

      const authDetails = new AuthenticationDetails({
        Username: username,
        Password: password,
      });

      cognitoUser.authenticateUser(authDetails, {
        onSuccess: (session) => {
          // Store tokens
          localStorage.setItem("idToken", session.getIdToken().getJwtToken());
          localStorage.setItem("accessToken", session.getAccessToken().getJwtToken());
          localStorage.setItem("refreshToken", session.getRefreshToken().getToken());
          resolve(session);
        },
        onFailure: (err) => {
          reject(err);
        },
      });
    });
  },

  // ─── Sign Out ──────────────────────────────────────────────────
  signOut: (): void => {
    const cognitoUser = userPool.getCurrentUser();
    if (cognitoUser) {
      cognitoUser.signOut();
    }
    localStorage.removeItem("idToken");
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
  },

  // ─── Get Current User ─────────────────────────────────────────
  getCurrentUser: (): Promise<AuthUser | null> => {
    return new Promise((resolve, reject) => {
      const cognitoUser = userPool.getCurrentUser();

      if (!cognitoUser) {
        resolve(null);
        return;
      }

      cognitoUser.getSession((err: any, session: CognitoUserSession | null) => {
        if (err || !session?.isValid()) {
          resolve(null);
          return;
        }

        cognitoUser.getUserAttributes((err, attributes) => {
          if (err) {
            reject(err);
            return;
          }

          const user: AuthUser = {
            username: cognitoUser.getUsername(),
            email: "",
            name: "",
            sub: "",
          };

          attributes?.forEach((attr) => {
            if (attr.Name === "email") user.email = attr.Value;
            if (attr.Name === "name") user.name = attr.Value;
            if (attr.Name === "sub") user.sub = attr.Value;
          });

          resolve(user);
        });
      });
    });
  },

  // ─── Check if Authenticated ───────────────────────────────────
  isAuthenticated: (): boolean => {
    return !!localStorage.getItem("idToken");
  },

  // ─── Get ID Token ─────────────────────────────────────────────
  getIdToken: (): string | null => {
    return localStorage.getItem("idToken");
  },

  // ─── Forgot Password ─────────────────────────────────────────
  forgotPassword: (username: string): Promise<any> => {
    return new Promise((resolve, reject) => {
      const cognitoUser = new CognitoUser({
        Username: username,
        Pool: userPool,
      });

      cognitoUser.forgotPassword({
        onSuccess: (data) => resolve(data),
        onFailure: (err) => reject(err),
      });
    });
  },

  // ─── Confirm New Password ────────────────────────────────────
  confirmNewPassword: (
    username: string,
    code: string,
    newPassword: string
  ): Promise<any> => {
    return new Promise((resolve, reject) => {
      const cognitoUser = new CognitoUser({
        Username: username,
        Pool: userPool,
      });

      cognitoUser.confirmPassword(code, newPassword, {
        onSuccess: () => resolve("Password confirmed"),
        onFailure: (err) => reject(err),
      });
    });
  },
};

export default authService;
