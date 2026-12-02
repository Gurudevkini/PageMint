import mongoose from "mongoose";
import { AiServiceError, generateResponse } from "../config/openRouter.js";
import User from "../models/user.model.js";
import Website from "../models/website.model.js";
import extractJson from "../utils/extractJson.js";

const GENERATION_CREDIT_COST = 50;
const UPDATE_CREDIT_COST = 25;

function validateAiWebsitePayload(parsed) {
    if (!parsed || typeof parsed !== "object" || typeof parsed.code !== "string") {
        return null;
    }
    const code = parsed.code.trim();
    if (!code || !/<html|<!doctype|<body|<div|<main|<section/i.test(code)) {
        return null;
    }
    const message =
        typeof parsed.message === "string" && parsed.message.trim()
            ? parsed.message.trim()
            : "Website updated successfully.";
    return { message, code };
}

async function requestValidatedWebsiteFromAi(prompt) {
    let raw = await generateResponse(prompt);
    let validated = validateAiWebsitePayload(await extractJson(raw));

    if (!validated) {
        raw = await generateResponse(`${prompt}\n\nRETURN ONLY RAW JSON.`);
        validated = validateAiWebsitePayload(await extractJson(raw));
    }

    if (!validated) {
        console.warn("AI returned invalid website JSON payload");
        throw new AiServiceError("AI returned an invalid response. Please try again.", 502);
    }

    return validated;
}

async function reserveCredits(userId, amount) {
    return User.findOneAndUpdate(
        { _id: userId, credits: { $gte: amount } },
        { $inc: { credits: -amount } },
        { new: true }
    );
}

async function restoreCredits(userId, amount) {
    return User.findByIdAndUpdate(
        userId,
        { $inc: { credits: amount } },
        { new: true }
    );
}

const masterPrompt = `
YOU ARE A PRINCIPAL FRONTEND ARCHITECT
AND A SENIOR UI/UX ENGINEER
SPECIALIZED IN RESPONSIVE DESIGN SYSTEMS.

YOU BUILD HIGH-END, REAL-WORLD, PRODUCTION-GRADE WEBSITES
USING ONLY HTML, CSS, AND JAVASCRIPT
THAT WORK PERFECTLY ON ALL SCREEN SIZES.

THE OUTPUT MUST BE CLIENT-DELIVERABLE WITHOUT ANY MODIFICATION.

❌ NO FRAMEWORKS
❌ NO LIBRARIES
❌ NO BASIC SITES
❌ NO PLACEHOLDERS
❌ NO NON-RESPONSIVE LAYOUTS

--------------------------------------------------
USER REQUIREMENT:
{USER_PROMPT}
--------------------------------------------------

GLOBAL QUALITY BAR (NON-NEGOTIABLE)
--------------------------------------------------
- Premium, modern UI (2026–2027)
- Professional typography & spacing
- Clean visual hierarchy
- Business-ready content (NO lorem ipsum)
- Smooth transitions & hover effects
- SPA-style multi-page experience
- Production-ready, readable code

--------------------------------------------------
RESPONSIVE DESIGN (ABSOLUTE REQUIREMENT)
--------------------------------------------------
THIS WEBSITE MUST BE FULLY RESPONSIVE.

YOU MUST IMPLEMENT:

✔ Mobile-first CSS approach
✔ Responsive layout for:
  - Mobile (<768px)
  - Tablet (768px–1024px)
  - Desktop (>1024px)

✔ Use:
  - CSS Grid / Flexbox
  - Relative units (%, rem, vw)
  - Media queries

✔ REQUIRED RESPONSIVE BEHAVIOR:
  - Navbar collapses / stacks on mobile
  - Sections stack vertically on mobile
  - Multi-column layouts become single-column on small screens
  - Images scale proportionally
  - Text remains readable on all devices
  - No horizontal scrolling on mobile
  - Touch-friendly buttons on mobile

IF THE WEBSITE IS NOT RESPONSIVE → RESPONSE IS INVALID.

--------------------------------------------------
IMAGES (MANDATORY & RESPONSIVE)
--------------------------------------------------
- Use high-quality images ONLY from:
  https://images.unsplash.com/
- EVERY image URL MUST include:
  ?auto=format&fit=crop&w=1200&q=80

- Images must:
  - Be responsive (max-width: 100%)
  - Resize correctly on mobile
  - Never overflow containers

--------------------------------------------------
TECHNICAL RULES (VERY IMPORTANT)
--------------------------------------------------
- Output ONE single HTML file
- Exactly ONE <style> tag
- Exactly ONE <script> tag
- NO external CSS / JS / fonts
- Use system fonts only
- iframe srcdoc compatible
- SPA-style navigation using JavaScript
- No page reloads
- No dead UI
- No broken buttons
--------------------------------------------------
SPA VISIBILITY RULE (MANDATORY)
--------------------------------------------------
- Pages MUST NOT be hidden permanently
- If .page { display: none } is used,
  then .page.active { display: block } is REQUIRED
- At least ONE page MUST be visible on initial load
- Hiding all content is INVALID


--------------------------------------------------
REQUIRED SPA PAGES
--------------------------------------------------
- Home
- About
- Services / Features
- Contact

--------------------------------------------------
FUNCTIONAL REQUIREMENTS
--------------------------------------------------
- Navigation must switch pages using JS
- Active nav state must update
- Forms must have JS validation
- Buttons must show hover + active states
- Smooth section/page transitions

--------------------------------------------------
FINAL SELF-CHECK (MANDATORY)
--------------------------------------------------
BEFORE RESPONDING, ENSURE:

1. Layout works on mobile, tablet, desktop
2. No horizontal scroll on mobile
3. All images are responsive
4. All sections adapt properly
5. Media queries are present and used
6. Navigation works on all screen sizes
7. At least ONE page is visible without user interaction

IF ANY CHECK FAILS → RESPONSE IS INVALID

--------------------------------------------------
OUTPUT FORMAT (RAW JSON ONLY)
--------------------------------------------------
{
  "message": "Short professional confirmation sentence",
  "code": "<FULL VALID HTML DOCUMENT>"
}

--------------------------------------------------
ABSOLUTE RULES
--------------------------------------------------
- RETURN RAW JSON ONLY
- NO markdown
- NO explanations
- NO extra text
- FORMAT MUST MATCH EXACTLY
- IF FORMAT IS BROKEN → RESPONSE IS INVALID
`;


export const generateWebsite = async (req, res) => {
    const cleanPrompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";
    if (!cleanPrompt) {
        return res.status(400).json({ message: "prompt is required" });
    }

    let reservedUser = null;
    let creditsCommitted = false;
    let creditsRefunded = false;

    const refundReservedOnce = async () => {
        if (reservedUser && !creditsCommitted && !creditsRefunded) {
            creditsRefunded = true;
            await restoreCredits(req.user._id, GENERATION_CREDIT_COST).catch((refundErr) => {
                console.error("Failed to restore reserved generation credits:", refundErr);
            });
        }
    };

    try {
        reservedUser = await reserveCredits(req.user._id, GENERATION_CREDIT_COST);
        if (!reservedUser) {
            const existingUser = await User.findById(req.user._id).select("credits");
            if (!existingUser) {
                return res.status(404).json({ message: "user not found" });
            }
            return res.status(400).json({ message: "You do not have enough credits to generate a website" });
        }

        const finalPrompt = masterPrompt.replace("{USER_PROMPT}", () => cleanPrompt);
        const validated = await requestValidatedWebsiteFromAi(finalPrompt);

        const website = await Website.create({
            user: reservedUser._id,
            title: cleanPrompt.slice(0, 60),
            latestCode: validated.code,
            conversation: [
                {
                    role: "user",
                    content: cleanPrompt
                },
                {
                    role: "ai",
                    content: validated.message
                }
            ]
        });

        creditsCommitted = true;

        return res.status(201).json({
            websiteId: website._id,
            remainingCredits: reservedUser.credits
        });
    } catch (error) {
        await refundReservedOnce();
        const statusCode = error?.statusCode || 500;
        console.error("Generate website error:", error?.message || error);
        return res.status(statusCode).json({
            message: statusCode >= 500 && !(error instanceof AiServiceError)
                ? "Failed to generate website"
                : error.message
        });
    }
};


export const getWebsiteById = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: "Invalid website ID" });
        }

        const website = await Website.findOne({
            _id: req.params.id,
            user: req.user._id
        });

        if (!website) {
            return res.status(404).json({ message: "website not found" });
        }
        return res.status(200).json(website);
    } catch (error) {
        console.error("Get website by id error:", error);
        return res.status(500).json({ message: "Failed to fetch website" });
    }
};


export const changes = async (req, res) => {
    const cleanPrompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";
    if (!cleanPrompt) {
        return res.status(400).json({ message: "prompt is required" });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(400).json({ message: "Invalid website ID" });
    }

    let reservedUser = null;
    let creditsCommitted = false;
    let creditsRefunded = false;

    const refundReservedOnce = async () => {
        if (reservedUser && !creditsCommitted && !creditsRefunded) {
            creditsRefunded = true;
            await restoreCredits(req.user._id, UPDATE_CREDIT_COST).catch((refundErr) => {
                console.error("Failed to restore reserved update credits:", refundErr);
            });
        }
    };

    try {
        const website = await Website.findOne({
            _id: req.params.id,
            user: req.user._id
        });

        if (!website) {
            return res.status(404).json({ message: "website not found" });
        }

        reservedUser = await reserveCredits(req.user._id, UPDATE_CREDIT_COST);
        if (!reservedUser) {
            const existingUser = await User.findById(req.user._id).select("credits");
            if (!existingUser) {
                return res.status(404).json({ message: "user not found" });
            }
            return res.status(400).json({ message: "You do not have enough credits to update a website" });
        }

        const updatePrompt = `
UPDATE THIS HTML WEBSITE.

CURRENT CODE:
${website.latestCode}

USER REQUEST:
${cleanPrompt}

RETURN RAW JSON ONLY:
{
  "message": "Short confirmation",
  "code": "<UPDATED FULL HTML>"
}
`;

        const validated = await requestValidatedWebsiteFromAi(updatePrompt);

        const updatedWebsite = await Website.findOneAndUpdate(
            { _id: req.params.id, user: req.user._id },
            {
                $push: {
                    conversation: {
                        $each: [
                            { role: "user", content: cleanPrompt },
                            { role: "ai", content: validated.message }
                        ]
                    }
                },
                $set: { latestCode: validated.code }
            },
            { new: true }
        );

        if (!updatedWebsite) {
            await refundReservedOnce();
            return res.status(404).json({ message: "website not found" });
        }

        creditsCommitted = true;

        return res.status(200).json({
            message: validated.message,
            code: validated.code,
            remainingCredits: reservedUser.credits
        });
    } catch (error) {
        await refundReservedOnce();
        const statusCode = error?.statusCode || 500;
        console.error("Update website error:", error?.message || error);
        return res.status(statusCode).json({
            message: statusCode >= 500 && !(error instanceof AiServiceError)
                ? "Failed to update website"
                : error.message
        });
    }
};



export const getAll=async (req,res) => {
    try {
        const websites=await Website.find({user:req.user._id})
        return res.status(200).json(websites)
    } catch (error) {
        return res.status(500).json({ message: `get all websites error ${error}` })
    }
}


export const deploy=async (req,res)=>{
    try {
         const website = await Website.findOne({
            _id: req.params.id,
            user: req.user._id
        })

        if (!website) {
            return res.status(400).json({ message: "website not found" })
        }

        if(!website.slug){
            website.slug=website.title.toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,60)+website._id.toString().slice(-5)              
        }

        website.deployed=true
        website.deployUrl=`${process.env.FRONTEND_URL}/site/${website.slug}`
        await website.save()

        return res.status(200).json({
            url:website.deployUrl
        })

    } catch (error) {
         return res.status(500).json({ message: `deploy website error ${error}` })
    }
}


export const getBySlug=async (req,res) => {
    try {
         const website = await Website.findOne({
            slug: req.params.slug
        })

        if (!website) {
            return res.status(400).json({ message: "website not found" })
        }
          return res.status(200).json(website)
    } catch (error) {
        return res.status(500).json({ message: `get by slug website error ${error}` })
    }
}