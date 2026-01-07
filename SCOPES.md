# All Available Shopify Scopes

## Complete List of Shopify API Scopes

Use this as a reference when setting your `SCOPES` environment variable.

### Products
- `read_products` - Read products, variants, and collections
- `write_products` - Create, update, and delete products
- `read_product_listings` - Read product listings

### Orders
- `read_orders` - Read orders, transactions, and fulfillments
- `write_orders` - Create, update, and delete orders
- `read_draft_orders` - Read draft orders
- `write_draft_orders` - Create, update, and delete draft orders

### Customers
- `read_customers` - Read customer details
- `write_customers` - Create, update, and delete customers
- `read_customer_events` - Read customer events

### Content
- `read_content` - Read blogs, articles, pages
- `write_content` - Create, update, and delete content
- `read_themes` - Read themes and assets
- `write_themes` - Create, update, and delete themes

### Script Tags
- `read_script_tags` - Read script tags
- `write_script_tags` - Create, update, and delete script tags

### Fulfillment
- `read_fulfillments` - Read fulfillment services
- `write_fulfillments` - Manage fulfillment services
- `read_merchant_managed_fulfillment_orders` - Read merchant fulfillment orders
- `write_merchant_managed_fulfillment_orders` - Manage merchant fulfillment orders
- `read_assigned_fulfillment_orders` - Read assigned fulfillment orders
- `write_assigned_fulfillment_orders` - Manage assigned fulfillment orders
- `read_third_party_fulfillment_orders` - Read third-party fulfillment orders
- `write_third_party_fulfillment_orders` - Manage third-party fulfillment orders

### Shipping
- `read_shipping` - Read shipping rates and zones
- `write_shipping` - Manage shipping rates and zones

### Inventory
- `read_inventory` - Read inventory levels
- `write_inventory` - Adjust inventory levels
- `read_locations` - Read store locations

### Discounts & Pricing
- `read_price_rules` - Read price rules
- `write_price_rules` - Create, update, and delete price rules
- `read_discounts` - Read discounts
- `write_discounts` - Create, update, and delete discounts

### Marketing
- `read_marketing_events` - Read marketing events
- `write_marketing_events` - Create, update, and delete marketing events

### Analytics & Reports
- `read_analytics` - Read analytics data
- `read_reports` - Read reports

### Checkouts
- `read_checkouts` - Read checkout data
- `write_checkouts` - Modify checkouts

### Payments
- `read_shopify_payments_payouts` - Read Shopify Payments payouts
- `read_shopify_payments_disputes` - Read Shopify Payments disputes

### Translations & Locales
- `read_translations` - Read translations
- `write_translations` - Manage translations
- `read_locales` - Read locale settings
- `write_locales` - Manage locale settings

### Online Store
- `read_online_store_pages` - Read online store pages
- `write_online_store_pages` - Manage online store pages
- `read_online_store_navigation` - Read navigation menus
- `write_online_store_navigation` - Manage navigation menus

### Other
- `read_resource_feedbacks` - Read resource feedback
- `write_resource_feedbacks` - Create resource feedback
- `read_gdpr_data_request` - Read GDPR data requests
- `read_legal_policies` - Read legal policies

---

## Recommended Scope Sets

### Minimal (Basic Store Access)
```
read_products,read_orders,read_customers
```

### Standard (Most Common)
```
read_products,write_products,read_orders,write_orders,read_customers,write_customers,read_inventory,write_inventory
```

### Full Access (All Scopes)
```
read_products,write_products,read_product_listings,read_orders,write_orders,read_draft_orders,write_draft_orders,read_customers,write_customers,read_customer_events,read_content,write_content,read_themes,write_themes,read_script_tags,write_script_tags,read_fulfillments,write_fulfillments,read_shipping,write_shipping,read_analytics,read_checkouts,write_checkouts,read_reports,write_reports,read_price_rules,write_price_rules,read_discounts,write_discounts,read_marketing_events,write_marketing_events,read_resource_feedbacks,write_resource_feedbacks,read_inventory,write_inventory,read_locations,read_merchant_managed_fulfillment_orders,write_merchant_managed_fulfillment_orders,read_assigned_fulfillment_orders,write_assigned_fulfillment_orders,read_third_party_fulfillment_orders,write_third_party_fulfillment_orders,read_shopify_payments_payouts,read_shopify_payments_disputes,read_translations,write_translations,read_locales,write_locales,read_online_store_pages,write_online_store_pages,read_online_store_navigation,write_online_store_navigation,read_gdpr_data_request,read_legal_policies
```

---

## How to Use

### For Local Development
Add to your `.env` file:
```env
SCOPES=read_products,write_products,read_orders,write_orders
```

### For Vercel Deployment
Add to Vercel environment variables:
- Variable name: `SCOPES`
- Value: (comma-separated list of scopes)

---

## Important Notes

⚠️ **Requesting too many scopes** may make users hesitant to install your app  
⚠️ **Only request scopes you actually need** for your app's functionality  
⚠️ **Changing scopes requires users to reinstall** the app to grant new permissions
