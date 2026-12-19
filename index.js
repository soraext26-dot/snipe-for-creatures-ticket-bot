const {
  ActionRowBuilder, AttachmentBuilder, ButtonBuilder, ButtonStyle, ChannelType,
  Client, EmbedBuilder, GatewayIntentBits, PermissionFlagsBits, REST, Routes, SlashCommandBuilder
} = require('discord.js');

const CONFIG = {
  guildId: '1583244235308662806',
  ticketChannelId: '1583244238878019754',
  supportRoleId: '1583244235623370827',
  transcriptChannelId: '1583547830084313109',
  color: 0x7627c9,
};
const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages] });
const commands = [new SlashCommandBuilder().setName('ticket-panel').setDescription('Post the Snipe for Creatures support ticket panel.').setDefaultMemberPermissions(PermissionFlagsBits.Administrator).toJSON()];
const isAdmin = member => member.permissions.has(PermissionFlagsBits.Administrator);
const isSupport = member => isAdmin(member) || member.roles.cache.has(CONFIG.supportRoleId);

function panelEmbed() {
  return new EmbedBuilder().setColor(CONFIG.color).setTitle('SNIPE FOR CREATURES | SUPPORT')
    .setDescription('Need help? Open a private support ticket below.\n\nOur support team will assist you as soon as possible.\n\n• Explain your issue clearly.\n• Do not open multiple tickets for the same issue.\n• Treat our support team with respect.')
    .setFooter({ text: 'Snipe for Creatures • Support Center' }).setTimestamp();
}
function panelRow() {
  return new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('sfc:open').setLabel('Open Support Ticket').setEmoji('🎫').setStyle(ButtonStyle.Primary));
}
function ticketControls() {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('sfc:claim').setLabel('Claim Ticket').setEmoji('🙋').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('sfc:close').setLabel('Close Ticket').setEmoji('🔒').setStyle(ButtonStyle.Danger)
  );
}
async function registerCommands() {
  const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);
  await rest.put(Routes.applicationGuildCommands(process.env.CLIENT_ID, CONFIG.guildId), { body: commands });
}
async function ensurePanel(guild) {
  const channel = await guild.channels.fetch(CONFIG.ticketChannelId).catch(() => null);
  if (!channel || !channel.isTextBased()) return console.error('Ticket panel channel not found or is not a text channel.');
  const recent = await channel.messages.fetch({ limit: 25 }).catch(() => null);
  const existingPanel = recent && recent.find(m => m.author.id === client.user.id && m.embeds.some(e => e.title === 'SNIPE FOR CREATURES | SUPPORT'));
  if (existingPanel) await existingPanel.edit({ embeds: [panelEmbed()], components: [panelRow()] });
  else await channel.send({ embeds: [panelEmbed()], components: [panelRow()] });
}
async function createTicket(interaction) {
  const guild = interaction.guild;
  const existing = guild.channels.cache.find(c => c.type === ChannelType.GuildText && (c.topic || '').includes('ticket-owner=' + interaction.user.id));
  if (existing) return interaction.reply({ content: 'You already have an open ticket: ' + existing, ephemeral: true });
  const safeName = interaction.user.username.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 16) || 'member';
  const overwrites = [
    { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
    { id: interaction.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.EmbedLinks] },
    { id: CONFIG.supportRoleId, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.ManageMessages, PermissionFlagsBits.AttachFiles] }
  ];
  // Explicit overwrites cover the support role and owner. Discord Administrator is an
  // implicit permission override and therefore still grants every admin access.
  const channel = await guild.channels.create({
    name: 'support-' + safeName, type: ChannelType.GuildText,
    topic: 'Snipe for Creatures support ticket | ticket-owner=' + interaction.user.id + ' | claimed-by=none',
    permissionOverwrites: overwrites
  });
  const embed = new EmbedBuilder().setColor(CONFIG.color).setTitle('Support ticket created')
    .setDescription('Welcome ' + interaction.user + '!\\n\\nPlease describe what you need help with. A support member will be with you shortly.')
    .addFields({ name: 'Opened by', value: String(interaction.user), inline: true }, { name: 'Status', value: 'Open', inline: true })
    .setFooter({ text: 'Snipe for Creatures Support' }).setTimestamp();
  await channel.send({ content: interaction.user + ' <@&' + CONFIG.supportRoleId + '>', embeds: [embed], components: [ticketControls()], allowedMentions: { users: [interaction.user.id], roles: [CONFIG.supportRoleId] } });
  await interaction.reply({ content: 'Your ticket is ready: ' + channel, ephemeral: true });
}
async function claimTicket(interaction) {
  if (!isSupport(interaction.member)) return interaction.reply({ content: 'Only support members and admins can claim tickets.', ephemeral: true });
  const topic = interaction.channel.topic || '';
  if (!topic.includes('ticket-owner=')) return interaction.reply({ content: 'This channel is not a recognized ticket.', ephemeral: true });
  if (/claimed-by=(?!none)/.test(topic)) return interaction.reply({ content: 'This ticket has already been claimed.', ephemeral: true });
  await interaction.channel.setTopic(topic.replace('claimed-by=none', 'claimed-by=' + interaction.user.id));
  const claimerMember = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
  const claimerName = claimerMember?.displayName || claimerMember?.user?.globalName || claimerMember?.user?.username || interaction.user.globalName || interaction.user.username || 'Unknown staff member';
  await interaction.reply({ embeds: [new EmbedBuilder().setColor(CONFIG.color).setDescription('🙋 This ticket has been claimed by **' + claimerName + '**.')] });
}
async function closeTicket(interaction) {
  const topic = interaction.channel.topic || '';
  const match = topic.match(/ticket-owner=(\d+)/);
  if (!match) return interaction.reply({ content: 'This channel is not a recognized ticket.', ephemeral: true });
  const ownerId = match[1];
  const claimedMatch = topic.match(/claimed-by=(\d+)/);
  const claimerId = claimedMatch ? claimedMatch[1] : null;
  const claimerMember = claimerId ? await interaction.guild.members.fetch(claimerId).catch(() => null) : null;
  const claimerName = claimerMember ? (claimerMember.displayName || claimerMember.user.globalName || claimerMember.user.username) : null;
  const closerMember = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
  const closerName = closerMember ? (closerMember.displayName || closerMember.user.globalName || closerMember.user.username) : (interaction.user.globalName || interaction.user.username);
  if (interaction.user.id !== ownerId && !isSupport(interaction.member)) return interaction.reply({ content: 'Only the ticket opener, support team, or admins can close this ticket.', ephemeral: true });
  await interaction.deferReply();
  const transcriptChannel = await interaction.guild.channels.fetch(CONFIG.transcriptChannelId).catch(() => null);
  try {
    const messages = []; let before;
    while (true) {
      const batch = await interaction.channel.messages.fetch({ limit: 100, ...(before ? { before } : {}) });
      if (!batch.size) break;
      messages.push(...batch.values()); before = batch.last().id;
      if (batch.size < 100) break;
    }
    const transcript = messages.sort((a, b) => a.createdTimestamp - b.createdTimestamp).map(m => {
      const files = Array.from(m.attachments.values()).map(a => a.url).join(', ');
      return '[' + new Date(m.createdTimestamp).toISOString() + '] ' + m.author.tag + ': ' + (m.content || '[no text]') + (files ? ' | Attachments: ' + files : '');
    }).join('\\n');
    const transcriptHeader = [
      'Ticket: ' + interaction.channel.name,
      'Opened by: <@' + ownerId + '> (' + ownerId + ')',
      'Claimed by: ' + (claimerId ? claimerName + ' (<@' + claimerId + '>, ' + claimerId + ')' : 'Not claimed'),
      'Closed by: ' + closerName + ' (<@' + interaction.user.id + '>, ' + interaction.user.id + ')',
      '',
      '----- Ticket Messages -----',
      ''
    ].join('\\n');
    const fullTranscript = transcriptHeader + (transcript || 'No messages found.');
    if (transcriptChannel && transcriptChannel.isTextBased()) {
      const file = new AttachmentBuilder(Buffer.from(fullTranscript, 'utf8'), { name: interaction.channel.name + '-transcript.txt' });
      const log = new EmbedBuilder().setColor(0x292033).setTitle('Support ticket closed')
        .addFields(
          { name: 'Ticket', value: interaction.channel.name, inline: true },
          { name: 'Opened by', value: '<@' + ownerId + '>', inline: true },
          { name: 'Claimed by', value: claimerId ? '**' + (claimerName || 'Unknown member') + '** (<@' + claimerId + '>)' : 'Not claimed', inline: true },
          { name: 'Closed by', value: '**' + closerName + '** (<@' + interaction.user.id + '>)', inline: true }
        ).setTimestamp();
      await transcriptChannel.send({ embeds: [log], files: [file] });
    } else {
      throw new Error('Transcript channel not found or not text based.');
    }
    await interaction.editReply('Ticket closed. The transcript has been sent to the transcript channel.');
    await interaction.channel.delete('Support ticket closed');
  } catch (error) {
    console.error('Ticket close/transcript error:', error);
    await interaction.editReply('I could not finish closing this ticket. Check that I have Manage Channels and transcript-channel permissions.');
  }
}
client.once('ready', async () => {
  console.log('Logged in as ' + client.user.tag);
  try { await registerCommands(); const guild = await client.guilds.fetch(CONFIG.guildId); await ensurePanel(guild); }
  catch (error) { console.error('Startup setup error:', error); }
});
client.on('interactionCreate', async interaction => {
  try {
    if (interaction.isChatInputCommand() && interaction.commandName === 'ticket-panel') {
      if (!isAdmin(interaction.member)) return interaction.reply({ content: 'Only admins can use this command.', ephemeral: true });
      const channel = await interaction.guild.channels.fetch(CONFIG.ticketChannelId).catch(() => null);
      if (!channel || !channel.isTextBased()) return interaction.reply({ content: 'The configured ticket panel channel could not be found.', ephemeral: true });
      await channel.send({ embeds: [panelEmbed()], components: [panelRow()] });
      return interaction.reply({ content: 'Ticket panel posted in ' + channel + '.', ephemeral: true });
    }
    if (!interaction.isButton()) return;
    if (interaction.customId === 'sfc:open') return createTicket(interaction);
    if (interaction.customId === 'sfc:claim') return claimTicket(interaction);
    if (interaction.customId === 'sfc:close') return closeTicket(interaction);
  } catch (error) {
    console.error('Interaction error:', error);
    const reply = { content: 'Something went wrong. Please try again or contact an admin.', ephemeral: true };
    if (interaction.deferred || interaction.replied) await interaction.followUp(reply).catch(() => {});
    else await interaction.reply(reply).catch(() => {});
  }
});
if (!process.env.DISCORD_TOKEN || !process.env.CLIENT_ID) { console.error('Missing DISCORD_TOKEN or CLIENT_ID environment variable.'); process.exit(1); }
client.login(process.env.DISCORD_TOKEN);
