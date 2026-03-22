const { User } = require("../models/User");
const { Notification } = require("../models/Notification");
const { MessageLog } = require("../models/MessageLog");
const { sendEmail } = require("../services/email");

async function searchUsers(req, res) {
  const q = String(req.validated.query.q || "").trim();
  const roleFilter = req.validated.query.roleFilter;

  if (q.length < 2) return res.json({ users: [] });

  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(escaped, "i");

  let roleQuery = {};
  if (req.user.role === "ADMIN") {
    roleQuery = { role: "VOTER" };
  } else if (req.user.role === "SUPER_ADMIN") {
    if (roleFilter === "ADMIN") roleQuery = { role: "ADMIN" };
    else if (roleFilter === "VOTER") roleQuery = { role: "VOTER" };
    else roleQuery = { role: { $in: ["ADMIN", "VOTER"] } };
  }

  const users = await User.find({
    ...roleQuery,
    isActive: true,
    $or: [{ email: regex }, { fullName: regex }, { voterId: regex }],
  })
    .select("_id fullName email role voterId")
    .limit(25)
    .lean();

  res.json({ users });
}

function assertAdminAudience(role, audience) {
  if (role === "ADMIN") return ["SINGLE_USER", "ALL_VOTERS"].includes(audience);
  if (role === "SUPER_ADMIN") {
    return ["SINGLE_USER", "ALL_VOTERS", "ALL_ADMINS", "ALL_ADMINS_AND_VOTERS"].includes(audience);
  }
  return false;
}

async function sendCommunications(req, res) {
  const { audience, targetUserId, title, message, channels } = req.validated.body;
  const sendInApp = channels?.inApp !== false;
  const sendEmailChannel = Boolean(channels?.email);

  if (!sendInApp && !sendEmailChannel) {
    return res.status(400).json({ message: "Choose in-app notification and/or email" });
  }

  if (!assertAdminAudience(req.user.role, audience)) {
    return res.status(403).json({ message: "You cannot use this audience type" });
  }

  const baseLog = {
    senderId: req.user._id,
    senderName: req.user.fullName,
    audience,
    title,
    body: message,
    sendInApp,
    sendEmail: sendEmailChannel,
    inAppCount: 0,
    emailAttempted: 0,
    emailSent: 0,
    emailFailed: 0,
    errors: [],
  };

  if (audience === "SINGLE_USER") {
    const target = await User.findById(targetUserId);
    if (!target || !target.isActive) return res.status(404).json({ message: "User not found" });

    if (req.user.role === "ADMIN" && target.role !== "VOTER") {
      return res.status(403).json({ message: "You can only message voters" });
    }
    if (req.user.role === "SUPER_ADMIN" && !["ADMIN", "VOTER"].includes(target.role)) {
      return res.status(403).json({ message: "Invalid recipient role" });
    }

    if (sendInApp) {
      await Notification.create({ userId: target._id, title, message });
      baseLog.inAppCount = 1;
    }

    if (sendEmailChannel && target.email) {
      baseLog.emailAttempted = 1;
      try {
        await sendEmail({ to: target.email, subject: title, text: message });
        baseLog.emailSent = 1;
      } catch (err) {
        baseLog.emailFailed = 1;
        baseLog.errors.push({ email: target.email, message: err?.message || "Send failed" });
      }
    }

    const log = await MessageLog.create({
      ...baseLog,
      targetUserId: target._id,
      targetLabel: `${target.fullName}${target.email ? ` <${target.email}>` : ""}`,
    });

    return res.status(201).json({ ok: true, log });
  }

  async function emailBulk(users) {
    const list = users.filter((u) => u.email);
    baseLog.emailAttempted = list.length;
    for (const u of list) {
      try {
        await sendEmail({ to: u.email, subject: title, text: message });
        baseLog.emailSent += 1;
      } catch (err) {
        baseLog.emailFailed += 1;
        if (baseLog.errors.length < 25) {
          baseLog.errors.push({ email: u.email, message: err?.message || "Send failed" });
        }
      }
    }
  }

  if (audience === "ALL_VOTERS") {
    if (sendInApp) {
      await Notification.create({ role: "VOTER", title, message });
      baseLog.inAppCount = 1;
    }
    if (sendEmailChannel) {
      const voters = await User.find({ role: "VOTER", isActive: true }).select("email").lean();
      await emailBulk(voters);
    }
    const log = await MessageLog.create({ ...baseLog });
    return res.status(201).json({ ok: true, log });
  }

  if (audience === "ALL_ADMINS") {
    if (sendInApp) {
      await Notification.create({ role: "ADMIN", title, message });
      baseLog.inAppCount = 1;
    }
    if (sendEmailChannel) {
      const admins = await User.find({ role: "ADMIN", isActive: true }).select("email").lean();
      await emailBulk(admins);
    }
    const log = await MessageLog.create({ ...baseLog });
    return res.status(201).json({ ok: true, log });
  }

  if (audience === "ALL_ADMINS_AND_VOTERS") {
    if (sendInApp) {
      await Notification.create({ role: "ADMIN", title, message });
      await Notification.create({ role: "VOTER", title, message });
      baseLog.inAppCount = 2;
    }
    if (sendEmailChannel) {
      const recipients = await User.find({ role: { $in: ["ADMIN", "VOTER"] }, isActive: true }).select("email").lean();
      await emailBulk(recipients);
    }
    const log = await MessageLog.create({ ...baseLog });
    return res.status(201).json({ ok: true, log });
  }

  return res.status(400).json({ message: "Unsupported audience" });
}

async function listCommunicationHistory(req, res) {
  const filter = req.user.role === "SUPER_ADMIN" ? {} : { senderId: req.user._id };
  const logs = await MessageLog.find(filter).sort({ createdAt: -1 }).limit(100).lean();
  res.json({ logs });
}

module.exports = { searchUsers, sendCommunications, listCommunicationHistory };
