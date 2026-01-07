import type { LoaderFunctionArgs } from "@remix-run/node";
import { shopifyApp, ApiVersion, AppDistribution } from "@shopify/shopify-app-remix/server";
import { MemorySessionStorage } from "@shopify/shopify-app-session-storage-memory";
import { getStoredScopes } from "../utils/scopes.server";
import { sendAppInstallWebhook } from "../utils/webhook.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
    const dynamicScopes = getStoredScopes();
    console.log("Auth Update Loader: Using dynamic scopes:", dynamicScopes);

    const shopify = shopifyApp({
        apiKey: process.env.SHOPIFY_API_KEY,
        apiSecretKey: process.env.SHOPIFY_API_SECRET || "",
        apiVersion: ApiVersion.January25,
        scopes: dynamicScopes,
        appUrl: process.env.SHOPIFY_APP_URL || "",
        authPathPrefix: "/auth/update", // Different path prefix for updates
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
                // Re-using the same logic as the main afterAuth, or you could import it.
                // For now, I'll inline the critical part to ensure updates work correctly.
                console.log("Auth Update AfterAuth triggered for:", session.shop);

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
                    event: "APP_UPDATED",
                    store: shopData,
                };

                sendAppInstallWebhook(payload).catch(console.error);
            },
        },
    });

    await shopify.authenticate.admin(request);

    return null;
};
