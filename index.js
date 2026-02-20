import express from "express";
import bodyParser from "body-parser";
import { WebClient } from "@slack/web-api";
import axios from "axios";
import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(bodyParser.json());

const slack = new WebClient(process.env.SLACK_BOT_TOKEN);

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD
  }
});

app.post("/slack/events", async (req, res) => {
  if (req.body.type === "url_verification") {
    return res.send(req.body.challenge);
  }

  if (req.body.event?.type === "file_shared") {
    try {
      const fileId = req.body.event.file_id;

      const fileInfo = await slack.files.info({ file: fileId });
      const file = fileInfo.file;

      if (!file.channels.includes(process.env.TARGET_CHANNEL_ID)) {
        return res.sendStatus(200);
      }

      const response = await axios.get(file.url_private, {
        responseType: "arraybuffer",
        headers: {
          Authorization: `Bearer ${process.env.SLACK_BOT_TOKEN}`
        }
      });

      await transporter.sendMail({
        from: process.env.GMAIL_USER,
        to: process.env.TARGET_EMAIL,
        subject: "",
        text: "",
        attachments: [
          {
            filename: file.name,
            content: response.data
          }
        ]
      });

      console.log("Forwarded:", file.name);
    } catch (err) {
      console.error(err);
    }
  }

  res.sendStatus(200);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("Server running"));