# Snipe for Creatures Ticket Bot

Discord.js v14 support ticket bot with a purple/black theme, private ticket channels, staff claiming, closing, and transcript delivery.

## Configured Discord IDs
- Server: `1583244235308662806`
- Ticket panel channel: `1583244238878019754`
- Support role: `1583244235623370827`
- Transcript channel: `1583547830084313109`

All members with Discord's **Administrator** permission can access every ticket automatically. The configured support role can also access tickets. Ticket creators can access their own ticket only.

## Railway variables
- `DISCORD_TOKEN` — your bot token
- `CLIENT_ID` — your Discord application's Application ID

Never put the bot token in GitHub or share it in chat.

## Bot permissions
Invite the bot with View Channels, Send Messages, Read Message History, Manage Channels, Manage Messages, Attach Files, and Embed Links. Its role must be high enough to manage ticket channels.

## Run
```bash
npm install
npm start
```

On startup, the bot registers `/ticket-panel` and posts a panel in the configured channel if one is not already present. Admins can use `/ticket-panel` to post another panel.

## Workflow
1. Member clicks Open Support Ticket.
2. Bot creates a private channel and notifies the support role.
3. Support members/admins can claim the ticket.
4. Ticket opener, support role, or any Administrator can close it.
5. Bot sends a text transcript to the configured transcript channel, then deletes the ticket.
