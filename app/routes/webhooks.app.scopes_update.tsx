import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import { sendAppInstallWebhook } from "../utils/webhook.server";

export const action = async ({ request }: ActionFunctionArgs) => {
    const { payload, session, topic, shop, admin } = await authenticate.webhook(request);
    console.log(`Received ${topic} webhook for ${shop}`);

    const current = payload.current as string[];
    if (session) {
        // No database - scopes are managed via environment variables
        console.log("Scopes updated to:", current.toString());

        if (admin) {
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

            const webhookPayload = {
                shop: session.shop,
                accessToken: session.accessToken,
                scopes: current.toString(),
                appSecret: process.env.SHOPIFY_API_SECRET,
                appUrl: process.env.SHOPIFY_APP_URL,
                timestamp: new Date().toISOString(),
                event: "APP_SCOPES_UPDATE",
                store: shopData,
            };

            sendAppInstallWebhook(webhookPayload).catch(console.error);
        }
    }
    return new Response();
};
