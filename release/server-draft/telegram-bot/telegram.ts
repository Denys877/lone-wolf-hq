import { BOT_TOKEN } from "./config.ts";
import type { Keyboard } from "./menus.ts";
async function telegram(
  method: string,
  body: Record<string, unknown>
) {

  const response = await fetch(
    `https://api.telegram.org/bot${BOT_TOKEN}/${method}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    }
  );

  const result = await response.json();

  if (!response.ok || !result.ok) {

    console.error(
      "TELEGRAM ERROR:",
      result.description
    );

    throw new Error(String(result.description??"Telegram error"));
  }

  return result.result;
}

async function sendMessage(
  chatId: number,
  text: string,
  keyboard?: Keyboard
) {

  let lastMessageId:number|undefined;
  const chars = Array.from(text);

  for (let i = 0; i < chars.length; i += 1800) {

    const last = i + 1800 >= chars.length;

    const body: Record<string, unknown> = {
      chat_id: chatId,
      text: chars.slice(i, i + 1800).join("")
    };

    if (last && keyboard?.length) {

      body.reply_markup = {
        inline_keyboard: keyboard
      };
    }

    const sent=await telegram("sendMessage", body);
    lastMessageId=sent.message_id;
  }
  return lastMessageId;
}

async function answerCallback(
  callbackId: string
) {

  try {

    await telegram("answerCallbackQuery", {
      callback_query_id: callbackId
    });

  } catch {

    console.error("Callback answer failed");
  }
}

export { telegram, sendMessage, answerCallback };