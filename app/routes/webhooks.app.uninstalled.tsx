import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";

import { sendAppInstallWebhook } from "../utils/webhook.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, session, topic, payload } = await authenticate.webhook(request);

  console.log(`Received ${topic} webhook for ${shop}`);

  const webhookPayload = {
    shop,
    event: "APP_UNINSTALLED",
    timestamp: new Date().toISOString(),
    store: payload,
  };

  sendAppInstallWebhook(webhookPayload).catch(console.error);

  // Webhook requests can trigger multiple times and after an app has already been uninstalled.
  // No database - sessions are in memory only and will be cleared automatically
  console.log(`App uninstalled from ${shop}`);

  return new Response();
};
