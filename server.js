import express from "express";
import fetch from "node-fetch";
import readline from "readline";

const app = express();
app.use(express.json());

/** ================= CONFIG ================= */
const PAGE_ACCESS_TOKEN =
    "EAAbzfBtCIS8BQYGZBit15wSDBGOacnhuNGAGrCTi4IIUXj1PcsDjxIoT0oDqCNDUZCmWJwW5ZCxwKC254HUVvkbQNqhYqZBHeiaYjWzRV6GN6ETvLa09iWc2Bb1yp8e7j9dmhFQmf3pvHRawGzkZAZAvdMWzEmNhVbwTS4cElyxZAapFiCQDgBlBpAN6rOEDIQUu3IfMu1bXxrYlbD0IKnSCwZDZD";

const VERIFY_TOKEN = "demo_verify";

/** ================= DEMO STORES ================= */
const Users = new Set(); // first-time welcome
let lastUserPSID = null; // for CLI reply

/** ================= WEBHOOK VERIFY ================= */
app.get("/webhook", (req, res) => {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];

    if (mode === "subscribe" && token === VERIFY_TOKEN) {
        console.log("✅ Webhook verified");
        return res.status(200).send(challenge);
    }

    return res.sendStatus(403);
});

/** ================= SEND MESSAGE ================= */
async function sendMessage(psid, text) {
    const url = `https://graph.facebook.com/v19.0/me/messages?access_token=${PAGE_ACCESS_TOKEN}`;

    const payload = {
        recipient: { id: psid },
        message: { text }
    };

    const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
    });

    const data = await response.json();
    console.log("message sent successfully.")
    if (data.error) {
        console.error("Send message error:", data.error);
    }
}

/** ================= FETCH USER PROFILE (OPTIONAL) ================= */
async function getUserProfile(psid) {
    const url = `https://graph.facebook.com/v19.0/${psid}?fields=first_name,last_name,profile_pic&access_token=${PAGE_ACCESS_TOKEN}`;
    const res = await fetch(url);
    return res.json();
}

/** ================= WEBHOOK EVENTS ================= */
app.post("/webhook", async (req, res) => {
    const body = req.body;

    if (body.object !== "page") {
        return res.sendStatus(404);
    }

    for (const entry of body.entry) {
        for (const event of entry.messaging || []) {
            /** IGNORE ECHO / NON-TEXT */
            if (
                !event.message ||
                event.message.is_echo ||
                !event.message.text
            ) {
                continue;
            }

            const psid = event.sender.id;
            const text = event.message.text;

            lastUserPSID = psid; //  store for CLI reply

            console.log("\n Incoming message:", text);
            console.log("👤 PSID:", psid);

            /** FIRST-TIME MESSAGE ONLY */
            if (!Users.has(psid)) {
                await sendMessage(psid, "Thank you for contacting us");
                Users.add(psid);
            }

            /** OPTIONAL PROFILE LOG */
            try {
                const profile = await getUserProfile(psid);
                if (!profile.error) {
                    console.log(
                        `👤 User: ${profile.first_name} ${profile.last_name}`
                    );
                }
            } catch {
                console.log("Profile fetch failed");
            }
        }
    }

    return res.status(200).send("EVENT_RECEIVED");
});

/** ================= CLI INPUT ================= */
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

console.log("\n reply:");

rl.on("line", async (input) => {
    if (!lastUserPSID) {
        console.log(" No user has messaged yet");
        return;
    }

    if (!input.trim()) return;

    await sendMessage(lastUserPSID, input);
});

/** ================= START SERVER ================= */
app.listen(3000, () => {
    console.log("Server running on http://localhost:3000");
});
