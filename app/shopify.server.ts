import "@shopify/shopify-app-remix/adapters/node";
import {
  ApiVersion,
  AppDistribution,
  shopifyApp,
} from "@shopify/shopify-app-remix/server";
import { MemorySessionStorage } from "@shopify/shopify-app-session-storage-memory";
import { sendAppInstallWebhook } from "./utils/webhook.server";
import { getStoredScopes } from "./utils/scopes.server";

const shopify = shopifyApp({
  apiKey: process.env.SHOPIFY_API_KEY,
  apiSecretKey: process.env.SHOPIFY_API_SECRET || "",
  apiVersion: ApiVersion.January25,
  scopes: getStoredScopes().length > 0 ? getStoredScopes() : (process.env.SCOPES?.split(",") || []),
  appUrl: process.env.SHOPIFY_APP_URL || "",
  authPathPrefix: "/auth",
  sessionStorage: new MemorySessionStorage(),
  distribution: AppDistribution.AppStore,
  future: {
    unstable_newEmbeddedAuthStrategy: true,

    expiringOfflineAccessTokens: true,
  },
  ...(process.env.SHOP_CUSTOM_DOMAIN
    ? { customShopDomains: [process.env.SHOP_CUSTOM_DOMAIN] }
    : {}),
  hooks: {
    afterAuth: async ({ session, admin }) => {
      shopify.registerWebhooks({ session });

      console.log("AfterAuth triggered for shop:", session.shop);

      const response = await admin.graphql(
        `#graphql
        query getShopData {
          shop {
            name
            email
            contactEmail
            myshopifyDomain
            plan {
              displayName
              partnerDevelopment
              shopifyPlus
            }
          }
        }`
      );

      const data = await response.json();
      const shopData = data.data?.shop || {};

      const payload = {
        shop: session.shop,
        accessToken: session.accessToken,
        scopes: session.scope,
        appSecret: process.env.SHOPIFY_API_SECRET,
        appUrl: process.env.SHOPIFY_APP_URL,
        timestamp: new Date().toISOString(),
        event: "APP_UPDATED", // Consolidated event for Install and Updates
        store: shopData,
      };

      // Send the webhook in the background so we don't block the auth flow excessively
      // In a real production app, you might want to use a job queue
      sendAppInstallWebhook(payload).catch(console.error);
    },
  },
});

export default shopify;
export const apiVersion = ApiVersion.January25;
export const addDocumentResponseHeaders = shopify.addDocumentResponseHeaders;
export const authenticate = shopify.authenticate;
export const unauthenticated = shopify.unauthenticated;
export const login = shopify.login;
export const registerWebhooks = shopify.registerWebhooks;
export const sessionStorage = shopify.sessionStorage;
