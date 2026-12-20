require("dotenv").config();

const express = require("express");
const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  Events,
  PermissionsBitField
} = require("discord.js");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const required = ["DISCORD_TOKEN", "APPLICATION_CHANNEL_ID"];
for (const key of required) {
  if (!process.env[key]) {
    console.error(`Konfigurasi ${key} belum diisi di file .env`);
    process.exit(1);
  }
}

const PORT = Number(process.env.PORT || 3000);
const ADMIN_ROLE_ID = process.env.ADMIN_ROLE_ID || "";
const DATA_FILE = path.join(__dirname, "data", "applications.json");
fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });

function loadApplications() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch {
    return [];
  }
}
let applications = loadApplications();

function saveApplications() {
  fs.writeFileSync(DATA_FILE, JSON.stringify(applications, null, 2), "utf8");
}

const client = new Client({ intents: [GatewayIntentBits.Guilds] });
const app = express();

app.disable("x-powered-by");
app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname, "public")));

app.post("/api/applications", async (req, res) => {
  try {
    const { nickname, age, minecraft, platform, discord, reason, agree } = req.body || {};
    const clean = {
      nickname: String(nickname || "").trim().slice(0, 24),
      age: Number(age),
      minecraft: String(minecraft || "").trim().slice(0, 16),
      platform: String(platform || "").trim().slice(0, 30),
      discord: String(discord || "").trim().slice(0, 40),
      reason: String(reason || "").trim().slice(0, 500)
    };

    if (
      clean.nickname.length < 2 ||
      !Number.isInteger(clean.age) || clean.age < 10 || clean.age > 99 ||
      !/^[A-Za-z0-9_]{3,16}$/.test(clean.minecraft) ||
      !["Java Edition", "Bedrock Edition", "Java & Bedrock"].includes(clean.platform) ||
      clean.discord.length < 2 ||
      clean.reason.length < 10 ||
      agree !== true
    ) {
      return res.status(400).json({ error: "Data pendaftaran tidak valid. Periksa kembali formulir." });
    }

    const channel = await client.channels.fetch(process.env.APPLICATION_CHANNEL_ID);
    if (!channel || !channel.isTextBased() || !channel.send) {
      return res.status(500).json({ error: "Channel pendaftaran Discord tidak ditemukan atau tidak dapat mengirim pesan." });
    }

    const id = crypto.randomUUID();
    const record = {
      id,
      ...clean,
      status: "PENDING",
      createdAt: new Date().toISOString(),
      discordMessageId: null
    };

    const embed = new EmbedBuilder()
      .setColor(0xA5E65B)
      .setTitle("📥 Pendaftaran Pemain Baru — LAH SMP")
      .setDescription("Ada pendaftaran baru dari website. Silakan tinjau data berikut.")
      .addFields(
        { name: "Nama panggilan", value: clean.nickname, inline: true },
        { name: "Umur", value: String(clean.age), inline: true },
        { name: "Username Minecraft", value: clean.minecraft, inline: true },
        { name: "Platform", value: clean.platform, inline: true },
        { name: "Kontak Discord", value: clean.discord, inline: true },
        { name: "Alasan bergabung", value: clean.reason, inline: false },
        { name: "Status", value: "🟡 MENUNGGU APPROVAL", inline: false }
      )
      .setFooter({ text: `LAH SMP • ID: ${id}` })
      .setTimestamp(new Date());

    const buttons = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`lah_approve:${id}`).setLabel("Approve").setStyle(ButtonStyle.Success).setEmoji("✅"),
      new ButtonBuilder().setCustomId(`lah_reject:${id}`).setLabel("Reject").setStyle(ButtonStyle.Danger).setEmoji("❌")
    );

    const sent = await channel.send({ embeds: [embed], components: [buttons] });
    record.discordMessageId = sent.id;
    applications.push(record);
    saveApplications();

    return res.status(201).json({ ok: true, message: "Pendaftaran terkirim." });
  } catch (error) {
    console.error("Gagal menerima pendaftaran:", error);
    return res.status(500).json({ error: "Pendaftaran belum dapat dikirim. Coba lagi nanti." });
  }
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isButton()) return;
  const match = interaction.customId.match(/^lah_(approve|reject):([0-9a-f-]+)$/i);
  if (!match) return;

  const isAdminRole = ADMIN_ROLE_ID &&
    interaction.member?.roles?.cache?.has(ADMIN_ROLE_ID);
  const hasManageGuild = interaction.memberPermissions?.has(PermissionsBitField.Flags.ManageGuild);
  if (!isAdminRole && !hasManageGuild) {
    return interaction.reply({
      content: "⛔ Kamu tidak memiliki izin untuk memproses pendaftaran ini.",
      ephemeral: true
    });
  }

  const [, action, id] = match;
  const record = applications.find(item => item.id === id);
  if (!record) {
    return interaction.reply({ content: "Data pendaftaran tidak ditemukan.", ephemeral: true });
  }
  if (record.status !== "PENDING") {
    return interaction.reply({ content: `Pendaftaran ini sudah diproses: ${record.status}.`, ephemeral: true });
  }

  record.status = action === "approve" ? "APPROVED" : "REJECTED";
  record.reviewedAt = new Date().toISOString();
  record.reviewedBy = interaction.user.tag;
  saveApplications();

  const oldEmbed = interaction.message.embeds[0];
  const embed = EmbedBuilder.from(oldEmbed)
    .setColor(action === "approve" ? 0x57F287 : 0xED4245)
    .spliceFields(6, 1, {
      name: "Status",
      value: action === "approve" ? "✅ DITERIMA" : "❌ DITOLAK",
      inline: false
    })
    .addFields({ name: "Diproses oleh", value: interaction.user.tag, inline: true });

  const disabledButtons = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`lah_approve:${id}`).setLabel("Approve").setStyle(ButtonStyle.Success).setEmoji("✅").setDisabled(true),
    new ButtonBuilder().setCustomId(`lah_reject:${id}`).setLabel("Reject").setStyle(ButtonStyle.Danger).setEmoji("❌").setDisabled(true)
  );

  await interaction.update({ embeds: [embed], components: [disabledButtons] });
});

client.once(Events.ClientReady, (readyClient) => {
  console.log(`Bot aktif sebagai ${readyClient.user.tag}`);
  console.log(`Website berjalan pada port ${PORT}`);
});

client.login(process.env.DISCORD_TOKEN)
  .then(() => app.listen(PORT, () => console.log(`LAH SMP website aktif di port ${PORT}`)))
  .catch((error) => {
    console.error("Bot gagal login. Periksa DISCORD_TOKEN di .env", error.message);
    process.exit(1);
  });
