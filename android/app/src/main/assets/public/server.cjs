var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_http = __toESM(require("http"), 1);
var import_express = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);
var import_fs = __toESM(require("fs"), 1);
var import_vite = require("vite");
var import_genai = require("@google/genai");
var import_firebase_admin = __toESM(require("firebase-admin"), 1);
var import_dotenv = __toESM(require("dotenv"), 1);
import_dotenv.default.config();
try {
  if (!import_firebase_admin.default.apps || !Array.isArray(import_firebase_admin.default.apps) || import_firebase_admin.default.apps.length === 0) {
    let projectId = process.env.FIREBASE_PROJECT_ID;
    const configPath = import_path.default.join(process.cwd(), "firebase-applet-config.json");
    if (!projectId && import_fs.default.existsSync(configPath)) {
      const parsed = JSON.parse(import_fs.default.readFileSync(configPath, "utf-8"));
      projectId = parsed.projectId;
    }
    import_firebase_admin.default.initializeApp({
      projectId: projectId || "adept-figure-463322-r2"
    });
  }
} catch (err) {
  console.warn("Firebase Admin initialization notice:", err);
}
var app = (0, import_express.default)();
var httpServer = import_http.default.createServer(app);
var PORT = 3e3;
app.use(import_express.default.json());
var getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new import_genai.GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build"
      }
    }
  });
};
var sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
var callGemini = async (prompt, config = {}) => {
  const ai = getGeminiClient();
  if (!ai) return null;
  const candidateModels = ["gemini-3.8-flash", "gemini-3.1-flash-lite", "gemini-flash-latest"];
  for (const model of candidateModels) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config
        });
        if (response && response.text) {
          return response.text;
        }
      } catch (err) {
        const msg = String(err?.message || err);
        const isTemporaryHighDemand = msg.includes("503") || msg.includes("high demand") || msg.includes("UNAVAILABLE") || msg.includes("429");
        if (isTemporaryHighDemand && attempt === 0) {
          await sleep(750);
          continue;
        }
        break;
      }
    }
  }
  return null;
};
function ensureCorraEGanhePreserved(text, originalText) {
  if (!text) return "";
  let res = text;
  res = res.replace(/(corra|corre)\s+e\s+(garanta|receba|fature|conquiste|assegure|ganhar|ganho)/gi, (match) => {
    const isCorre = match.toLowerCase().startsWith("corre");
    const isUpper = match[0] === match[0].toUpperCase();
    if (isCorre) {
      return isUpper ? "Corre e Ganhe" : "corre e ganhe";
    }
    return isUpper ? "Corra e Ganhe" : "corra e ganhe";
  });
  if (originalText && /(corra|corre)\s+e\s+ganhe/i.test(originalText)) {
    const origMatch = originalText.match(/(corra|corre)\s+e\s+ganhe/i)?.[0] || "Corra e Ganhe";
    if (!/(corra|corre)\s+e\s+ganhe/i.test(res)) {
      if (/(acelere|participe|campanha)\s+(para|e)\s+(ganhar|garantir|fature|receba|ganhe)/i.test(res)) {
        res = res.replace(/(acelere|participe|campanha)\s+(para|e)\s+(ganhar|garantir|fature|receba|ganhe)/i, origMatch);
      }
    }
  }
  return res;
}
function cleanServerMessagePhrasing(content, topicName) {
  if (!content) return "";
  let res = content.trim();
  if (topicName && topicName.trim() && topicName.trim().length <= 60) {
    const escapedTopic = topicName.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const topicPrefixRegex = new RegExp(`^[\u2728\u{1F4CC}\u{1F4A1}\u{1F449}\u26A1]*\\s*\\*?${escapedTopic}\\*?\\s*[:\\-\u2013\u2014]\\s*`, "gi");
    res = res.replace(topicPrefixRegex, "");
  }
  res = res.replace(/^[✨📌💡👉⚡]*\s*\*?(tópico|assunto|categoria)\*?\s*[:\-–—]\s*/gi, "");
  res = res.replace(/\btenho uma not[íi]cia para? (voc[êe]|vc)\b/gi, "passando para te avisar").replace(/\btenho uma not[íi]cia\b/gi, "passando para te avisar").replace(/\btenho uma novidade para? (voc[êe]|vc)\b/gi, "passando r\xE1pido por aqui").replace(/\btenho uma novidade\b/gi, "passando por aqui").replace(/\brecado r[áa]pido para? (voc[êe]|vc)[:\s]*/gi, "passando para te avisar: ").replace(/\bnot[íi]cia importante[:\s]*/gi, "aviso importante: ").replace(/\bminha casa\b/gi, "meu canal").replace(/\bnossa casa\b/gi, "nosso suporte");
  const hasEmoji = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u.test(res);
  if (!hasEmoji) {
    if (res.includes("!")) {
      res = res.replace("!", "! \u{1F680}");
    } else {
      res = `${res} \u{1F44D}`;
    }
  }
  return ensureCorraEGanhePreserved(res, topicName);
}
function rephraseServerBodyText(text, idx) {
  let res = text.trim();
  const protections = [];
  res = res.replace(/(corra|corre)\s+e\s+ganhe/gi, (match) => {
    protections.push(match);
    return `___PROTECTED_CORRA_E_GANHE_${protections.length - 1}___`;
  });
  const rules = [
    [/\bvocê tem\b/gi, ["voc\xEA conta com", "est\xE1 dispon\xEDvel para voc\xEA", "j\xE1 est\xE1 liberado no seu perfil", "voc\xEA possui", "est\xE1 liberado para voc\xEA"]],
    [/\baproveite\b/gi, ["garanta j\xE1", "n\xE3o deixe passar", "aproveite ao m\xE1ximo", "tire proveito", "vem garantir"]],
    [/\bcorridas\b/gi, ["viagens", "corridas", "corridas no app", "viagens pela 99", "corridas pela plataforma"]],
    [/\bganhar\b/gi, ["garantir", "receber", "faturar", "conquistar", "embolsar"]],
    [/\bganhe\b/gi, ["garanta", "receba", "fature", "conquiste", "assegure"]],
    [/\bbônus\b/gi, ["b\xF4nus", "incentivo extra", "recompensa", "valor extra", "premia\xE7\xE3o"]],
    [/\bpromoção\b/gi, ["campanha", "condi\xE7\xE3o especial", "oportunidade", "oferta ativa", "promo\xE7\xE3o"]]
  ];
  if (idx > 0) {
    rules.forEach(([regex, replacements], rIdx) => {
      const chosen = replacements[(idx + rIdx) % replacements.length];
      res = res.replace(regex, (match) => {
        if (match[0] === match[0].toUpperCase() && match[0] !== match[0].toLowerCase()) {
          return chosen.charAt(0).toUpperCase() + chosen.slice(1);
        }
        return chosen;
      });
    });
  }
  protections.forEach((p, pIdx) => {
    res = res.replace(`___PROTECTED_CORRA_E_GANHE_${pIdx}___`, p);
  });
  return cleanServerMessagePhrasing(res);
}
function generateFallbackTopicTemplates(topicName, hook, presentation, quantity = 5) {
  const cleanTopic = topicName?.trim() || "T\xF3pico Estrat\xE9gico";
  const cleanHook = hook?.trim() || "Aproveite esta condi\xE7\xE3o especial!";
  const cleanPres = (presentation || "").trim().replace(/[.!?\s]+$/, "");
  const introLine = cleanPres ? ` ${cleanPres}.` : "";
  const cleanBody = cleanHook.replace(/^(\{saudacao\}|\{primeiro_nome\}|\{nome\}|olá|oi|bom dia|boa tarde|boa noite)[,!\s]*/i, "").trim() || cleanHook;
  const b = (i) => rephraseServerBodyText(cleanBody, i);
  const firstOption = {
    title: `${cleanTopic} - Op\xE7\xE3o 1 (Original e Direta)`,
    content: cleanServerMessagePhrasing(`{saudacao}, {primeiro_nome}! \u{1F680}${introLine}

${b(0)}

Se precisar de suporte com isso, conta comigo! \u{1F44D}`, cleanTopic),
    category: cleanTopic
  };
  const diversePool = [
    {
      tag: "Pergunta Engajadora",
      content: `{saudacao}, {primeiro_nome}! Tudo certo por a\xED? \u{1F4AC}${introLine}

${b(1)}

Qualquer d\xFAvida, me d\xE1 um al\xF4! \u{1F4F2}`
    },
    {
      tag: "Destaque R\xE1pido",
      content: `{saudacao}, {primeiro_nome}! \u{1F680}${introLine}

${b(2)}

Se precisar de suporte com isso, conta comigo. \u{1F44D}`
    },
    {
      tag: "Formato em T\xF3pico",
      content: `Ol\xE1, {primeiro_nome}! {saudacao}! \u{1F4CC}${introLine}

${b(3)}

Bora aproveitar? Estou por aqui se precisar! \u{1F4A1}`
    },
    {
      tag: "Parceria e Pr\xF3xima",
      content: `Fala, {primeiro_nome}! {saudacao}! Como est\xE3o as corridas hoje? \u{1F697}${introLine}

${b(4)}

Tamo junto, qualquer coisa me chama! \u{1F44A}`
    },
    {
      tag: "Foco no Resultado",
      content: `{saudacao}, {primeiro_nome}! \u{1F4B0}${introLine}

${b(5)}

Aproveite para impulsionar seus ganhos! Conta comigo. \u26A1`
    }
  ];
  const shuffled = [...diversePool].sort(() => Math.random() - 0.5);
  const fullList = [
    firstOption,
    ...shuffled.map((item, idx) => ({
      title: `${cleanTopic} - Op\xE7\xE3o ${idx + 2} (${item.tag})`,
      content: cleanServerMessagePhrasing(item.content, cleanTopic),
      category: cleanTopic
    }))
  ];
  return fullList.slice(0, Math.max(1, Math.min(15, quantity)));
}
function generateFallbackTemplates(category, _businessType) {
  const cat = category || "Geral";
  return [
    {
      title: `Modelo 1 - ${cat}`,
      content: `{saudacao}, {primeiro_nome}! Passando para te informar sobre ${cat}. Se precisar de suporte, estou \xE0 disposi\xE7\xE3o!`,
      category: cat
    },
    {
      title: `Modelo 2 - ${cat}`,
      content: `Ol\xE1, {nome}! Tudo bem com voc\xEA? {saudacao}! Gostaria de compartilhar uma atualiza\xE7\xE3o sobre ${cat}. Pode contar comigo!`,
      category: cat
    },
    {
      title: `Modelo 3 - ${cat}`,
      content: `{saudacao}, {primeiro_nome}! Passando para lembrar que ${cat} j\xE1 est\xE1 dispon\xEDvel para voc\xEA. Qualquer d\xFAvida, me chama!`,
      category: cat
    }
  ];
}
function classifyContactsLocally(items, knownCategories = []) {
  const newCategoriesSet = /* @__PURE__ */ new Set();
  const results = items.map((item, idx) => {
    const raw = String(item.rawName || item.name || "");
    const id = item.id !== void 0 ? item.id : idx;
    let cleanName = raw.trim();
    cleanName = cleanName.replace(/^[.\s_-]+/, "");
    cleanName = cleanName.replace(/(?:^|[\s\.\-_\|\[\(])T[\_\-\s]?\d{1,3}(?:$|[\s\.\-_\|\]\)])/gi, " ").trim();
    let category = item.currentGroup || "Agenda de Contatos";
    if (/^T[\_\-\s]?\d{1,3}$/i.test(category)) {
      category = "Agenda de Contatos";
    }
    let isNewCategory = false;
    let chipId = "chip_2";
    let chipName = "WhatsApp Suporte";
    const customFields = {};
    const categoryDetails = {};
    const upper = raw.toUpperCase();
    if (upper.includes("TX0") || upper.includes("TXO") || upper.includes("TAXA ZERO") || upper.includes("TAXAZERO")) {
      const dateMatch = raw.match(/(\d{1,2}\/\d{1,2})/);
      category = dateMatch ? `Taxa Zero (${dateMatch[1]})` : "Taxa Zero";
      customFields["Taxa"] = "0%";
      if (dateMatch) customFields["Data Validade"] = dateMatch[1];
      customFields["Tipo"] = "Isen\xE7\xE3o de Taxa";
      chipId = "chip_2";
      chipName = "WhatsApp Suporte";
      categoryDetails["type"] = "taxa_zero";
      categoryDetails["value"] = "0%";
      cleanName = cleanName.replace(/[-_]?(TX0|TXO|TAXA\s*ZERO)[-_]?(.*)$/i, "").trim();
    } else if (/CG|CORRE\s*E\s*GANHE/i.test(raw)) {
      const cgMatch = upper.match(/CG\s*(\d+)(?:\s*[_\/\-\$]*\s*(\d+))?/i);
      const num = cgMatch ? cgMatch[1] : "";
      const val = cgMatch ? cgMatch[2] : "";
      if (num === "10") {
        const value = val || "150";
        category = `CG 10/${value}`;
        customFields["Meta Corridas"] = "10 corridas";
        customFields["B\xF4nus"] = `R$ ${value}`;
      } else if (num === "05" || num === "5") {
        const value = val || "100";
        category = `CG 05/${value}`;
        customFields["Meta Corridas"] = "5 corridas";
        customFields["B\xF4nus"] = `R$ ${value}`;
      } else {
        category = "Corre e Ganhe";
        customFields["Campanha"] = "Corre e Ganhe";
      }
      customFields["Campanha"] = "Corre e Ganhe";
      chipId = "chip_1";
      chipName = "WhatsApp Business";
      categoryDetails["type"] = "corre_e_ganhe";
      cleanName = cleanName.replace(/[-_]?(CG\s*\d*[\/\-\_\$\s]*\d*|CORRE\s*E\s*GANHE)[-_]?(.*)$/i, "").trim();
    } else if (/CORR|CORRECAO|R\$\s*\d+/i.test(raw)) {
      const valMatch = raw.match(/R\$\s*(\d+)/i) || raw.match(/CORR(?:ECAO)?[_-]?(\d+)/i);
      const val = valMatch ? `R$ ${valMatch[1]}` : "R$ 50";
      category = `Corre\xE7\xE3o: ${val}`;
      customFields["Valor Corre\xE7\xE3o"] = val;
      customFields["Tipo"] = "Ajuste / Cr\xE9dito em Conta";
      customFields["Motivo"] = "Corre\xE7\xE3o de Saldo";
      chipId = "chip_2";
      chipName = "WhatsApp Suporte";
      categoryDetails["type"] = "correcao";
      categoryDetails["value"] = val;
      cleanName = cleanName.replace(/[-_]?(CORR(?:ECAO)?|R\$\s*\d+)[-_]?(.*)$/i, "").trim();
    }
    cleanName = cleanName.replace(/[-_][\w\d\/$]+$/i, "").trim();
    if (!cleanName) cleanName = raw;
    const firstName = cleanName.split(/\s+/)[0]?.toLowerCase() || "";
    const femaleEndings = ["a", "eide", "elly", "elle", "ane", "any", "ice", "is", "ete"];
    const maleNames = ["lucas", "marcos", "felipe", "gabriel", "rafael", "daniel", "alexandre", "jorge", "andre", "filipe", "pedro", "paulo", "jose", "joao", "carlos"];
    const femaleNames = ["beatriz", "alice", "ines", "raquel", "carmen", "miriam", "ester", "ruth"];
    let gender = "homem";
    if (femaleNames.includes(firstName) || femaleEndings.some((e) => firstName.endsWith(e))) {
      gender = "mulher";
    }
    if (maleNames.includes(firstName)) {
      gender = "homem";
    }
    if (knownCategories.length > 0 && !knownCategories.some((k) => k.toLowerCase() === category.toLowerCase())) {
      isNewCategory = true;
      newCategoriesSet.add(category);
    }
    return {
      id,
      cleanName,
      category,
      isNewCategory,
      chipId,
      chipName,
      gender,
      notes: `Classificado como ${category}`,
      customFields,
      categoryDetails
    };
  });
  return {
    results,
    newCategoriesDiscovered: Array.from(newCategoriesSet)
  };
}
function generateFallbackVariations(originalMessage) {
  const cleanBody = originalMessage.replace(/^(\{saudacao\}|\{primeiro_nome\}|\{nome\}|olá|oi|bom dia|boa tarde|boa noite)[,!\s]*/i, "").trim();
  const body = cleanBody || originalMessage;
  return [
    `Ol\xE1, {primeiro_nome}! {saudacao}! Passando para te avisar: ${body} Se precisar de qualquer ajuda, conta comigo!`,
    `{saudacao}, {primeiro_nome}! Tudo bem? Gostaria de compartilhar uma informa\xE7\xE3o importante: ${body} Estou 100% \xE0 disposi\xE7\xE3o por aqui!`,
    `{saudacao}, {primeiro_nome}! Lembrete r\xE1pido para voc\xEA: ${body} Qualquer d\xFAvida \xE9 s\xF3 me chamar!`
  ];
}
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: (/* @__PURE__ */ new Date()).toISOString() });
});
app.post("/api/ai/generate-templates", async (req, res) => {
  const { category, tone, context, businessType } = req.body;
  try {
    const prompt = `Voc\xEA \xE9 um especialista em marketing e comunica\xE7\xE3o profissional via WhatsApp em portugu\xEAs.
Crie 3 op\xE7\xF5es de modelos de mensagens curtas, amig\xE1veis e diretas para WhatsApp.
Categoria: ${category || "Lembrete / Notifica\xE7\xE3o"}
Tom de Voz: ${tone || "Profissional e Cordial"}
Neg\xF3cio/Contexto: ${businessType || "Geral"}
Instru\xE7\xF5es adicionais: ${context || "Nenhuma"}

Regras:
1. Use vari\xE1veis din\xE2micas no formato {nome}, {primeiro_nome}, {saudacao}, {data}, {horario}.
2. A sauda\xE7\xE3o e o nome ({saudacao}, {primeiro_nome}!) DEVEM estar sempre no in\xEDcio da mensagem.
3. O remetente trabalha SOZINHO. Escreva SEMPRE na 1\xAA pessoa do singular ("eu", "comigo", "estou \xE0 disposi\xE7\xE3o", "me chama"). NUNCA use plural como "nosso time", "nossa equipe", "estamos" ou "conosco".
4. Formate a resposta EXCLUSIVAMENTE em formato JSON com o seguinte formato:
{
  "templates": [
    {
      "title": "Nome do Modelo 1",
      "content": "Texto do modelo com {saudacao}, {primeiro_nome}...",
      "category": "Categoria"
    }
  ]
}`;
    const text = await callGemini(prompt, { responseMimeType: "application/json" });
    if (text) {
      const data = JSON.parse(text);
      if (data.templates && Array.isArray(data.templates) && data.templates.length > 0) {
        return res.json(data);
      }
    }
    return res.json({ templates: generateFallbackTemplates(category, businessType) });
  } catch (error) {
    console.warn("Usando fallback de templates devido a erro na IA:", error?.message || error);
    return res.json({ templates: generateFallbackTemplates(category, businessType) });
  }
});
app.post("/api/ai/generate-variations", async (req, res) => {
  const { originalMessage } = req.body;
  try {
    const prompt = `Voc\xEA \xE9 um copywriter profissional especialista em mensagens de WhatsApp e prote\xE7\xE3o anti-spam.
Dada a mensagem original abaixo, crie 3 varia\xE7\xF5es REAIS E DISTINTAS do texto, reescrevendo as frases com naturalidade, variando conectivos e vocabul\xE1rio, para que o WhatsApp n\xE3o detecte repeti\xE7\xE3o durante envios em massa.

MENSAGEM ORIGINAL:
"${originalMessage}"

DIRETRIZES OBRIGAT\xD3RIAS:
1. Mantenha 100% fiel ao assunto, sentido, tempo verbal e informa\xE7\xF5es que o usu\xE1rio escreveu. N\xC3O invente novos brindes, valores ou prazos que n\xE3o estavam no original.
2. Mantenha a sauda\xE7\xE3o e o nome ({saudacao}, {primeiro_nome}!) sempre no IN\xCDCIO da mensagem (nunca jogue a sauda\xE7\xE3o para o final).
3. O remetente trabalha SOZINHO. Escreva SEMPRE na 1\xAA pessoa do singular ("eu", "comigo", "estou \xE0 disposi\xE7\xE3o", "me chama"). NUNCA use plural como "nosso time", "nossa equipe", "estamos", "conosco" ou "separamos".
4. REGRA ABSOLUTA DA EXPRESS\xC3O "Corra e Ganhe" / "Corre e Ganhe": A palavra/termo "Corra e Ganhe" (ou "Corre e Ganhe") JAMAIS pode ser substitu\xEDda, alterada ou trocada por nenhum sin\xF4nimo! Se o usu\xE1rio escreveu "Corra e Ganhe" ou "Corre e Ganhe", mantenha EXATAMENTE este termo em todas as varia\xE7\xF5es sem nenhuma mudan\xE7a.
5. REQUISITOS DE VARIA\xC7\xC3O:
   - Use vocabul\xE1rio e estrutura de frases MUITO DISTINTOS entre as 3 varia\xE7\xF5es. N\xC3O use palavras ou constru\xE7\xF5es semelhantes.
   - Adicione OBRIGATORIAMENTE pelo menos 2 emojis pertinentes em cada varia\xE7\xE3o.
6. Estilos das varia\xE7\xF5es:
   - Varia\xE7\xE3o 1: Tom direto, \xE1gil e claro.
   - Varia\xE7\xE3o 2: Tom cordial, emp\xE1tico e prestativo.
   - Varia\xE7\xE3o 3: Tom conversacional e din\xE2mico, focado em parceria individual.

Responda EXCLUSIVAMENTE no formato JSON:
{
  "variations": [
    "Texto da varia\xE7\xE3o 1 (com 2+ emojis)...",
    "Texto da varia\xE7\xE3o 2 (com 2+ emojis)...",
    "Texto da varia\xE7\xE3o 3 (com 2+ emojis)..."
  ]
}`;
    const text = await callGemini(prompt, { responseMimeType: "application/json" });
    if (text) {
      const data = JSON.parse(text);
      if (data.variations && Array.isArray(data.variations) && data.variations.length > 0) {
        const cleaned = data.variations.map((v) => ensureCorraEGanhePreserved(v, originalMessage));
        return res.json({ variations: cleaned });
      }
    }
    const fallback = generateFallbackVariations(originalMessage).map((v) => ensureCorraEGanhePreserved(v, originalMessage));
    return res.json({ variations: fallback });
  } catch (error) {
    console.warn("Usando fallback de varia\xE7\xF5es devido a erro na IA:", error?.message || error);
    const fallback = generateFallbackVariations(originalMessage).map((v) => ensureCorraEGanhePreserved(v, originalMessage));
    return res.json({ variations: fallback });
  }
});
app.post("/api/ai/generate-topic-templates", async (req, res) => {
  const { topicName, hook, presentation, quantity = 5 } = req.body;
  try {
    const prompt = `Voc\xEA \xE9 um consultor e redator profissional de comunica\xE7\xE3o estrat\xE9gica para WhatsApp.
O usu\xE1rio informou o t\xF3pico da campanha e o TEXTO COMPLETO DA MENSAGEM DO USU\xC1RIO. Sua tarefa \xE9 gerar EXATAMENTE ${quantity} op\xE7\xF5es de mensagens prontas para envio.

CONTEXTO:
- T\xF3pico / Campanha: "${topicName}"
- TEXTO COMPLETO DO USU\xC1RIO: "${hook}"
- Apresenta\xE7\xE3o do Remetente: "${presentation || "N\xE3o informada"}"

DIRETRIZES RIGOROSAS:
1. GERE EXATAMENTE ${quantity} OP\xC7\xD5ES DE MENSAGENS!
2. PROIBIDO RESUMIR OU CORTAR O TEXTO DO USU\xC1RIO! CADA UMA das op\xE7\xF5es geradas DEVE MANTER O TEXTO COMPLETO DO USU\xC1RIO ("${hook}"), preservando todas as frases, detalhes e quebras de linha.
3. PERSONALIZA\xC7\xC3O E RIQUEZA (TONALIDADE ROBUSTA):
   - Adicione varia\xE7\xF5es ricas de vocabul\xE1rio, tornando as mensagens mais profissionais, persuasivas e envolventes.
   - Use emojis relevantes no in\xEDcio, meio e fim das frases para tornar a leitura din\xE2mica e visual, garantindo que os emojis sejam espec\xEDficos ao contexto da frase (ex: \u{1F680} para velocidade/sucesso, \u{1F697}/\u{1F695} para transporte, \u{1F4B0}/\u{1F4B3} para financeiro, \u26A1/\u26A1 para aten\xE7\xE3o).
4. ESTRUTURA OBRIGAT\xD3RIA DE CADA MENSAGEM:
   - In\xEDcio: {saudacao}, {primeiro_nome}!
   - Meio: O TEXTO COMPLETO DO USU\xC1RIO na \xEDntegra.
   - Final: Encerramento amig\xE1vel no singular (ex: "Se precisar de suporte com isso, conta comigo! \u{1F44D}").
5. TRABALHO INDIVIDUAL (1\xAA PESSOA DO SINGULAR):
   - O remetente trabalha SOZINHO. Use SEMPRE o singular ("eu", "conta comigo", "me chama", "estou \xE0 disposi\xE7\xE3o").
   - \xC9 PROIBIDO usar plural ("nosso time", "nossa equipe", "estamos", "conosco").
6. REGRA ABSOLUTA DA EXPRESS\xC3O "Corra e Ganhe" / "Corre e Ganhe":
   - Mantenha EXATAMENTE a express\xE3o "Corra e Ganhe" (ou "Corre e Ganhe") em 100% das op\xE7\xF5es!

Responda EXCLUSIVAMENTE no formato JSON:
{
  "templates": [
    {
      "title": "${topicName} - Op\xE7\xE3o 1",
      "content": "...",
      "category": "${topicName}"
    }
  ]
}`;
    const text = await callGemini(prompt, { responseMimeType: "application/json" });
    if (text) {
      const data = JSON.parse(text);
      if (data.templates && Array.isArray(data.templates) && data.templates.length > 0) {
        const cleanedTemplates = data.templates.map((t) => ({
          ...t,
          content: ensureCorraEGanhePreserved(t.content, hook)
        }));
        return res.json({ templates: cleanedTemplates });
      }
    }
    const fallbackTemplates = generateFallbackTopicTemplates(topicName, hook, presentation, quantity).map((t) => ({
      ...t,
      content: ensureCorraEGanhePreserved(t.content, hook)
    }));
    return res.json({ templates: fallbackTemplates });
  } catch (error) {
    console.warn("Usando fallback de t\xF3picos estrat\xE9gicos devido a erro na IA:", error?.message || error);
    const fallbackTemplates = generateFallbackTopicTemplates(topicName, hook, presentation, quantity).map((t) => ({
      ...t,
      content: ensureCorraEGanhePreserved(t.content, hook)
    }));
    return res.json({ templates: fallbackTemplates });
  }
});
app.post("/api/ai/categorize-contacts", async (req, res) => {
  try {
    const { items, knownCategories = [] } = req.body;
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(400).json({
        error: "Chave GEMINI_API_KEY n\xE3o configurada no servidor."
      });
    }
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.json({ results: [], newCategoriesDiscovered: [] });
    }
    const prompt = `Voc\xEA \xE9 um especialista em processamento de dados e classifica\xE7\xE3o inteligente de contatos/campanhas de WhatsApp no Brasil.
Sua miss\xE3o \xE9 analisar cada contato fornecido, identificar com precis\xE3o a categoria/campanha correta e extrair novos campos din\xE2micos customizados baseados na categoria detectada.

Categorias j\xE1 cadastradas no sistema:
${JSON.stringify(knownCategories)}

Lista de contatos/itens a serem analisados:
${JSON.stringify(items)}

REGRAS DE CLASSIFICA\xC7\xC3O E EXTRA\xC7\xC3O DE NOVOS CAMPOS:
1. **Taxa Zero** (tags como TX0, Tx0, Taxa Zero, TXO, etc.):
   - Categoria: "Taxa Zero" (ou com data caso haja, ex: "Taxa Zero (14/08)").
   - Extrair campos din\xE2micos (customFields):
     - "Taxa": "0%"
     - "Data Validade": se houver data na tag (ex: "14/08")
     - "Tipo": "Isen\xE7\xE3o de Taxa"
   - Chip recomendado: "chip_2" (WhatsApp Suporte).

2. **Corre\xE7\xE3o / Outros Valores** (tags como CORR, CORRECAO, CORR_50, CORRECAO_30, R$ ..., etc.):
   - Categoria: Mapear para a categoria CG correspondente (ex: se for R$ 50, categorizar como "CG 50"; se for R$ 100, categorizar como "CG 100"; se for 10/150, "CG 10/150"; se houver padr\xE3o CG como CG 05/50, usar "CG 05/50").
   - Extrair campos din\xE2micos (customFields):
     - "Valor Corre\xE7\xE3o": valor identificado (ex: "R$ 50", "R$ 30", "R$ 80", "R$ 100", etc.)
     - "Tipo": "Ajuste / Cr\xE9dito em Conta"
     - "Motivo": "Corre\xE7\xE3o de Saldo"
     - "Corre\xE7\xE3o": "Sim"
   - Chip recomendado: "chip_1" (WhatsApp Business).

3. **Corre e Ganhe** (tags como CG05, CG5, CG10, CG, CORRE E GANHE, etc.):
   - Se for CG05/CG5 com b\xF4nus de R$ 50: Categoria "CG05/50"
   - Se for CG05/CG5 com b\xF4nus de R$ 100: Categoria "CG05/100"
   - Se for CG10 (10 corridas): Categoria "CG10"
   - Extrair campos din\xE2micos (customFields):
     - "Meta Corridas": ex: "5 corridas" ou "10 corridas"
     - "B\xF4nus": ex: "R$ 50" ou "R$ 100"
     - "Campanha": "Corre e Ganhe"
   - Chip recomendado: "chip_1" (WhatsApp Business).

4. **Novas Categorias / Categorias Diferentes**:
   - Caso apare\xE7a qualquer nova categoria diferente (ex: "Desconto de Taxa", "B\xF4nus Indica\xE7\xE3o", "Reativa\xE7\xE3o", "Incentivo Semanal", etc.):
     - Crie um nome claro e elegante para a categoria.
     - Marque "isNewCategory": true se n\xE3o estiver na lista de categorias conhecidas.
     - Crie campos din\xE2micos espec\xEDficos no objeto "customFields" com os atributos relevantes encontrados (ex: {"Desconto": "20%", "Prazo": "7 dias"}).

5. **Sem Promo\xE7\xE3o / Agenda Comum**:
   - Se o contato for apenas um nome comum sem sufixos de promo\xE7\xE3o: Categoria: "Agenda de Contatos", customFields: {}, chip: "chip_2".

6. **Higieniza\xE7\xE3o do Nome**:
   - Limpe o nome removendo pontos no in\xEDcio, underscores e tags promocionais (ex: ".Adalberto Francisco_CG10_$100_P" -> "Adalberto Francisco", "Jaqueline Silva_Tx0_14/08" -> "Jaqueline Silva").

7. **Detec\xE7\xE3o de G\xEAnero**:
   - "homem" ou "mulher" baseado no primeiro nome brasileiro.

8. **Desconsiderar C\xF3digos de Lote/Turma/Sequ\xEAncia (T18, T19, T20, T01, T02, etc.)**:
   - C\xF3digos no formato T18, T19, T20, T01, T02 s\xE3o apenas n\xFAmeros de sequ\xEAncia/lote e N\xC3O devem ser usados como nome de categoria nem criados como grupos.
   - Remova esse prefixo/sufixo do nome limpo (ex: ".T18_Aline Alves" -> "Aline Alves").
   - Se o contato n\xE3o possuir outra tag promocional (como CG ou TX0), a categoria DEVE SER "Agenda de Contatos".

9. **CIDADES, NOMES PR\xD3PRIOS E 'IMPORTADOS' N\xC3O S\xC3O CATEGORIAS**:
   - Nomes de cidades (Aparecida de Goi\xE2nia, Goi\xE2nia, Trindade, Guap\xF3, An\xE1polis, Senador Canedo, etc.), nomes de pessoas (Glauber, Fabricio, etc.) ou r\xF3tulos de importa\xE7\xE3o ("Importados", "VCF") NUNCA devem ser usados como categoria.
   - Se o contato contiver apenas uma cidade ou nome de pessoa na tag, remova do nome limpo e atribua a categoria "Agenda de Contatos".

Retorne EXCLUSIVAMENTE um JSON no seguinte formato:
{
  "results": [
    {
      "id": "id do contato original ou index",
      "cleanName": "Nome limpo",
      "category": "Nome da Categoria",
      "isNewCategory": true/false,
      "chipId": "chip_1" ou "chip_2",
      "chipName": "WhatsApp Business" ou "WhatsApp Suporte",
      "gender": "homem" ou "mulher",
      "notes": "Observa\xE7\xE3o curta sobre a categoria/benef\xEDcio",
      "customFields": {
        "Campo 1": "Valor",
        "Campo 2": "Valor"
      },
      "categoryDetails": {
        "type": "taxa_zero" | "correcao" | "corre_e_ganhe" | "outros",
        "value": "R$ 50" ou "0%",
        "target": "5 corridas",
        "deadline": "14/08",
        "tag": "tag original"
      }
    }
  ],
  "newCategoriesDiscovered": ["Lista de nomes das novas categorias encontradas que n\xE3o estavam em knownCategories"]
}`;
    const text = await callGemini(prompt, { responseMimeType: "application/json" });
    if (text) {
      try {
        const data = JSON.parse(text);
        if (data && Array.isArray(data.results) && data.results.length > 0) {
          return res.json(data);
        }
      } catch {
      }
    }
    const fallbackData = classifyContactsLocally(items, knownCategories);
    return res.json(fallbackData);
  } catch {
    const { items = [], knownCategories = [] } = req.body || {};
    const fallbackData = classifyContactsLocally(items, knownCategories);
    return res.json(fallbackData);
  }
});
app.post("/api/ai/assistant", async (req, res) => {
  try {
    const { message, history, contextData } = req.body;
    const recentHistory = Array.isArray(history) ? history.slice(-4) : [];
    const formattedHistory = recentHistory.map((h) => `${h.role === "user" ? "Usu\xE1rio" : "Assistente"}: ${h.content}`).join("\n");
    const prompt = `Voc\xEA \xE9 o assistente virtual de resposta ultrarr\xE1pida do GKD Messenger (sistema de disparo de WhatsApp).
Responda de forma direta, concisa e prestativa em portugu\xEAs (m\xE1x. 2 a 3 frases).

Comando do usu\xE1rio: "${message}"

${formattedHistory ? `Hist\xF3rico recente:
${formattedHistory}
` : ""}
Contexto do sistema:
- Total de contatos: ${contextData?.totalContacts || 0}
- Categorias: ${JSON.stringify((contextData?.categories || []).slice(0, 8))}
- Modelos: ${JSON.stringify((contextData?.templates || []).slice(0, 5))}

A\xE7\xF5es dispon\xEDveis no payload "actions":
- ADD_CONTACT: { "type": "ADD_CONTACT", "payload": { "name": "Nome", "phone": "5511999999999", "group": "Categoria" } }
- EDIT_TEMPLATE: { "type": "EDIT_TEMPLATE", "payload": { "id": "id_ou_nome", "title": "Titulo", "content": "Texto", "category": "Geral" } }
- CREATE_TEMPLATE: { "type": "CREATE_TEMPLATE", "payload": { "title": "Titulo", "content": "Texto", "category": "Geral" } }
- CREATE_CATEGORY: { "type": "CREATE_CATEGORY", "payload": { "name": "Nome da Categoria" } }
- NAVIGATE: { "type": "NAVIGATE", "payload": { "view": "contacts" | "campaigns" | "history" | "dashboard" | "templates" } }

Retorne EXCLUSIVAMENTE um JSON:
{
  "response": "Resposta r\xE1pida e amig\xE1vel.",
  "actions": []
}`;
    const text = await callGemini(prompt, {
      responseMimeType: "application/json",
      maxOutputTokens: 600
    });
    if (text) {
      try {
        const data = JSON.parse(text);
        if (data && data.response) {
          return res.json(data);
        }
      } catch {
      }
    }
    return res.json({ response: "Ol\xE1! Posso ajudar com a gest\xE3o de contatos, cria\xE7\xE3o de mensagens prontas e agendamento de disparos. Como prefere come\xE7ar?", actions: [] });
  } catch {
    return res.json({
      response: "Ol\xE1! O assistente est\xE1 pronto. Como posso auxiliar voc\xEA no Mensseger hoje?",
      actions: []
    });
  }
});
var userPushTokensStore = /* @__PURE__ */ new Map();
app.post("/api/push/register-token", (req, res) => {
  try {
    const { userId, fcmToken, platform = "android", senderName } = req.body || {};
    if (!userId || !fcmToken) {
      return res.status(400).json({ error: "userId e fcmToken s\xE3o obrigat\xF3rios." });
    }
    const record = {
      userId: String(userId),
      fcmToken: String(fcmToken),
      platform: String(platform),
      senderName: senderName ? String(senderName) : void 0,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    userPushTokensStore.set(String(userId), record);
    return res.json({ ok: true, registered: record });
  } catch (err) {
    return res.status(500).json({ error: err?.message || "Erro ao registrar token FCM" });
  }
});
app.post("/api/push/send-message", async (req, res) => {
  try {
    const {
      recipientUserId,
      fcmToken: explicitToken,
      senderName = "Mensseger",
      messageSnippet = "Voc\xEA recebeu uma nova mensagem.",
      conversationId = "",
      campaignId = "",
      contactId = "",
      phone = ""
    } = req.body || {};
    let targetToken = explicitToken;
    if (!targetToken && recipientUserId) {
      const stored = userPushTokensStore.get(String(recipientUserId));
      if (stored?.fcmToken) {
        targetToken = stored.fcmToken;
      }
    }
    if (!targetToken && userPushTokensStore.size > 0) {
      const latest = Array.from(userPushTokensStore.values()).pop();
      targetToken = latest?.fcmToken;
    }
    if (!targetToken) {
      return res.status(404).json({
        ok: false,
        error: "Nenhum token FCM encontrado para o destinat\xE1rio informado."
      });
    }
    const snippet = String(messageSnippet).length > 140 ? String(messageSnippet).slice(0, 137) + "..." : String(messageSnippet);
    const messagePayload = {
      token: String(targetToken),
      notification: {
        title: String(senderName),
        body: snippet
      },
      data: {
        senderName: String(senderName),
        messageSnippet: snippet,
        conversationId: String(conversationId || campaignId || ""),
        campaignId: String(campaignId || conversationId || ""),
        contactId: String(contactId || ""),
        phone: String(phone || "")
      },
      android: {
        priority: "high",
        notification: {
          channelId: "gkd_campaigns_v2",
          icon: "ic_stat_icon",
          color: "#34d399",
          sound: "default",
          clickAction: "FCM_PLUGIN_ACTIVITY"
        }
      }
    };
    const messageId = await import_firebase_admin.default.messaging().send(messagePayload);
    return res.json({ ok: true, messageId });
  } catch (err) {
    console.warn("FCM send warning:", err?.message || err);
    return res.status(200).json({
      ok: false,
      warning: err?.message || "Falha ao enviar push via FCM"
    });
  }
});
async function start() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await (0, import_vite.createServer)({
      server: {
        middlewareMode: true,
        hmr: { server: httpServer }
      },
      appType: "spa"
    });
    app.use(vite.middlewares);
    app.get("*", async (req, res, next) => {
      try {
        if (req.path.startsWith("/api")) {
          return next();
        }
        const indexPath = import_path.default.join(process.cwd(), "index.html");
        let template = import_fs.default.readFileSync(indexPath, "utf-8");
        template = await vite.transformIndexHtml(req.url, template);
        res.status(200).set({ "Content-Type": "text/html" }).end(template);
      } catch (e) {
        vite.ssrFixStacktrace(e);
        next(e);
      }
    });
  } else {
    const distPath = import_path.default.join(process.cwd(), "dist");
    app.use(import_express.default.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(import_path.default.join(distPath, "index.html"));
    });
  }
  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Servidor Mensseger rodando em http://0.0.0.0:${PORT}`);
  });
}
start();
//# sourceMappingURL=server.cjs.map
