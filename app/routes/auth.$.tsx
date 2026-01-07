import type { LoaderFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  console.log("Auth loader triggered for:", request.url);
  const { session } = await authenticate.admin(request);

  if (session) {
    console.log("Auth completed. New Session Scopes:", session.scope);
  } else {
    console.log("Auth completed but no session returned.");
  }

  return null;
};
