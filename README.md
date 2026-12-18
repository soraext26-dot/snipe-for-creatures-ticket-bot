# Snipe for Creatures Ticket Bot

Discord.js v14 support ticket bot with a purple/black theme, private ticket channels, staff claiming, closing, and transcript delivery.

## Configured Discord IDs
- Server: `1583244235308662806`
- Ticket panel channel: `1583244238878019754`
- Support role: `1583244235623370827`
- Transcript channel: `1583547830084313109`

Everyone with Discord's **Administrator** permission can see and manage every ticket. This is an implicit Discord permission; no individual admin role IDs need to be added. The configured support role can also access tickets. Members can only access their own ticket.

## Railway setup
Connect this GitHub repository to a Railway service and add these variables:
- `DISCORD_TOKEN` — bot token (keep secret; never commit it)
- `CLIENT_ID` — Discord application's Application ID

Railway detects Node.js and runs `npm start`.

## Discord bot setup
Enable the bot in the Discord Developer Portal, then invite it to your server with:
- View Channels
- Send Messages
- Read Message History
- Manage Channels
- Manage Messages
- Attach Files
- Embed Links

The bot role must be high enough to manage ticket channels. Make sure the bot can view and send messages in the configured panel and transcript channels.

## Run locally
```bash
npm install
npm start
```

On startup, the bot registers `/ticket-panel` and posts the ticket panel automatically if it is not already present. Admins can run `/ticket-panel` to post another panel.

## Ticket flow
1. A member clicks **Open Support Ticket**.
2. The bot creates a private channel and notifies the support role.
3. Support members and all admins can claim tickets.
4. The ticket opener, support role, or any admin can close a ticket.
5. A text transcript is sent to the configured transcript channel before the ticket is deleted.
