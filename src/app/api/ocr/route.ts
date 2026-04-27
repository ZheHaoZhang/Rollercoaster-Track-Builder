import { NextRequest, NextResponse } from 'next/server';
import { createWorker } from 'tesseract.js';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('image') as File;
    
    if (!file) {
      return NextResponse.json(
        { error: '沒有上傳圖片檔案' },
        { status: 400 }
      );
    }

    // 驗證檔案類型
    if (!file.type.startsWith('image/')) {
      return NextResponse.json(
        { error: '檔案必須是圖片格式' },
        { status: 400 }
      );
    }

    // 檔案大小限制 (5MB)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: '圖片檔案大小不能超過 5MB' },
        { status: 400 }
      );
    }

    // 將檔案轉換為 Buffer
    const arrayBuffer = await file.arrayBuffer();
    // Node.js Buffer
    const buffer = Buffer.from(arrayBuffer);
    
    // 初始化 Tesseract worker
    const worker = await createWorker('eng');
    
    try {
      // 執行 OCR
      const { data: { text } } = await worker.recognize(buffer);
      
      // 清理 OCR 結果
      const cleanedText = text
        .replace(/\n/g, ' ') // 替換換行符
        .replace(/\s+/g, ' ') // 合併多個空格
        .trim();

      // 基本句子分割和處理
      const sentences = cleanedText
        .split(/[.!?]+/)
        .map(s => s.trim())
        .filter(s => s.length > 0 && s.split(' ').length >= 3); // 至少3個單字

      // 為每個句子生成基本的題目結構
      const generatedQuestions = sentences.map((sentence, index) => {
        const words = sentence.split(' ').filter(w => w.length > 0);
        
        // 簡單的目標單字選擇邏輯（選擇較長的單字）
        const targetWords = words
          .filter(word => word.length >= 4 && /^[a-zA-Z]+$/.test(word))
          .slice(0, 2); // 最多選2個

        // 打亂單字順序
        const shuffledWords = [...words].sort(() => Math.random() - 0.5);

        return {
          id: `ocr-question-${Date.now()}-${index}`,
          level: 1,
          originalSentence: sentence,
          targetWords,
          shuffledBlocks: shuffledWords,
          correctOrder: words,
          metadata: {
            category: 'OCR生成',
            difficulty: 'medium' as const,
            estimatedTime: 60,
            tags: ['OCR', '自動生成']
          }
        };
      });

      return NextResponse.json({
        success: true,
        ocrText: cleanedText,
        detectedSentences: sentences.length,
        questions: generatedQuestions
      });

    } finally {
      // 清理 worker
      await worker.terminate();
    }

  } catch (error) {
    console.error('OCR 處理錯誤:', error);
    
    return NextResponse.json(
      { 
        error: 'OCR 處理失敗',
        details: error instanceof Error ? error.message : '未知錯誤'
      },
      { status: 500 }
    );
  }
}

// 可選：使用 OpenAI Vision API 進行更智能的分析
export async function PUT(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('image') as File;
    
    if (!file) {
      return NextResponse.json(
        { error: '沒有上傳圖片檔案' },
        { status: 400 }
      );
    }

    // 轉換為 base64
    const buffer = await file.arrayBuffer();
    const base64 = Buffer.from(buffer).toString('base64');
    const mimeType = file.type;

    // 調用 OpenAI Vision API
    const openAIResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-4-vision-preview',
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `請分析這張圖片中的英文文字，並為每個完整的句子生成一個英語學習題目。
                
請以 JSON 格式回覆，包含以下結構：
{
  "sentences": ["句子1", "句子2", ...],
  "questions": [
    {
      "id": "unique-id",
      "originalSentence": "完整句子",
      "targetWords": ["重點單字1", "重點單字2"],
      "shuffledBlocks": ["打亂的", "單字", "順序"],
      "correctOrder": ["正確的", "單字", "順序"],
      "hints": {
        "grammar": "語法提示",
        "meaning": "句子含義"
      },
      "metadata": {
        "category": "語法類別",
        "difficulty": "easy|medium|hard",
        "estimatedTime": 60,
        "tags": ["標籤1", "標籤2"]
      }
    }
  ]
}`
              },
              {
                type: 'image_url',
                image_url: {
                  url: `data:${mimeType};base64,${base64}`
                }
              }
            ]
          }
        ],
        max_tokens: 2000
      })
    });

    if (!openAIResponse.ok) {
      throw new Error(`OpenAI API 錯誤: ${openAIResponse.statusText}`);
    }

    const data = await openAIResponse.json();
    const aiContent = data.choices[0]?.message?.content;
    
    if (!aiContent) {
      throw new Error('AI 未返回有效內容');
    }

    // 解析 AI 回應的 JSON
    const parsedResult = JSON.parse(aiContent);

    return NextResponse.json({
      success: true,
      aiAnalysis: parsedResult,
      model: 'gpt-4-vision-preview'
    });

  } catch (error) {
    console.error('AI Vision 分析錯誤:', error);
    
    return NextResponse.json(
      { 
        error: 'AI 分析失敗',
        details: error instanceof Error ? error.message : '未知錯誤'
      },
      { status: 500 }
    );
  }
}