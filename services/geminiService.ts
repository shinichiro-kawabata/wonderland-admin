
import { GoogleGenAI } from "@google/genai";
import { TourRecord } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function analyzeRecords(records: TourRecord[]) {
  if (records.length === 0) return "尚無數據可供分析。";

  const dataSummary = records.map(r => ({
    date: r.date,
    type: r.type,
    revenue: r.revenue,
    guests: r.guests,
    duration: r.duration
  }));

  const prompt = `
    你是一個旅遊公司的經營顧問。以下是最近的導覽紀錄數據（JSON）：
    ${JSON.stringify(dataSummary)}

    請根據這些數據提供簡短、專業且具洞察力的分析（繁體中文）：
    1. 哪種導覽目前的投資報酬率（每小時收入/每位客人收入）最高？
    2. 有什麼具體的趨勢或需要注意的地方？
    3. 給管理者的三個簡短建議。

    請保持回覆簡潔，適合在手機上閱讀。
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Gemini analysis error:", error);
    return "暫時無法產生分析報告，請稍後再試。";
  }
}
