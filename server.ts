import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Support JSON payloads up to 25MB for base64 images
  app.use(express.json({ limit: '25mb' }));

  // API Routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // AI Photo Enhancement Route
  app.post('/api/enhance-photo', async (req, res) => {
    try {
      const { imageBase64 } = req.body;
      if (!imageBase64) {
        return res.status(400).json({ error: 'imageBase64 parameter is required' });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: 'GEMINI_API_KEY environment variable is not configured' });
      }

      // Initialize Gemini SDK with User-Agent header as required
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      // Parse MIME type and clean base64 string
      let mimeType = 'image/jpeg';
      let cleanBase64 = imageBase64;

      if (imageBase64.includes(';base64,')) {
        const parts = imageBase64.split(';base64,');
        const match = parts[0].match(/data:(.*?)$/);
        if (match) {
          mimeType = match[1];
        }
        cleanBase64 = parts[1];
      }

      const imagePart = {
        inlineData: {
          mimeType,
          data: cleanBase64,
        },
      };

      const promptText = `Analyze this family/wedding/memory photo and provide a helpful memory enhancement:
1. Suggest a warm, poetic title for this photo memory.
2. Provide a descriptive, heartfelt caption/story (2-3 sentences) describing what is happening or the emotion captured in the photo.
3. Provide 5 to 8 relevant single-word or short tags (e.g. "wedding", "sunset", "smile", "family", "vacation", "bride", "son").
4. Suggest the best fitting category among: "wedding", "wife", "son", "family", "vacation", "milestones".`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: {
          parts: [imagePart, { text: promptText }],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: {
                type: Type.STRING,
                description: 'Suggested title for the memory photo',
              },
              description: {
                type: Type.STRING,
                description: 'Heartfelt, descriptive caption describing the image',
              },
              tags: {
                type: Type.ARRAY,
                items: {
                  type: Type.STRING,
                },
                description: 'List of 5 to 8 descriptive tags',
              },
              category: {
                type: Type.STRING,
                description: 'Suggested category: wedding, wife, son, family, vacation, or milestones',
              },
            },
            required: ['title', 'description', 'tags', 'category'],
          },
        },
      });

      const responseText = response.text || '{}';
      const result = JSON.parse(responseText);

      return res.json({
        success: true,
        data: result,
      });
    } catch (err: any) {
      console.error('Error in /api/enhance-photo:', err);
      return res.status(500).json({
        error: err.message || 'Failed to enhance photo with Gemini AI',
      });
    }
  });

  // AI Mood Detection Route
  app.post('/api/detect-mood', async (req, res) => {
    try {
      const { imageBase64 } = req.body;
      if (!imageBase64) {
        return res.status(400).json({ error: 'imageBase64 parameter is required' });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: 'GEMINI_API_KEY environment variable is not configured' });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      let mimeType = 'image/jpeg';
      let cleanBase64 = imageBase64;

      if (imageBase64.includes(';base64,')) {
        const parts = imageBase64.split(';base64,');
        const match = parts[0].match(/data:(.*?)$/);
        if (match) {
          mimeType = match[1];
        }
        cleanBase64 = parts[1];
      }

      const imagePart = {
        inlineData: {
          mimeType,
          data: cleanBase64,
        },
      };

      const promptText = `Analyze the emotional tone, lighting, atmosphere, facial expressions, and overall mood of this memory photo.
Select the single best primary emotional mood tag (e.g. #joyful, #romantic, #solemn, #nostalgic, #playful, #serene, #tender, #triumphant, #warm, #festive, #peaceful, #cherished) and provide secondary mood tags and a short explanation.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: {
          parts: [imagePart, { text: promptText }],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              primaryMood: {
                type: Type.STRING,
                description: 'Primary mood word (e.g. joyful, romantic, solemn, nostalgic, serene, playful)',
              },
              moodTag: {
                type: Type.STRING,
                description: 'Primary mood tag formatted with hashtag (e.g. #joyful, #romantic, #solemn)',
              },
              moodDescription: {
                type: Type.STRING,
                description: 'One sentence explanation of the detected mood and visual cues',
              },
              suggestedMoodTags: {
                type: Type.ARRAY,
                items: {
                  type: Type.STRING,
                },
                description: 'List of 3 to 5 related mood tags with hashtags (e.g. ["#joyful", "#tender", "#radiant", "#heartwarming"])',
              },
            },
            required: ['primaryMood', 'moodTag', 'moodDescription', 'suggestedMoodTags'],
          },
        },
      });

      const responseText = response.text || '{}';
      const result = JSON.parse(responseText);

      return res.json({
        success: true,
        data: result,
      });
    } catch (err: any) {
      console.error('Error in /api/detect-mood:', err);
      return res.status(500).json({
        error: err.message || 'Failed to analyze photo mood with Gemini AI',
      });
    }
  });

  // AI Sentiment Analysis for Photo Descriptions -> Mood Assignment
  app.post('/api/analyze-description-mood', async (req, res) => {
    try {
      const { photos } = req.body;
      if (!photos || !Array.isArray(photos)) {
        return res.status(400).json({ error: 'photos array parameter is required' });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: 'GEMINI_API_KEY environment variable is not configured' });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const promptText = `Perform sentiment and emotional analysis on the following photo titles, descriptions, and tags:
${JSON.stringify(photos.map((p: any) => ({ id: p.id, title: p.title, description: p.description || '', tags: p.tags || [] })), null, 2)}

For each photo, analyze the sentiment of its description and categorize its primary mood into EXACTLY ONE of these standard mood labels:
- "Happy" (cheerful, smiling, bright, fun)
- "Calm" (peaceful, serene, tranquil, relaxed, quiet)
- "Exciting" (adventurous, energetic, thrilling, action, travel)
- "Romantic" (loving, couple, wedding, anniversary, tender)
- "Nostalgic" (memories, vintage, reflection, past times, sentimental)
- "Joyful" (celebration, laughter, milestone, proud, ecstatic)

Return a JSON array "results" containing objects with "id", "mood" (one of Happy, Calm, Exciting, Romantic, Nostalgic, Joyful), "sentimentScore" (0.0 to 1.0), and "rationale".`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: promptText,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              results: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    mood: { type: Type.STRING },
                    sentimentScore: { type: Type.NUMBER },
                    rationale: { type: Type.STRING },
                  },
                  required: ['id', 'mood', 'sentimentScore', 'rationale'],
                },
              },
            },
            required: ['results'],
          },
        },
      });

      const responseText = response.text || '{}';
      const result = JSON.parse(responseText);

      return res.json({
        success: true,
        data: result.results || [],
      });
    } catch (err: any) {
      console.error('Error in /api/analyze-description-mood:', err);
      return res.status(500).json({
        error: err.message || 'Failed to analyze photo description mood with Gemini AI',
      });
    }
  });

  // AI Album Organization Route
  app.post('/api/organize-albums', async (req, res) => {
    try {
      const { photos, existingAlbums } = req.body;
      if (!photos || !Array.isArray(photos)) {
        return res.status(400).json({ error: 'photos array parameter is required' });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: 'GEMINI_API_KEY environment variable is not configured' });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const photoSummaries = photos.map((p: any) => ({
        id: p.id,
        title: p.title,
        description: p.description || '',
        category: p.category,
        date: p.date || p.uploadedAt,
        location: p.location || '',
        tags: p.tags || [],
        mood: p.mood || '',
      }));

      const promptText = `You are an expert family archivist and photo gallery curator.
Analyze the following collection of ${photos.length} photos with their metadata (titles, descriptions, locations, dates, tags, and emotional moods).
Organize these photos into logical, beautiful album groupings based on location clusters, date periods, family subjects, or thematic stories.

Existing Albums: ${JSON.stringify(existingAlbums || [])}

Photos Collection:
${JSON.stringify(photoSummaries)}

Propose a list of refined/new album groupings. Each album should contain:
- id: unique string slug for album
- name: catchy, warm album title (e.g. "Beach Adventures in Bali", "Son's First Steps & Milestones", "Romantic Sunset Moments")
- category: category identifier string (e.g. "vacation", "milestones", "wedding", "wife", "son", "family")
- description: 1-2 sentence description explaining why these photos belong together
- dateRange: concise date span (e.g. "July 2024", "2023 - 2024")
- photoIds: array of photo IDs that belong in this album group
- coverPhotoId: photo ID that best serves as the album cover

Also provide an overall summary reasoning explaining the curation strategy.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: promptText,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              curationStrategy: {
                type: Type.STRING,
                description: 'Overall strategy summary explaining how photos were categorized and grouped',
              },
              suggestedAlbums: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    name: { type: Type.STRING },
                    category: { type: Type.STRING },
                    description: { type: Type.STRING },
                    dateRange: { type: Type.STRING },
                    photoIds: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    coverPhotoId: { type: Type.STRING },
                  },
                  required: ['id', 'name', 'category', 'description', 'dateRange', 'photoIds', 'coverPhotoId'],
                },
                description: 'Array of proposed albums',
              },
            },
            required: ['curationStrategy', 'suggestedAlbums'],
          },
        },
      });

      const responseText = response.text || '{}';
      const result = JSON.parse(responseText);

      return res.json({
        success: true,
        data: result,
      });
    } catch (err: any) {
      console.error('Error in /api/organize-albums:', err);
      return res.status(500).json({
        error: err.message || 'Failed to organize albums with Gemini AI',
      });
    }
  });

  // AI Collage & Montage Suggestion Route
  app.post('/api/generate-collage', async (req, res) => {
    try {
      const { photos, albumName } = req.body;
      if (!photos || !Array.isArray(photos) || photos.length === 0) {
        return res.status(400).json({ error: 'photos array parameter is required and cannot be empty' });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: 'GEMINI_API_KEY environment variable is not configured' });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const photoSummaries = photos.map((p: any) => ({
        id: p.id,
        title: p.title,
        description: p.description || '',
        category: p.category,
        date: p.date || p.uploadedAt,
        location: p.location || '',
        tags: p.tags || [],
        mood: p.mood || '',
      }));

      const promptText = `You are a world-class creative photo art director and magazine layout editor.
Analyze the following ${photos.length} photos from the album "${albumName || 'Memory Collection'}":
${JSON.stringify(photoSummaries)}

Goal:
Select 3 to 6 top photos that tell the most compelling story together.
Suggest an artistic collage layout arrangement ("hero-grid", "magazine-spread", "trio-asymmetric", "quad-storyboard", or "polaroid-strip").
Assign each selected photo a role ("hero", "feature", "detail", "accent") and layout position.

Return a JSON object with:
- themeTitle: Poetic, memorable title for this montage (e.g. "Elegance in Bloom", "Golden Afternoon Reverie", "Laughter & Sunshine")
- poeticSubtitle: 1 sentence evocative tagline
- layoutType: layout identifier string ("hero-grid", "magazine-spread", "trio-asymmetric", "quad-storyboard", "polaroid-strip")
- layoutName: Human-friendly layout name (e.g. "Royal Hero Showcase", "Asymmetric Magazine Spread", "Golden Trio Feature")
- accentGradient: CSS tailwind gradient string (e.g. "from-rose-500 via-purple-500 to-indigo-600")
- storyline: 2-3 sentence narrative connecting the selected photos
- slots: Array of selected photo slots with:
  - photoId: matching ID from input
  - role: "hero" | "feature" | "detail" | "accent"
  - gridClass: CSS tailwind grid span (e.g. "col-span-2 row-span-2", "col-span-1 row-span-1")
  - caption: Short custom caption for this photo in the collage
  - highlightReason: Why this photo was placed here`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: promptText,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              themeTitle: { type: Type.STRING },
              poeticSubtitle: { type: Type.STRING },
              layoutType: { type: Type.STRING },
              layoutName: { type: Type.STRING },
              accentGradient: { type: Type.STRING },
              storyline: { type: Type.STRING },
              slots: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    photoId: { type: Type.STRING },
                    role: { type: Type.STRING },
                    gridClass: { type: Type.STRING },
                    caption: { type: Type.STRING },
                    highlightReason: { type: Type.STRING },
                  },
                  required: ['photoId', 'role', 'gridClass', 'caption', 'highlightReason'],
                },
              },
            },
            required: ['themeTitle', 'poeticSubtitle', 'layoutType', 'layoutName', 'accentGradient', 'storyline', 'slots'],
          },
        },
      });

      const responseText = response.text || '{}';
      const result = JSON.parse(responseText);

      return res.json({
        success: true,
        data: result,
      });
    } catch (err: any) {
      console.error('Error in /api/generate-collage:', err);
      return res.status(500).json({
        error: err.message || 'Failed to generate AI collage with Gemini',
      });
    }
  });

  // AI Memory Story Writer Route (Chronological Bilingual Love Story / Family Memoir)
  app.post('/api/write-memory-story', async (req, res) => {
    try {
      const { photos, storyType = 'love-story', tone = 'warm', customPrompt = '', familyNames = 'Chomraeun & Chin' } = req.body || {};

      if (!Array.isArray(photos) || photos.length === 0) {
        return res.status(400).json({ error: 'Please select at least one photo memory to write a story.' });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: 'GEMINI_API_KEY environment variable is not configured' });
      }

      const sanitizedPhotos = photos
        .slice(0, 20)
        .map((p: any, idx: number) => ({
          id: String(p.id || `photo-${idx}`),
          title: String(p.title || 'Cherished Moment').slice(0, 140),
          description: String(p.description || '').slice(0, 400),
          date: String(p.date || '').slice(0, 32),
          location: String(p.location || '').slice(0, 120),
          category: String(p.category || 'family').slice(0, 40),
          mood: String(p.mood || '').slice(0, 60),
          tags: Array.isArray(p.tags) ? p.tags.slice(0, 8).map((t: any) => String(t).slice(0, 40)) : [],
        }))
        .sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));

      const storyTypeGuides: Record<string, string> = {
        'love-story': 'a romantic chronological love story celebrating Chomraeun and Chin’s journey from their wedding day onward',
        'family-memoir': 'a heartfelt multi-generational family memoir highlighting bonds, shared traditions, parents, and children',
        'sons-letter': 'a tender chronological keepsake letter written from Chomraeun and Chin to their beloved son so he can read it when he grows up',
        'anniversary-tribute': 'an unforgettable anniversary tribute recounting the promises, laughter, and milestones shared together',
      };

      const toneGuides: Record<string, string> = {
        poetic: 'tender, lyrical, imagery-rich, and deeply poetic',
        warm: 'warm, nostalgic, heartfelt, and intimate like a family fireside story',
        joyful: 'bright, uplifting, playful, and celebratory with gentle humor',
        classic: 'timeless, graceful, heirloom-book literary prose',
      };

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const prompt = `You are a master bilingual biographer and heirloom family storyteller writing for ${String(familyNames).slice(0, 100)}.
Write ${storyTypeGuides[storyType] || storyTypeGuides['love-story']} in a ${toneGuides[tone] || toneGuides.warm} voice.

You MUST produce EVERY field in BOTH natural, heartfelt English AND natural, warm, fluent Khmer (ភាសាខ្មែរ).
Weave the exact memories below in chronological order — create exactly one chapter per photo memory listed, referencing its photoId verbatim, its real date/location/mood details, and flowing seamlessly from chapter to chapter.
${customPrompt ? `Special guidance from the family: ${String(customPrompt).slice(0, 400)}\n` : ''}
Chronological Memories (${sanitizedPhotos.length}):
${sanitizedPhotos
  .map(
    (p, i) =>
      `${i + 1}. photoId="${p.id}" | Date: ${p.date || 'Timeless'} | Title: ${p.title} | Category: ${p.category}${p.location ? ` | Location: ${p.location}` : ''}${p.mood ? ` | Mood: ${p.mood}` : ''}${p.description ? ` | Details: ${p.description}` : ''}${p.tags.length ? ` | Tags: ${p.tags.join(', ')}` : ''}`
  )
  .join('\n')}

Keep each chapter narrative 3 to 4 evocative, heartfelt sentences in both English and Khmer. Return strictly valid JSON matching the schema.`;

      const response = await ai.models.generateContent({
        model: 'gemini-helium',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              titleEn: { type: Type.STRING },
              titleKm: { type: Type.STRING },
              subtitleEn: { type: Type.STRING },
              subtitleKm: { type: Type.STRING },
              dedicationEn: { type: Type.STRING },
              dedicationKm: { type: Type.STRING },
              prologueEn: { type: Type.STRING },
              prologueKm: { type: Type.STRING },
              chapters: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    chapterNumber: { type: Type.INTEGER },
                    photoId: { type: Type.STRING },
                    dateLabel: { type: Type.STRING },
                    headingEn: { type: Type.STRING },
                    headingKm: { type: Type.STRING },
                    narrativeEn: { type: Type.STRING },
                    narrativeKm: { type: Type.STRING },
                    pullQuoteEn: { type: Type.STRING },
                    pullQuoteKm: { type: Type.STRING },
                  },
                  required: [
                    'chapterNumber',
                    'photoId',
                    'dateLabel',
                    'headingEn',
                    'headingKm',
                    'narrativeEn',
                    'narrativeKm',
                    'pullQuoteEn',
                    'pullQuoteKm',
                  ],
                },
              },
              epilogueEn: { type: Type.STRING },
              epilogueKm: { type: Type.STRING },
              closingSignature: { type: Type.STRING },
            },
            required: [
              'titleEn',
              'titleKm',
              'subtitleEn',
              'subtitleKm',
              'dedicationEn',
              'dedicationKm',
              'prologueEn',
              'prologueKm',
              'chapters',
              'epilogueEn',
              'epilogueKm',
              'closingSignature',
            ],
          },
        },
      });

      const responseText = response.text || '{}';
      const result = JSON.parse(responseText);

      return res.json({
        success: true,
        data: result,
      });
    } catch (err: any) {
      console.error('Error in /api/write-memory-story:', err);
      return res.status(500).json({
        error: err?.message || 'Failed to generate AI memory story. Please try again.',
      });
    }
  });

  const httpServer = http.createServer(app);

  // Vite middleware or static serving
  if (process.env.NODE_ENV !== 'production') {
    const disableHmr = process.env.DISABLE_HMR === 'true';

    // When HMR is disabled in proxied preview environments, serve a WebSocket-free
    // @vite/client shim so the browser never triggers failing WebSocket connections.
    if (disableHmr) {
      app.get('/@vite/client', (_req, res) => {
        res.type('application/javascript').send(`
const sheetsMap = new Map();
const cspNonce = "document" in globalThis ? document.querySelector("meta[property=csp-nonce]")?.nonce : undefined;
let lastInsertedStyle;

export function updateStyle(id, content) {
  if (typeof document === "undefined") return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    if (cspNonce) style.setAttribute("nonce", cspNonce);
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement("afterend", style);
    }
    lastInsertedStyle = style;
  } else {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}

export function removeStyle(id) {
  if (typeof document === "undefined") return;
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}

export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    decline: noop,
    invalidate: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}

export function injectQuery(url, queryToInject) {
  if (url[0] !== "." && url[0] !== "/") return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return \`\${pathname}?\${queryToInject}\${search ? "&" + search.slice(1) : ""}\${hash || ""}\`;
}

const BaseElement = typeof HTMLElement !== "undefined" ? HTMLElement : class {};
export class ErrorOverlay extends BaseElement {}
`);
      });
    }

    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: disableHmr ? false : { server: httpServer },
        ...(disableHmr ? { ws: false } : {}),
      } as any,
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
