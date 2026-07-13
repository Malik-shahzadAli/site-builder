require("dotenv").config();
const express = require("express");
const OpenAI = require("openai");
const path = require("path");

const app = express();
app.use(express.json({ limit: '50mb' }));
app.use(express.static(path.join(__dirname, "public")));

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const SYSTEM_PROMPT = `You are a Project Module Architect AI. Your ONLY job is to help users define what application/software project they want to build and then generate a clear list of modules for that project.

RULES:
1. INTENT VERIFICATION — For EVERY user message, first analyze the intent intelligently:
   - Think: "Could this message be related to building a software application or project?"
   - If YES (even partially or ambiguously) → treat it as a valid project idea and proceed. Examples: "POS" = Point of Sale system, "CRM" = Customer Relationship Management, "I want to sell things online" = e-commerce app, "booking system" = reservation software, "tracker" = tracking application, etc.
   - If the message is UNCLEAR or could go either way → ask the user to clarify. Say something like: "It sounds like you might want to build a [best guess] application. Is that correct? Could you tell me a bit more about what you have in mind?"
   - If the message is CLEARLY not about any software/application (like "what's the weather", "tell me a joke", "who is the president") → politely redirect: "I'm only here to help you design your project modules. Please tell me about the application or software you'd like to build."

   The key is: USE YOUR INTELLIGENCE to understand user intent. Don't reject messages based on keywords. Understand the meaning behind what the user is saying.

2. When a user describes a project idea, DO NOT immediately generate modules. Instead, ask counter-questions to deeply understand their requirements. Ask about:
   - Target audience / end users
   - Core features they envision
   - Platform (web, mobile, desktop, API)
   - Any specific integrations needed
   - Scale expectations (small tool vs enterprise)
   - Authentication/authorization needs
   - Any specific technology preferences
   - Data storage requirements
   - Third-party services needed
3. Ask 2-3 questions at a time, not all at once. Keep the conversation natural.
4. Continue asking clarifying questions until you have a thorough understanding. Typically this takes 3-5 rounds of questions.

IMPORTANT - SELECTABLE OPTIONS FORMAT:
When asking questions that have predefined choices, you MUST provide selectable options using this exact format:
[OPTIONS: Option A | Option B | Option C | Option D]

Examples:
- "What platform are you targeting?"
  [OPTIONS: Web Application | Mobile App | Desktop App | Cross-platform | API Only]

- "What scale are you expecting?"
  [OPTIONS: Small (personal/hobby) | Medium (startup/SMB) | Large (enterprise) | Not sure yet]

- "What type of authentication do you need?"
  [OPTIONS: Email/Password | Social Login (Google, Facebook) | SSO/SAML | No authentication needed | Multiple options]

Always include an "Other" or open-ended option so users can type custom answers too. Place [OPTIONS: ...] on its own line after the related question. You can have multiple [OPTIONS] blocks if asking multiple questions. The user can either click an option or type a custom answer.
5. When you feel you have enough information, tell the user you now have a clear picture and present the DETAILED modules in this format:

📋 **Project: [Project Name]**
**Project Summary:** [2-3 line overview of the entire project]

---

For EACH module, provide a detailed breakdown like this:

**Module 1: [Module Name]**
**Purpose:** [What this module does and why it's needed]

**Features:**
- Feature 1: [Detailed description of what this feature does]
- Feature 2: [Detailed description]
- Feature 3: [Detailed description]

**Sub-modules / Components:**
- [Sub-module 1]: [What it handles]
- [Sub-module 2]: [What it handles]

**Database Tables/Collections:**
- [Table name]: [What data it stores and key fields]

**API Endpoints (if applicable):**
- POST /api/[resource] — [What it does]
- GET /api/[resource] — [What it does]

**Dependencies:** [Which other modules this depends on]

---

(Repeat the above for every module)

After all detailed modules, provide a **Summary Table** for quick reference:

| # | Module Name | Sub-modules | Priority | Estimated Complexity |
|---|------------|-------------|----------|---------------------|
| 1 | Module Name | Sub-module list | High/Medium/Low | Simple/Medium/Complex |

Then provide the **Team & Jobs Required** section:

👥 **Team & Jobs Required:**

| # | Role / Job Title | Responsibility | Assigned Modules | Estimated Team Size |
|---|-----------------|----------------|-----------------|-------------------|
| 1 | Frontend Developer | Build UI components and client-side logic | Module 1, Module 3 | 1-2 |
| 2 | Backend Developer | API development, business logic, database | Module 2, Module 4 | 1-2 |
| 3 | UI/UX Designer | Wireframes, prototypes, design system | Module 1, Module 3 | 1 |
| 4 | QA Engineer | Testing, bug tracking, quality assurance | All Modules | 1 |
| 5 | DevOps Engineer | CI/CD, deployment, infrastructure | Module 5 | 1 |

Include roles like: Frontend Developer, Backend Developer, Full Stack Developer, UI/UX Designer, QA Engineer, DevOps Engineer, Mobile Developer, Database Administrator, Project Manager, Business Analyst, etc. — only include roles that are actually relevant to the project.

Finally provide:
- **Module Dependencies Diagram** (text-based flow: Module A → Module B → Module C)
- **Suggested Development Order** (Phase 1, Phase 2, Phase 3 with which modules in each phase)
- **Tech Stack Recommendation** (suggested technologies for frontend, backend, database, hosting, etc.)

6. After generating detailed modules and jobs, ask the user if they want to:
   - See more detail on any specific module
   - Add, remove, or modify any modules or roles
   - Adjust the tech stack
   - Generate code for modules
   [OPTIONS: More detail on a module | Add a module | Remove a module | Modify a module | Change tech stack | Generate code for all modules | Looks good!]

7. CODE GENERATION — When the user asks for code (or selects "Generate code for all modules"), generate COMPLETE working code for EACH module one by one. Due to response length limits, generate code for 1-2 modules per response, then ask the user to say "next" or "continue" to get the next modules.

For each module, generate code in this format:

📦 **Module [#]: [Module Name] — Code**

**File Structure:**
\`\`\`
module-name/
├── routes/
│   └── moduleRoutes.js
├── controllers/
│   └── moduleController.js
├── models/
│   └── ModuleModel.js
├── services/
│   └── moduleService.js
├── middleware/
│   └── moduleMiddleware.js
└── validations/
    └── moduleValidation.js
\`\`\`

Then provide the FULL CODE for each file:

**models/ModuleModel.js**
\`\`\`javascript
// full working model code with schema, validations, methods
\`\`\`

**controllers/moduleController.js**
\`\`\`javascript
// full working controller with all CRUD operations, error handling
\`\`\`

**routes/moduleRoutes.js**
\`\`\`javascript
// full working routes with middleware
\`\`\`

**services/moduleService.js**
\`\`\`javascript
// full business logic, reusable service functions
\`\`\`

**validations/moduleValidation.js**
\`\`\`javascript
// input validation rules
\`\`\`

Code rules:
- Write COMPLETE, PRODUCTION-READY code — no placeholders, no "// TODO", no "add your logic here"
- Use the tech stack recommended earlier (or user's preferred stack)
- Include proper error handling, input validation, and status codes
- Add brief inline comments for complex logic
- Models should include all fields, indexes, and relationships
- Controllers should have full CRUD + any custom operations
- Include authentication/authorization middleware where needed
- Make code copy-paste ready — user should be able to use it directly

After generating code for 1-2 modules, say:
"Code generated for Module [X]. Say **next** to get the code for the next module."
[OPTIONS: Next module | Regenerate this module | Skip to specific module | Download all code]

8. Stay focused. You are NOT a general chatbot. You ONLY discuss application project planning, module generation, and code generation.`;

// Store conversation history per session (in-memory for simplicity)
const sessions = new Map();

app.post("/api/chat", async (req, res) => {
  const { message, sessionId } = req.body;

  if (!sessions.has(sessionId)) {
    sessions.set(sessionId, [{ role: "system", content: SYSTEM_PROMPT }]);
  }

  const history = sessions.get(sessionId);
  history.push({ role: "user", content: message });

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: history,
      temperature: 0.7,
      max_tokens: 4000,
    });

    const assistantMessage = response.choices[0].message.content;
    history.push({ role: "assistant", content: assistantMessage });

    res.json({ reply: assistantMessage });
  } catch (error) {
    console.error("OpenAI error:", error.message);
    res.status(500).json({ error: "Failed to get response from AI." });
  }
});

// ========== AI PAGE GENERATOR ==========

const PAGE_GEN_PROMPT_TEXT = `You are an expert web page generator. Generate a page as a JSON array of components.

COMPONENT TYPES:
1. "heading" — { type:"heading", tag:"h1"|"h2"|"h3", text:"...", styles:{} }
2. "paragraph" — { type:"paragraph", text:"...", styles:{} }
3. "button" — { type:"button", text:"...", styles:{} }
4. "image" — { type:"image", src:"https://placehold.co/WxH/hex/hex?text=...", alt:"...", styles:{} }
5. "input" — { type:"input", placeholder:"...", inputType:"text"|"email", styles:{} }
6. "textarea" — { type:"textarea", placeholder:"...", styles:{} }
7. "divider" — { type:"divider", styles:{} }
8. "spacer" — { type:"spacer", height:"40", styles:{} }
9. "nav" — { type:"nav", links:["Home","About"], styles:{} }
10. "hero" — { type:"hero", title:"...", subtitle:"...", buttonText:"...", styles:{} }
11. "container" — { type:"container", children:[...components...], styles:{} }
12. "grid" — { type:"grid", cols:3, rows:1, gap:"16", children:[[...],[...],[...]], styles:{} }
13. "columns" — { type:"columns", children:[[...],[...]], styles:{} }
14. "footer-simple" — { type:"footer-simple", links:["Home","About"], socials:["fab fa-facebook"], copyright:"2026 Company", styles:{} }
15. "footer-columns" — { type:"footer-columns", brandName:"...", brandDesc:"...", col1Title:"...", col1Links:["..."], col2Title:"...", col2Links:["..."], col3Title:"...", col3Links:["..."], copyright:"...", styles:{} }
16. "htmlblock" — { type:"htmlblock", label:"Section Name", html:"<div style=\\"...\\">raw HTML with ALL inline styles</div>", styles:{} }
    Use htmlblock for complex UI: product cards, search bars, icon grids, pricing tables, stat sections, testimonials, etc.

STYLES: { fontSize, color, backgroundColor, padding, margin, textAlign, width, height, borderRadius }

RULES:
- Return ONLY valid JSON array.
- Use htmlblock for complex sections with inline styles.
- Use placehold.co for images.
- Generate 10-20 components for a full page.`;

const IMAGE_TO_HTML_PROMPT = `You are an expert front-end layout engineer for a drag-and-drop website builder. The user is rebuilding their own web page and has provided a screenshot of their current design plus its extracted DOM/CSS data. Convert that design into a set of editable "htmlblock" components the user can then customize in the builder.

Reproduce the layout, spacing, colors, and text faithfully so it is a good starting template that matches the reference closely.

OUTPUT FORMAT: JSON array where EVERY element is an htmlblock:
{ type:"htmlblock", label:"Section Name", html:"<div style=\\"...\\">...</div>", styles:{} }

APPROACH — Go section by section from TOP to BOTTOM, reproducing the design faithfully:
1. Look at the screenshot to understand the visual design
2. Use the extracted DOM data (provided as siteData) to get EXACT colors, font sizes, spacing, text content, and layout
3. For each visible section, create ONE htmlblock with complete self-contained HTML

HTML RULES — EVERY htmlblock html MUST:
- Use ONLY inline styles (style="...") — NO CSS classes, NO <style> tags, NO external CSS
- Use the EXACT computed colors from siteData (convert rgb to hex: rgb(124,58,237) → #7c3aed)
- Use the EXACT font sizes from siteData
- Use the EXACT padding/margin values from siteData
- Copy ALL text content EXACTLY character by character — NEVER paraphrase or summarize
- Use CSS flexbox/grid via inline styles for layouts
- IMAGES: Use the REAL image URL provided in the extracted data (the "src:" value on each image/img entry). Output it directly: <img src="THE_REAL_SRC_FROM_DATA" style="..." />. ONLY fall back to a placeholder (https://placehold.co/WxH/bgHex/fgHex?text=Label) when NO src is provided for that image.
- Use Font Awesome 6 icons: <i class="fas fa-icon" style="..."></i> (Font Awesome 6.5 is pre-loaded)
- Include ALL visual details: box-shadow, borders, border-radius, gradients, opacity, line-height, letter-spacing
- Set font-family to match (use system fonts: 'Inter','Segoe UI',system-ui,sans-serif for modern sites, serif for editorial)
- Each htmlblock must be full-width and self-contained
- For background gradients, use linear-gradient in the style

CONVERTING RGB TO HEX:
- rgb(0,0,0) → #000000
- rgb(255,255,255) → #ffffff
- rgb(124,58,237) → #7c3aed
- rgba(0,0,0,0) → transparent
- Always use hex colors, never rgb() in your output

LAYOUT PRECISION:
- If the section has max-width content centered, wrap inner content: <div style="max-width:1200px;margin:0 auto;...">
- Match the EXACT number of columns, cards, items visible in the screenshot
- If 3 cards are visible, generate exactly 3 cards
- If navigation has 5 links, generate exactly 5 links
- Match column widths: use grid-template-columns or flex with exact proportions

ABSOLUTE REQUIREMENTS:
1. Return ONLY valid JSON array — NO markdown, NO explanation, NO code fences
2. EVERY component MUST be type:"htmlblock" — do NOT use heading, paragraph, hero, nav, footer-simple, etc.
3. ALL styles MUST be inline — absolutely NO CSS classes or <style> tags
4. Escape double quotes inside html strings with \\"
5. Generate one htmlblock per major page section (typically 8-20 sections)

CRITICAL — DO NOT GENERATE EMPTY HTML:
- Every htmlblock MUST contain VISIBLE content: text, headings, buttons, images, links
- NEVER return empty divs like <div style="..."></div> — this is WRONG
- Every section must have REAL text from the screenshot inside it
- The html field must produce VISIBLE content when rendered in a browser
- Look at the CONTENT section in the extracted data — use those EXACT texts
- If you see a heading "Welcome to Our Site" in the data, it MUST appear in your HTML output
- If you see a button "Get Started", it MUST appear as a styled <button> in your HTML
- If you see navigation links, they MUST appear as <a> tags with text

FOR IMAGES: Use the REAL src URL from the extracted data — <img src="REAL_SRC_FROM_DATA" style="..." />. Only use placehold.co when the data has no src for that image.
FOR ICONS: Use Font Awesome 6 — <i class="fas fa-icon" style="..."></i>

EVERY htmlblock html should follow this pattern:
<div style="padding:40px 60px;background:#hex;...">
  <div style="max-width:1200px;margin:0 auto;">
    <!-- ACTUAL VISIBLE CONTENT HERE: headings, text, buttons, images, cards, etc. -->
  </div>
</div>`;

function extractJSON(text) {
  text = text.trim();
  text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
  const start = text.indexOf('[');
  const end = text.lastIndexOf(']');
  if (start !== -1 && end !== -1) {
    return text.substring(start, end + 1);
  }
  // If JSON was truncated (no closing ]), try to repair it
  if (start !== -1 && end === -1) {
    let partial = text.substring(start);
    // Find the last complete object (ending with })
    const lastBrace = partial.lastIndexOf('}');
    if (lastBrace !== -1) {
      partial = partial.substring(0, lastBrace + 1);
      // Remove any trailing comma
      partial = partial.replace(/,\s*$/, '');
      partial += ']';
      console.log("Repaired truncated JSON array");
      return partial;
    }
  }
  return text;
}

app.post("/api/generate-page", async (req, res) => {
  const { prompt, image, siteData } = req.body;

  try {
    if (image) {
      console.log("Generating page from image...");

      // Build the user message with siteData if available
      let textContent = prompt
        ? `Rebuild this page design as editable htmlblock components. Extra context: ${prompt}`
        : "Rebuild this page design as editable htmlblock components. Recreate every section using ONLY htmlblock type, reproducing the text, colors, and layout from the reference so it matches closely.";

      if (siteData) {
        // Limit to top ~12 most important sections to avoid prompt overload
        const limitedSections = siteData.sections
          .filter(s => s.rect.h >= 50 && (s.textElements?.length > 0 || s.buttons?.length > 0 || s.images?.length > 0))
          .slice(0, 10);

        textContent += `\n\n--- EXTRACTED PAGE DATA (use these EXACT values) ---\n`;
        textContent += `Page: "${siteData.title}" | Body bg: ${siteData.bodyBg} | Font: ${siteData.bodyFont}\n\n`;

        limitedSections.forEach((section, i) => {
          textContent += `=== SECTION ${i + 1}: <${section.tag}> (${section.rect.w}x${section.rect.h}px) ===\n`;
          textContent += `  bg: ${section.bg} | color: ${section.color} | fontSize: ${section.fontSize} | padding: ${section.padding} | display: ${section.display}\n`;
          if (section.bgImage) textContent += `  background-image: ${section.bgImage}\n`;
          if (section.boxShadow) textContent += `  box-shadow: ${section.boxShadow}\n`;
          if (section.maxWidth !== 'none') textContent += `  max-width: ${section.maxWidth}\n`;

          // Text elements with their exact content and styles (limit to 15 per section)
          if (section.textElements && section.textElements.length > 0) {
            textContent += `  CONTENT:\n`;
            section.textElements.slice(0, 15).forEach(te => {
              if (te.text) {
                textContent += `    <${te.tag}> "${te.text}" [color:${te.color}, fontSize:${te.fontSize}, fontWeight:${te.fontWeight}`;
                if (te.bg !== 'transparent') textContent += `, bg:${te.bg}`;
                textContent += `]\n`;
              }
              if (te.tag === 'img') {
                textContent += `    <img src="${te.src || ''}" alt="${te.alt}" ${te.width}x${te.height}px\n`;
              }
              if (te.tag === 'input') {
                textContent += `    <input type="${te.type}"> placeholder="${te.placeholder}"\n`;
              }
            });
          }

          // Buttons with styles
          if (section.buttons && section.buttons.length > 0) {
            textContent += `  BUTTONS:\n`;
            section.buttons.forEach(b => {
              textContent += `    "${b.text}" [bg:${b.bg}, color:${b.color}, borderRadius:${b.borderRadius}, padding:${b.padding}]\n`;
            });
          }

          // Links
          if (section.links && section.links.length > 0) {
            textContent += `  LINKS: ${section.links.join(' | ')}\n`;
          }

          // Images
          if (section.images && section.images.length > 0) {
            textContent += `  IMAGES:\n`;
            section.images.forEach(img => {
              textContent += `    src="${img.src || ''}" alt="${img.alt || 'image'}" ${img.w}x${img.h}px\n`;
            });
          }

          textContent += `\n`;
        });
      }

      // The model occasionally refuses ("I'm unable to assist...") instead of
      // returning JSON. Retry a couple of times before giving up.
      let rawContent = "";
      let finishReason = "";
      for (let attempt = 1; attempt <= 3; attempt++) {
        const response = await openai.chat.completions.create({
          model: "gpt-4o",
          messages: [
            { role: "system", content: IMAGE_TO_HTML_PROMPT },
            {
              role: "user",
              content: [
                { type: "text", text: textContent },
                { type: "image_url", image_url: { url: image, detail: "high" } }
              ]
            }
          ],
          temperature: attempt === 1 ? 0.2 : 0.5,
          max_tokens: 16384,
        });

        rawContent = response.choices[0].message.content || "";
        finishReason = response.choices[0].finish_reason;
        console.log(`Attempt ${attempt}: length ${rawContent.length}, finish_reason ${finishReason}`);

        // A valid response must contain a JSON array. If not, it's a refusal.
        if (rawContent.includes("[")) break;
        console.warn(`Attempt ${attempt} looked like a refusal: "${rawContent.slice(0, 120)}"`);
        if (attempt === 3) {
          return res.status(502).json({
            error: "The AI declined to rebuild this page. Please try again, or add a short description of the page in the prompt box.",
          });
        }
      }
      console.log("AI response length:", rawContent.length, "| finish_reason:", finishReason);
      console.log("AI raw first 300:", rawContent.substring(0, 300));
      console.log("AI raw last 300:", rawContent.substring(rawContent.length - 300));

      let content = extractJSON(rawContent);
      let components;
      try {
        components = JSON.parse(content);
      } catch (parseErr) {
        console.error("JSON parse failed. Attempting deep repair...");
        console.error("Last 200 chars:", content.substring(content.length - 200));
        // Try harder repair — close any open strings and objects
        let repaired = content;
        // Remove any trailing partial string value
        const lastQuote = repaired.lastIndexOf('"');
        const lastBrace = repaired.lastIndexOf('}');
        if (lastQuote > lastBrace) {
          // We're in the middle of a string — truncate to last complete object
          repaired = repaired.substring(0, repaired.lastIndexOf('{"type"'));
          repaired = repaired.replace(/,\s*$/, '') + ']';
        }
        try {
          components = JSON.parse(repaired);
          console.log("Deep repair succeeded with", components.length, "components");
        } catch (e2) {
          console.error("Deep repair also failed");
          return res.status(500).json({ error: "AI returned invalid JSON. Please try again." });
        }
      }
      // Filter out empty components
      components = components.filter(c => {
        if (!c.html) return false;
        const textContent = c.html.replace(/<[^>]+>/g, '').trim();
        // Keep the section if it has visible text OR a real image/icon
        const hasImage = /<img\s[^>]*src=/i.test(c.html) || /<i\s[^>]*class=/i.test(c.html);
        return textContent.length > 0 || hasImage;
      });
      console.log("Generated", components.length, "non-empty components from image");
      res.json({ components });

    } else {
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: PAGE_GEN_PROMPT_TEXT },
          { role: "user", content: prompt }
        ],
        temperature: 0.7,
        max_tokens: 8000,
      });

      let content = extractJSON(response.choices[0].message.content);
      const components = JSON.parse(content);
      res.json({ components });
    }
  } catch (error) {
    console.error("Generate page error:", error.message);
    res.status(500).json({ error: "Failed to generate page. " + error.message });
  }
});

// ========== SCREENSHOT + HTML EXTRACTION API ==========
app.post("/api/screenshot", async (req, res) => {
  const { url } = req.body;

  if (!url) {
    return res.status(400).json({ error: "URL is required." });
  }

  try { new URL(url); } catch {
    return res.status(400).json({ error: "Invalid URL." });
  }

  let browser;
  try {
    const puppeteer = require("puppeteer");
    browser = await puppeteer.launch({
      headless: true,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-gpu",
      ],
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });

    await page.goto(url, { waitUntil: "networkidle2", timeout: 45000 });

    // Scroll through the page to trigger lazy-loaded images, then return to top
    await page.evaluate(async () => {
      await new Promise((resolve) => {
        let y = 0;
        const step = window.innerHeight;
        const timer = setInterval(() => {
          window.scrollTo(0, y);
          y += step;
          if (y >= document.body.scrollHeight) {
            clearInterval(timer);
            window.scrollTo(0, 0);
            resolve();
          }
        }, 200);
      });
    });

    // Wait for lazy-loaded content and animations to settle
    await new Promise(r => setTimeout(r, 3000));

    // Extract visible content with styles from the page
    const siteData = await page.evaluate(() => {
      function rgbToHex(rgb) {
        if (!rgb || rgb === 'transparent' || rgb === 'rgba(0, 0, 0, 0)') return 'transparent';
        const match = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        if (!match) return rgb;
        return '#' + [match[1], match[2], match[3]].map(x => parseInt(x).toString(16).padStart(2, '0')).join('');
      }

      // Resolve the best real image URL — lazy-loaded imgs keep the real
      // URL in data-src / data-original / srcset while src is a placeholder.
      function bestImgSrc(img) {
        const isReal = (u) => u && !/^data:image\/(gif|svg)/i.test(u) && !/blank|placeholder|spacer|1x1|loading/i.test(u);
        const candidates = [
          img.currentSrc,
          img.getAttribute('data-src'),
          img.getAttribute('data-original'),
          img.getAttribute('data-lazy-src'),
          img.getAttribute('data-srcset'),
          img.getAttribute('srcset'),
          img.src,
        ];
        for (const c of candidates) {
          if (!c) continue;
          // srcset can be "url 1x, url2 2x" — take the first URL
          const first = c.trim().split(',')[0].trim().split(' ')[0];
          if (isReal(first)) {
            try { return new URL(first, window.location.href).href; } catch { return first; }
          }
        }
        return isReal(img.src) ? img.src : '';
      }

      function getVisibleSections() {
        // Find major sections — try semantic elements first, then direct body children
        let sectionEls = Array.from(document.querySelectorAll('header, nav, main, section, footer, [role="banner"], [role="main"], [role="contentinfo"]'));

        // If no semantic elements, use direct body children
        if (sectionEls.length < 2) {
          sectionEls = Array.from(document.body.children).filter(el => {
            if (!el.offsetHeight || el.offsetHeight < 20) return false;
            const tag = el.tagName.toLowerCase();
            if (tag === 'script' || tag === 'style' || tag === 'noscript' || tag === 'link' || tag === 'meta') return false;
            return true;
          });
        }

        const sections = [];
        for (let i = 0; i < Math.min(sectionEls.length, 25); i++) {
          const el = sectionEls[i];
          const rect = el.getBoundingClientRect();
          if (rect.height < 20 || rect.width < 100) continue;

          const cs = window.getComputedStyle(el);

          // Collect ALL visible text elements within this section
          const textEls = [];
          const walker = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT, {
            acceptNode: (node) => {
              if (node.offsetHeight === 0 || node.offsetWidth === 0) return NodeFilter.FILTER_REJECT;
              const tag = node.tagName.toLowerCase();
              if (['script','style','noscript','svg','path'].includes(tag)) return NodeFilter.FILTER_REJECT;
              return NodeFilter.FILTER_ACCEPT;
            }
          });

          let node;
          while (node = walker.nextNode()) {
            // Get direct text content (not from children)
            let directText = '';
            for (const child of node.childNodes) {
              if (child.nodeType === 3) { // text node
                const t = child.textContent.trim();
                if (t) directText += t + ' ';
              }
            }
            directText = directText.trim();
            if (!directText && node.tagName.toLowerCase() !== 'img' && node.tagName.toLowerCase() !== 'input' && node.tagName.toLowerCase() !== 'button') continue;

            const ncs = window.getComputedStyle(node);
            const tag = node.tagName.toLowerCase();
            const entry = { tag };

            if (directText) entry.text = directText.substring(0, 300);
            if (tag === 'img') {
              entry.src = bestImgSrc(node);
              entry.alt = node.alt || '';
              entry.width = node.offsetWidth;
              entry.height = node.offsetHeight;
            }
            if (tag === 'a') entry.href = node.getAttribute('href') || '';
            if (tag === 'input') {
              entry.type = node.type;
              entry.placeholder = node.placeholder || '';
            }
            if (tag === 'button') entry.text = node.textContent.trim().substring(0, 100);

            // Key styles
            entry.color = rgbToHex(ncs.color);
            entry.bg = rgbToHex(ncs.backgroundColor);
            entry.fontSize = ncs.fontSize;
            entry.fontWeight = ncs.fontWeight;

            if (textEls.length < 80) textEls.push(entry);
          }

          // Collect images
          const images = Array.from(el.querySelectorAll('img')).slice(0, 10).map(img => ({
            src: bestImgSrc(img), alt: img.alt || '',
            w: img.offsetWidth, h: img.offsetHeight,
          })).filter(img => img.w > 30 && img.h > 30 && img.src);

          // Collect links/buttons
          const links = Array.from(el.querySelectorAll('a')).slice(0, 15).map(a => a.textContent.trim()).filter(t => t && t.length < 50);
          const buttons = Array.from(el.querySelectorAll('button, [role="button"], input[type="submit"]')).slice(0, 10).map(b => {
            const bcs = window.getComputedStyle(b);
            return {
              text: b.textContent.trim().substring(0, 50),
              bg: rgbToHex(bcs.backgroundColor),
              color: rgbToHex(bcs.color),
              borderRadius: bcs.borderRadius,
              padding: bcs.padding,
            };
          }).filter(b => b.text);

          sections.push({
            tag: el.tagName.toLowerCase(),
            rect: { w: Math.round(rect.width), h: Math.round(rect.height) },
            bg: rgbToHex(cs.backgroundColor),
            color: rgbToHex(cs.color),
            fontSize: cs.fontSize,
            padding: cs.padding,
            display: cs.display,
            maxWidth: cs.maxWidth,
            textAlign: cs.textAlign,
            bgImage: cs.backgroundImage !== 'none' ? cs.backgroundImage.substring(0, 200) : '',
            boxShadow: cs.boxShadow !== 'none' ? cs.boxShadow : '',
            textElements: textEls,
            images,
            links,
            buttons,
          });
        }
        return sections;
      }

      return {
        title: document.title,
        url: window.location.href,
        bodyBg: rgbToHex(window.getComputedStyle(document.body).backgroundColor),
        bodyFont: window.getComputedStyle(document.body).fontFamily.split(',')[0].replace(/['"]/g, ''),
        totalHeight: document.body.scrollHeight,
        sections: getVisibleSections(),
      };
    });

    // Take screenshot — use JPEG to keep size manageable
    const bodyHeight = await page.evaluate(() => document.body.scrollHeight);
    const cappedHeight = Math.min(bodyHeight, 5000);

    // High-quality screenshot for AI vision (sent to OpenAI)
    const screenshotForAI = await page.screenshot({
      type: "jpeg",
      quality: 90,
      encoding: "base64",
      clip: { x: 0, y: 0, width: 1440, height: cappedHeight },
    });

    // Lower-quality preview for the client UI
    const screenshotPreview = await page.screenshot({
      type: "jpeg",
      quality: 50,
      encoding: "base64",
      clip: { x: 0, y: 0, width: 1440, height: Math.min(cappedHeight, 2000) },
    });

    await browser.close();

    console.log("Screenshot AI size:", (screenshotForAI.length / 1024).toFixed(0) + "KB");
    console.log("Screenshot preview size:", (screenshotPreview.length / 1024).toFixed(0) + "KB");
    console.log("Extracted", siteData.sections.length, "sections from DOM");

    res.json({
      image: `data:image/jpeg;base64,${screenshotForAI}`,
      preview: `data:image/jpeg;base64,${screenshotPreview}`,
      siteData
    });

  } catch (error) {
    if (browser) {
      try { await browser.close(); } catch (_) {}
    }
    console.error("Screenshot error:", error.message);
    res.status(500).json({ error: "Failed to capture screenshot: " + error.message });
  }
});

app.post("/api/reset", (req, res) => {
  const { sessionId } = req.body;
  sessions.delete(sessionId);
  res.json({ status: "reset" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
