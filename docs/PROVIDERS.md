# Provider Notes

These notes are meant to keep setup expectations realistic. Exact permission names and review requirements can change, so check the provider dashboard before deploying.

## Facebook Messenger

Use a Meta app connected to a Facebook Page. Subscribe the app to Page messaging webhooks, set `FACEBOOK_PAGE_ACCESS_TOKEN`, and use `/webhooks/facebook` as the callback URL.

Replies use the Graph Send API and must follow Meta messaging windows and permission rules.

## Instagram

Use a professional Instagram account connected through Meta. Subscribe to Instagram messaging webhooks and set `INSTAGRAM_PAGE_ACCESS_TOKEN`.

Instagram replies use the same Graph messaging pattern, but recipient IDs are Instagram-scoped IDs from inbound webhook events.

## WhatsApp

Use WhatsApp Cloud API with a Business Account and phone number ID. Set `WHATSAPP_PHONE_NUMBER_ID` and `WHATSAPP_ACCESS_TOKEN`.

Free-form replies generally require an active customer service window. Business-initiated template messages are a separate workflow and are not implemented here.

## X

Inbound Direct Message events require Account Activity webhook access. `/webhooks/x` supports the CRC challenge and normalizes incoming DM events.

Outbound DMs are not implemented yet because a useful implementation needs OAuth flows, user/account mapping, token storage, and retry handling.

## TikTok

TikTok developer webhooks are useful for app authorization, content posting, and data portability events. This project stores those webhook events as inbox events.

TikTok does not currently provide a general public business DM reply API for the use case this project targets, so reply support is intentionally absent.
