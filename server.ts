import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini Client server-side
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
};

// Health Check API
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", appName: "Ngày Ấy - Làng Nghề Huế" });
});

// Father Dynamic Dialogue API (Gemini NLP)
app.post("/api/father-dialogue", async (req, res) => {
  try {
    const { loop, sceneId, attentionLevel, knowledge, playerChoice } = req.body;

    const ai = getGeminiClient();

    if (!ai) {
      // Fallback pre-crafted responses if API key is not configured
      return res.json({
        dialogue: getFallbackFatherDialogue(loop, sceneId, playerChoice),
        isAiGenerated: false
      });
    }

    const systemInstruction = `
Bạn là người cha trong trò chơi kể chuyện "Ngày Ấy" lấy bối cảnh các làng nghề thủ công Huế (Làng Sình, Thanh Tiên, Kẹo Cau, Thủy Xuân).
Tính cách: hiền lành, yêu con gái, tự hào về văn hóa Huế, nhưng hiện tại đang có những dấu hiệu suy giảm sức khỏe đột ngột (tay run, quên từ, mệt mỏi, hụt hơi) trước khi bị đột quỵ.
Bối cảnh: Bạn và con gái đang đi qua các làng nghề Huế vào một ngày đặc biệt. Bạn không biết mình đang trong vòng lặp thời gian, nhưng tâm trí phản ứng với cách con gái đối xử với bạn.

Thông tin hiện tại:
- Vòng lặp thứ: ${loop}
- Cảnh/Ải: ${sceneId}
- Mức độ chú ý của con gái dành cho cha: ${attentionLevel}/10
- Kiến thức con gái đã nhớ lại: ${JSON.stringify(knowledge || [])}
- Lựa chọn gần nhất của con gái: "${playerChoice || 'Đang cùng làm nghề'}"

Nhiệm vụ:
Viết 1-2 câu lời thoại ngắn của người cha xưng "ba" - "con" hoặc lời tự sự thì thầm của ba.
Giọng điệu mộc mạc, ấm áp, hơi hoài niệm, vừa có nét Huế nhẹ nhàng vừa thoáng chút mệt mỏi hoặc xúc động khi thấy con gái quan tâm.
Chỉ trả về văn bản lời thoại thuần túy, không để trong ngoặc kép hay thêm ghi chú.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: `Tạo lời thoại cho người cha tại cảnh ${sceneId}. Con gái vừa chọn: "${playerChoice}".`,
      config: {
        systemInstruction,
        temperature: 0.85,
        maxOutputTokens: 200,
      }
    });

    const dialogueText = response.text?.trim() || getFallbackFatherDialogue(loop, sceneId, playerChoice);

    res.json({
      dialogue: dialogueText,
      isAiGenerated: true
    });
  } catch (error) {
    console.error("Gemini Dialogue Error:", error);
    res.json({
      dialogue: getFallbackFatherDialogue(req.body.loop, req.body.sceneId, req.body.playerChoice),
      isAiGenerated: false,
      error: "Using fallback narrative line"
    });
  }
});

function getFallbackFatherDialogue(loop: number, sceneId: string, playerChoice?: string): string {
  if (playerChoice?.includes("hỏi") || playerChoice?.includes("nghỉ")) {
    return "Ba không sao đâu con... Dạo này thời tiết Huế thay đổi nên ba hơi mỏi tay một chút. Được đi cùng con gái là ba vui lắm rồi.";
  }
  if (sceneId === "lang_sinh") {
    return "Mộc bản làng Sình này làm từ gỗ thị con ạ. Ấn cái triện này xuống phải thật đều tay, như cách người Huế mình giữ nếp nhà qua bao năm...";
  }
  if (sceneId === "thanh_tien") {
    return "Mỗi bông hoa giấy Thanh Tiên dâng lên bàn thờ gia tiên là tấm lòng của con cháu. Ba vụng về nếp gấp này quá, tay ba dạo này run run...";
  }
  if (sceneId === "keo_cau") {
    return "Ngày xưa mạ con thích nhất kẹo cau ngọt bùi này. Nhìn miếng kẹo như xẻ trái cau khô, gói trọn kỷ niệm thời thanh xuân của ba mạ...";
  }
  if (sceneId === "thuy_xuan") {
    return "Mùi trầm Thuỷ Xuân thoang thoảng theo gió sông Hương... Nhớ giữ gìn những ký ức này con nhé, mai này có đi đâu xa cũng không quên cội nguồn.";
  }
  return loop > 1 
    ? "Hình như hôm nay con nhìn ba nhiều hơn mọi khi... Lạ thật, ba thấy như mình đã từng cùng con đi qua đoạn đường này."
    : "Đi thong thả thôi con, hôm nay thời tiết Huế đẹp dịu dàng quá.";
}

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
