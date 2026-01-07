import { useState, useCallback } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useLoaderData, useFetcher, useSubmit, useActionData, Form } from "@remix-run/react";
import { useEffect } from "react";
import {
  Page,
  Layout,
  Text,
  Card,
  Button,
  BlockStack,
  TextField,
  Box,
  Banner,
  InlineStack,
  Divider,
  List,
  Modal,
  ChoiceList,
  Scrollable,
  Combobox,
  Icon,
  Listbox,
  Collapsible,
  Badge,
} from "@shopify/polaris";
import { TitleBar } from "@shopify/app-bridge-react";
import { ClipboardIcon, ViewIcon, HideIcon, RefreshIcon, PlusIcon, SearchIcon } from "@shopify/polaris-icons";
import { authenticate } from "../shopify.server";
import { sendAppInstallWebhook } from "../utils/webhook.server";
import { getStoredScopes } from "../utils/scopes.server";

const WEBHOOK_TOPICS = [
  // Orders
  "ORDERS_CREATE", "ORDERS_UPDATED", "ORDERS_CANCELLED", "ORDERS_FULFILLED", "ORDERS_PAID",
  "ORDERS_PARTIALLY_FULFILLED", "ORDERS_DELETE",
  // Products
  "PRODUCTS_CREATE", "PRODUCTS_UPDATE", "PRODUCTS_DELETE",
  // Customers
  "CUSTOMERS_CREATE", "CUSTOMERS_UPDATE", "CUSTOMERS_DELETE", "CUSTOMERS_ENABLE", "CUSTOMERS_DISABLE",
  // Carts
  "CARTS_CREATE", "CARTS_UPDATE",
  // Checkouts
  "CHECKOUTS_CREATE", "CHECKOUTS_UPDATE", "CHECKOUTS_DELETE",
  // Refunds
  "REFUNDS_CREATE",
  // Inventory
  "INVENTORY_LEVELS_UPDATE", "INVENTORY_ITEMS_CREATE", "INVENTORY_ITEMS_UPDATE", "INVENTORY_ITEMS_DELETE",
  // Locations
  "LOCATIONS_CREATE", "LOCATIONS_UPDATE", "LOCATIONS_DELETE",
  // Shop
  "SHOP_UPDATE", "APP_UNINSTALLED",
  // Themes
  "THEMES_CREATE", "THEMES_UPDATE", "THEMES_DELETE", "THEMES_PUBLISH",
].sort();



export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session, admin } = await authenticate.admin(request);

  if (!session) {
    throw new Response("Session not found", { status: 401 });
  }

  // Load stored scopes or default to session/env
  const storedScopes = getStoredScopes();
  const activeScopes = storedScopes.length > 0 ? storedScopes.join(",") : session.scope;

  const webhooks = await admin.graphql(
    `#graphql
      query getWebhooks {
        webhookSubscriptions(first: 20) {
          edges {
            node {
              id
              topic
              endpoint {
                __typename
                ... on WebhookHttpEndpoint {
                  callbackUrl
                }
              }
            }
          }
        }
      }`
  );

  const webhooksJson = await webhooks.json();



  return json({
    shop: session.shop,
    accessToken: session.accessToken,
    scopes: activeScopes,
    webhooks: webhooksJson.data.webhookSubscriptions.edges,
    appSecret: process.env.SHOPIFY_API_SECRET,
  });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session, admin } = await authenticate.admin(request);
  const formData = await request.formData();
  const intent = formData.get("intent");

  // Dynamic scope updates are not supported with environment variables
  // To update scopes, update the SCOPES environment variable and redeploy

  if (intent === "create_webhook") {
    const topic = formData.get("topic") as string;
    const callbackUrl = formData.get("callbackUrl") as string;

    const response = await admin.graphql(
      `#graphql
        mutation webhookSubscriptionCreate($topic: WebhookSubscriptionTopic!, $webhookSubscription: WebhookSubscriptionInput!) {
          webhookSubscriptionCreate(topic: $topic, webhookSubscription: $webhookSubscription) {
            userErrors {
              field
              message
            }
            webhookSubscription {
              id
            }
          }
        }`,
      {
        variables: {
          topic: topic,
          webhookSubscription: {
            callbackUrl: callbackUrl,
            format: "JSON",
          },
        },
      }
    );

    const data = await response.json() as any;

    if (data.errors) {
      return json({ status: "error", message: JSON.stringify(data.errors) });
    }

    const userErrors = data.data.webhookSubscriptionCreate?.userErrors || [];
    if (userErrors.length > 0) {
      return json({ status: "error", message: userErrors.map((e: any) => e.message).join(", ") });
    }

    return json({ status: "success" });
  }

  if (intent === "test_install_webhook") {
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
      event: "MANUAL_TEST",
      store: shopData,
    };

    try {
      await sendAppInstallWebhook(payload);
      return json({ status: "success", message: "Test webhook sent successfully" });
    } catch (e: any) {
      return json({ status: "error", message: e.message || "Failed to send webhook" });
    }
  }

  return null;
};

export default function Index() {
  const { shop, accessToken, scopes, webhooks, appSecret } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>() as any;
  const [showToken, setShowToken] = useState(false);
  const [showCredentials, setShowCredentials] = useState(false);

  useEffect(() => {
    if (actionData) {
      if (actionData.status === "success") {
        shopify.toast.show("Webhook created successfully");
      } else if (actionData.status === "error") {
        shopify.toast.show(`Error: ${actionData.message}`, { isError: true });
      } else if (actionData.status === "redirect") {
        window.top!.location.href = actionData.url;
      }
    }
  }, [actionData]);
  const [showSecret, setShowSecret] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [showScopes, setShowScopes] = useState(false);

  // Parse initial scopes into array
  const initialScopes = scopes ? scopes.split(",").map(s => s.trim()) : [];
  const [selectedScopes, setSelectedScopes] = useState<string[]>(initialScopes);

  // Webhook Modal State
  const [webhookModalOpen, setWebhookModalOpen] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState("");
  const [callbackUrl, setCallbackUrl] = useState("");
  const [topicInputValue, setTopicInputValue] = useState("");
  const [options, setOptions] = useState(WEBHOOK_TOPICS);

  const submit = useSubmit();

  const handleModalChange = useCallback(() => setModalOpen(!modalOpen), [modalOpen]);
  const handleWebhookModalChange = useCallback(() => setWebhookModalOpen(!webhookModalOpen), [webhookModalOpen]);

  const handleScopeUpdate = () => {
    submit({ intent: "update_scopes", scopes: selectedScopes.join(",") }, { method: "post" });
    setModalOpen(false);
  };

  const handleScopeSelectionChange = (value: string[]) => {
    setSelectedScopes(value);
  }

  const handleCreateWebhook = () => {
    submit({ intent: "create_webhook", topic: selectedTopic, callbackUrl }, { method: "post" });
    setWebhookModalOpen(false);
    setSelectedTopic("");
    setCallbackUrl("");
    setTopicInputValue("");
  };

  const updateText = useCallback(
    (value: string) => {
      setTopicInputValue(value);

      if (value === '') {
        setOptions(WEBHOOK_TOPICS);
        return;
      }

      const filterRegex = new RegExp(value, 'i');
      const resultOptions = WEBHOOK_TOPICS.filter((option) =>
        option.match(filterRegex),
      );
      setOptions(resultOptions);
    },
    [],
  );

  const updateSelection = useCallback(
    (selected: string) => {
      const matchedOption = options.find((option) => {
        return option.match(selected);
      });

      setSelectedTopic(selected);
      setTopicInputValue((matchedOption && matchedOption) || '');
    },
    [options],
  );

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    shopify.toast.show(`${label} copied to clipboard`);
  };

  const shopSubdomain = shop.replace(".myshopify.com", "");

  const n8nCredentials = {
    "Shop Subdomain": shopSubdomain,
    "Access Token": accessToken,
    "App Secret Key": appSecret,
    "Header Auth": "X-Shopify-Access-Token",
    "Shop URL": `https://${shop}`,
  };

  return (
    <Page>
      <TitleBar title="Developer Access Portal">
        <button onClick={() => window.location.reload()}>Refresh Data</button>
      </TitleBar>
      <BlockStack gap="500">
        <Layout>
          {/* Credentials Section */}
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <InlineStack align="space-between" blockAlign="center">
                  <BlockStack gap="200">
                    <Text as="h2" variant="headingMd">
                      Store Credentials
                    </Text>
                    <Text as="p" variant="bodyMd">
                      Share these credentials with your developer or use them to connect 3rd party integrations like n8n.
                    </Text>
                  </BlockStack>
                  <Button
                    onClick={() => setShowCredentials(!showCredentials)}
                    disclosure={showCredentials ? "up" : "down"}
                  >
                    {showCredentials ? "Hide Credentials" : "Show Credentials"}
                  </Button>
                </InlineStack>

                <Collapsible
                  open={showCredentials}
                  id="credentials-collapsible"
                  transition={{ duration: '500ms', timingFunction: 'ease-in-out' }}
                  expandOnPrint
                >
                  <BlockStack gap="400">
                    <Box paddingBlockStart="400">
                      <TextField
                        label="Shop Subdomain"
                        value={shopSubdomain}
                        autoComplete="off"
                        readOnly
                        connectedRight={
                          <Button
                            icon={ClipboardIcon}
                            onClick={() => copyToClipboard(shopSubdomain, "Shop Subdomain")}
                            accessibilityLabel="Copy Shop Subdomain"
                          />
                        }
                      />
                    </Box>

                    <TextField
                      label="Admin API Access Token"
                      value={showToken ? accessToken : "•".repeat(40)}
                      type={showToken ? "text" : "password"}
                      autoComplete="off"
                      readOnly
                      helpText="This token provides full API access. Keep it secure."
                      connectedRight={
                        <InlineStack gap="200">
                          <Button
                            icon={showToken ? HideIcon : ViewIcon}
                            onClick={() => setShowToken(!showToken)}
                            accessibilityLabel={showToken ? "Hide Token" : "Show Token"}
                          />
                          <Button
                            icon={ClipboardIcon}
                            onClick={() => copyToClipboard(accessToken || "", "Access Token")}
                            accessibilityLabel="Copy Access Token"
                          />
                        </InlineStack>
                      }
                    />

                    <TextField
                      label="App Secret Key"
                      value={showSecret ? (appSecret || "") : "•".repeat(40)}
                      type={showSecret ? "text" : "password"}
                      autoComplete="off"
                      readOnly
                      helpText="Your app's Client Secret. Treat this like a password."
                      connectedRight={
                        <InlineStack gap="200">
                          <Button
                            icon={showSecret ? HideIcon : ViewIcon}
                            onClick={() => setShowSecret(!showSecret)}
                            accessibilityLabel={showSecret ? "Hide Secret" : "Show Secret"}
                          />
                          <Button
                            icon={ClipboardIcon}
                            onClick={() => copyToClipboard(appSecret || "", "App Secret Key")}
                            accessibilityLabel="Copy App Secret Key"
                          />
                        </InlineStack>
                      }
                    />

                    <TextField
                      label="Shop URL"
                      value={shop}
                      autoComplete="off"
                      readOnly
                      connectedRight={
                        <Button
                          icon={ClipboardIcon}
                          onClick={() => copyToClipboard(shop, "Shop URL")}
                          accessibilityLabel="Copy Shop URL"
                        />
                      }
                    />

                    {/* Scopes moved to separate section */}

                    <Divider />

                    <Box>
                      <InlineStack align="space-between" blockAlign="center">
                        <BlockStack gap="100">
                          <Text as="h3" variant="headingSm">Test Integration</Text>
                          <Text as="p" variant="bodySm" tone="subdued">
                            Manually trigger the "On Install" webhook.
                          </Text>
                        </BlockStack>
                        <Button onClick={() => submit({ intent: "test_install_webhook" }, { method: "post" })}>
                          Test Webhook
                        </Button>
                      </InlineStack>
                    </Box>
                  </BlockStack>
                </Collapsible>
              </BlockStack>
            </Card>
          </Layout.Section>

          {/* Scopes Section */}
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <InlineStack align="space-between" blockAlign="center">
                  <BlockStack gap="200">
                    <Text as="h2" variant="headingMd">
                      Granted Scopes
                    </Text>
                    <Text as="p" variant="bodyMd">
                      View and manage the API permissions granted to this app.
                    </Text>
                  </BlockStack>
                  <Button
                    onClick={() => setShowScopes(!showScopes)}
                    disclosure={showScopes ? "up" : "down"}
                  >
                    {showScopes ? "Hide Scopes" : "Show Scopes"}
                  </Button>
                </InlineStack>
                <Collapsible
                  open={showScopes}
                  id="scopes-collapsible"
                  transition={{ duration: '500ms', timingFunction: 'ease-in-out' }}
                  expandOnPrint
                >
                  <Box paddingBlockStart="200">
                    <BlockStack gap="400">
                      <InlineStack gap="200" wrap={true}>
                        {scopes && scopes.split(",").map((scope) => (
                          <Badge key={scope} tone="info">
                            {scope.trim()}
                          </Badge>
                        ))}
                      </InlineStack>
                    </BlockStack>
                  </Box>
                </Collapsible>
              </BlockStack>
            </Card>
          </Layout.Section>


        </Layout>
      </BlockStack>

      <Modal
        open={webhookModalOpen}
        onClose={handleWebhookModalChange}
        title="Create A Webhook"
        primaryAction={{
          content: 'Create',
          onAction: handleCreateWebhook,
        }}
        secondaryActions={[
          {
            content: 'Cancel',
            onAction: handleWebhookModalChange,
          },
        ]}
      >
        <Modal.Section>
          <BlockStack gap="400">
            <Combobox
              activator={
                <Combobox.TextField
                  onChange={updateText}
                  label="Webhook Topic"
                  value={topicInputValue}
                  placeholder="Search topics (e.g. ORDERS_CREATE)"
                  autoComplete="off"
                />
              }
            >
              <Scrollable shadow style={{ maxHeight: '300px' }}>
                {options.length > 0 ? (
                  <Listbox onSelect={updateSelection}>
                    {options.map((option) => (
                      <Listbox.Option
                        key={option}
                        value={option}
                        selected={selectedTopic === option}
                        accessibilityLabel={option}
                      >
                        {option}
                      </Listbox.Option>
                    ))}
                  </Listbox>
                ) : null}
              </Scrollable>
            </Combobox>
            <TextField
              label="Callback URL"
              value={callbackUrl}
              onChange={setCallbackUrl}
              autoComplete="off"
              helpText="The URL where Shopify will send the webhook data (e.g. https://n8n.example.com/webhook/...)"
            />
          </BlockStack>
        </Modal.Section>
      </Modal>
    </Page >
  );
}
