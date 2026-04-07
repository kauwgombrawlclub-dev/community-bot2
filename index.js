require("dotenv").config();
const {
    Client,
    GatewayIntentBits,
    REST,
    Routes,
    SlashCommandBuilder,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder
} = require("discord.js");

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers
    ]
});

let cookieStock = 1000;

// ================= UTIL =================
function bar(percent) {
    const total = 10;
    const filled = Math.round((percent / 100) * total);
    return "🟩".repeat(filled) + "⬛".repeat(total - filled);
}

function sleep(ms) {
    return new Promise(r => setTimeout(r, ms));
}

// ================= COMMANDS =================
const commands = [

    new SlashCommandBuilder()
        .setName("dashboard")
        .setDescription("Open advanced control panel"),

    new SlashCommandBuilder()
        .setName("follow")
        .setDescription("Simulate followers")
        .addStringOption(o =>
            o.setName("platform")
                .setDescription("Choose platform")
                .setRequired(true)
                .addChoices(
                    { name: "TikTok", value: "TikTok" },
                    { name: "Twitch", value: "Twitch" },
                    { name: "YouTube", value: "YouTube" },
                    { name: "Instagram", value: "Instagram" },
                    { name: "Spotify", value: "Spotify" },
                    { name: "Twitter", value: "Twitter" },
                    { name: "Roblox", value: "Roblox" }
                ))
        .addStringOption(o =>
            o.setName("target").setDescription("Target").setRequired(true))
        .addIntegerOption(o =>
            o.setName("amount").setDescription("Amount").setRequired(true)),

    new SlashCommandBuilder()
        .setName("dm")
        .setDescription("DM everyone in server")
        .addStringOption(o =>
            o.setName("message").setDescription("Message").setRequired(true)),

    new SlashCommandBuilder()
        .setName("get-verified")
        .setDescription("Verification system")
        .addStringOption(o =>
            o.setName("platform")
                .setDescription("Platform")
                .setRequired(true)
                .addChoices(
                    { name: "TikTok", value: "TikTok" },
                    { name: "Twitch", value: "Twitch" },
                    { name: "YouTube", value: "YouTube" },
                    { name: "Instagram", value: "Instagram" },
                    { name: "Spotify", value: "Spotify" },
                    { name: "Twitter", value: "Twitter" },
                    { name: "Roblox", value: "Roblox" }
                ))
        .addStringOption(o =>
            o.setName("target").setDescription("Target").setRequired(true)),

    new SlashCommandBuilder()
        .setName("cookie")
        .setDescription("Check cookie stock"),

    new SlashCommandBuilder()
        .setName("restock")
        .setDescription("Restock cookies")
        .addIntegerOption(o =>
            o.setName("amount").setDescription("Amount").setRequired(true))
];

// ================= REGISTER =================
const rest = new REST({ version: "10" }).setToken(process.env.TOKEN);

client.once("clientReady", async () => {
    console.log(`Logged in as ${client.user.tag}`);
    await rest.put(
        Routes.applicationCommands(client.user.id),
        { body: commands }
    );
});

// ================= OWNER CHECK =================
function isOwner(interaction) {
    if (interaction.user.id !== process.env.OWNER_ID) {
        interaction.reply({
            content: "❌ Owner only access denied.",
            ephemeral: true
        });
        return false;
    }
    return true;
}

// ================= DASHBOARD =================
function dashboardEmbed() {
    return new EmbedBuilder()
        .setTitle("🎛️ ULTIMATE CONTROL PANEL")
        .setDescription("Manage everything below")
        .addFields(
            { name: "🍪 Cookie Stock", value: `${cookieStock}`, inline: true },
            { name: "⚡ Status", value: "🟢 Online", inline: true }
        )
        .setFooter({ text: "Live system panel" })
        .setColor("Blue");
}

function dashboardButtons() {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId("refresh")
            .setLabel("Refresh")
            .setStyle(ButtonStyle.Primary),

        new ButtonBuilder()
            .setCustomId("add")
            .setLabel("+500")
            .setStyle(ButtonStyle.Success),

        new ButtonBuilder()
            .setCustomId("clear")
            .setLabel("Reset")
            .setStyle(ButtonStyle.Danger)
    );
}

function dashboardMenu() {
    return new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
            .setCustomId("menu")
            .setPlaceholder("Select action")
            .addOptions([
                { label: "Check Stock", value: "stock" },
                { label: "Restock +1000", value: "restock" },
                { label: "Ping Bot", value: "ping" }
            ])
    );
}

// ================= EVENTS =================
client.on("interactionCreate", async interaction => {

    // ===== BUTTONS =====
    if (interaction.isButton()) {
        if (!isOwner(interaction)) return;

        if (interaction.customId === "refresh") {
            return interaction.update({
                embeds: [dashboardEmbed()],
                components: [dashboardButtons(), dashboardMenu()]
            });
        }

        if (interaction.customId === "add") {
            cookieStock += 500;
            return interaction.update({
                embeds: [dashboardEmbed()],
                components: [dashboardButtons(), dashboardMenu()]
            });
        }

        if (interaction.customId === "clear") {
            cookieStock = 0;
            return interaction.update({
                embeds: [dashboardEmbed()],
                components: [dashboardButtons(), dashboardMenu()]
            });
        }
    }

    // ===== MENU =====
    if (interaction.isStringSelectMenu()) {
        if (!isOwner(interaction)) return;

        if (interaction.values[0] === "stock") {
            return interaction.reply({
                content: `🍪 Stock: ${cookieStock}`,
                ephemeral: true
            });
        }

        if (interaction.values[0] === "restock") {
            cookieStock += 1000;
            return interaction.reply({
                content: "🔄 Stock increased!",
                ephemeral: true
            });
        }

        if (interaction.values[0] === "ping") {
            return interaction.reply({
                content: "🏓 Pong!",
                ephemeral: true
            });
        }
    }

    // ===== SLASH =====
    if (!interaction.isChatInputCommand()) return;
    if (!isOwner(interaction)) return;

    // DASHBOARD
    if (interaction.commandName === "dashboard") {
        return interaction.reply({
            embeds: [dashboardEmbed()],
            components: [dashboardButtons(), dashboardMenu()]
        });
    }

    // FOLLOW
    if (interaction.commandName === "follow") {
        let percent = 0;

        const embed = new EmbedBuilder()
            .setTitle("🚀 Processing...")
            .setDescription(`${bar(0)} 0%`)
            .setColor("Blue");

        await interaction.reply({ embeds: [embed] });

        const interval = setInterval(async () => {
            percent += 10;

            if (percent >= 100) {
                clearInterval(interval);

                embed
                    .setTitle("✅ Completed")
                    .setDescription(`${bar(100)} 100%`)
                    .setColor("Green");

                await interaction.editReply({ embeds: [embed] });
            } else {
                embed.setDescription(`${bar(percent)} ${percent}%`);
                await interaction.editReply({ embeds: [embed] });
            }
        }, 500);
    }

    // DM
    if (interaction.commandName === "dm") {
        const message = interaction.options.getString("message");
        const members = await interaction.guild.members.fetch();

        await interaction.reply("📩 Sending messages...");

        let count = 0;

        for (const member of members.values()) {
            if (member.user.bot) continue;

            try {
                const embed = new EmbedBuilder()
                    .setTitle("📩 Notification")
                    .setDescription(message)
                    .setFooter({ text: "System message" })
                    .setColor("Blue");

                await member.send({ embeds: [embed] });
                count++;
                await sleep(800);
            } catch {}
        }

        interaction.followUp(`✅ Sent to ${count} users`);
    }

    // VERIFIED
    if (interaction.commandName === "get-verified") {
        const platform = interaction.options.getString("platform");
        const target = interaction.options.getString("target");

        let percent = 0;

        const embed = new EmbedBuilder()
            .setTitle("🔐 Verifying...")
            .setDescription(`${bar(0)} 0%`)
            .setColor("Yellow");

        await interaction.reply({ embeds: [embed] });

        const interval = setInterval(async () => {
            percent += 5;

            if (percent >= 100) {
                clearInterval(interval);

                embed
                    .setTitle("✅ Verified")
                    .setDescription(`✔️ ${target} verified on ${platform}`)
                    .setColor("Green");

                await interaction.editReply({ embeds: [embed] });
            } else {
                embed.setDescription(`${bar(percent)} ${percent}%`);
                await interaction.editReply({ embeds: [embed] });
            }
        }, 1000);
    }

    // COOKIE
    if (interaction.commandName === "cookie") {
        interaction.reply(`🍪 Stock: ${cookieStock}`);
    }

    // RESTOCK
    if (interaction.commandName === "restock") {
        const amount = interaction.options.getInteger("amount");
        cookieStock += amount;

        interaction.reply(`🔄 Added ${amount}`);
    }

});

// ================= LOGIN =================
client.login(process.env.TOKEN);