# Avacasa AI Video Brand Rulebook
### Version 2.0 — March 2026

> This document is the single source of truth for all AI-generated video content produced by or for Avacasa. Every team member, tool, and automated pipeline must comply with these rules without exception.

---

## 1. AI-Specific Foundation

### 1.1 Purpose of This Guide
This rulebook acts as an **extension of the Avacasa brand guidelines**, tailored exclusively for AI video generation via the BytePlus Seedance and Seedream APIs. It governs prompting strategy, visual output standards, and quality assurance processes.

### 1.2 On-Brand vs. Off-Brand Examples

#### ✅ ON-BRAND (Approved)
| Attribute | Standard |
|---|---|
| Camera Movement | Slow dolly forward through a villa entrance, ~2-3 seconds of travel |
| Scene Fidelity | Every wall, window, plant, and tile matches the source photo exactly |
| Audio | Gentle ambient breeze, faint birdsong, soft room tone |
| Lighting | Unchanged from source — no artificial brightening or color grading |
| Duration | 5 seconds, single continuous shot |

#### ❌ OFF-BRAND (Rejected)
| Violation | Why It Fails |
|---|---|
| AI added furniture that wasn't in the photo | Hallucination — breaks trust with the buyer |
| Fast camera zoom with lens flare | Feels like a stock video, not a real property walkthrough |
| Background music or cinematic soundtrack | Distracts from the authentic property experience |
| Colors shifted warmer/cooler than source | Misrepresents the actual property lighting |
| Walls or floors morph/warp during movement | Destroys the illusion of a real camera |
| Dealer logo/watermark visible in output | Normalization engine was not used — unprofessional |

### 1.3 Master Templates & Baseline Prompts

All Avacasa videos are generated from **one approved master prompt**. No team member may modify, shorten, or override this prompt without written approval:

```
STRICT RULES — FOLLOW EXACTLY:

1) ZERO HALLUCINATION: Do NOT add, remove, modify, or hallucinate ANY object,
   person, furniture, wall, window, door, plant, or architectural element.
   Every single pixel of content must come from the provided image ONLY.

2) CAMERA: Use extremely smooth and slow cinematic camera movement — choose
   ONE of: slow dolly forward, gentle horizontal pan, subtle vertical tilt,
   or smooth parallax drift. Camera speed must be very slow and steady with
   no jerky transitions.

3) FORBIDDEN: No morphing objects. No appearing/disappearing elements.
   No changing colors or lighting. No lens flares. No particle effects.
   No text or titles. No split screens.

4) AUDIO: Subtle ambient natural sound ONLY — gentle wind, distant birds,
   soft room tone. Absolutely NO music, NO soundtrack, NO voiceover,
   NO sound effects.

5) STABILITY: The scene must feel like a real camera slowly moving through
   a real space. Walls stay walls. Floors stay floors. Nothing warps,
   stretches, or transforms.
```

Any prompt variations must be tested on 3+ sample images and reviewed by a human editor before deployment.

---

## 2. Strict Visual Parameters

### 2.1 Color Palette

Do NOT leave color interpretation to the AI. The following are Avacasa's brand colors:

| Role | Color | Hex Code | Usage |
|---|---|---|---|
| Primary | Deep Blue | `#004AAD` | UI accents, buttons, headers |
| Secondary | Ice Blue | `#E3FBFF` | Highlights, gradients, text glow |
| Background | Near Black | `#0A0A0A` | Application background |
| Text Primary | White | `#F5F5F5` | Headings, body text |
| Text Secondary | Neutral Gray | `#A3A3A3` | Subtitles, labels |
| Success | Emerald | `#10B981` | Completion indicators |
| Error | Red | `#EF4444` | Failure indicators |

**Rule:** AI-generated video must NEVER alter, tint, or color-grade the source image. The property's true colors must be preserved exactly as photographed.

### 2.2 Imagery Characteristics

| Parameter | Avacasa Standard |
|---|---|
| **Lighting** | Preserve source lighting exactly. No brightening, no HDR effects, no artificial warmth/coolness. |
| **Setting** | Real properties only. No staged CGI environments. No virtual furniture. |
| **Camera Angles** | Eye-level or slightly elevated. No extreme low-angle or bird's-eye shots. |
| **Depth of Field** | Natural depth. No artificial bokeh or tilt-shift. |
| **Motion Speed** | Ultra-slow. The viewer should feel like they are physically walking through the space at a leisurely pace. |
| **Aspect Ratios** | `9:16` (Reels/Shorts), `16:9` (YouTube/Web), `1:1` (Social Posts), `4:3`, `3:4` as needed. |

### 2.3 Typography and Graphics

| Element | Rule |
|---|---|
| **In-Video Text** | STRICTLY PROHIBITED. The AI must not overlay any text, titles, captions, or watermarks. |
| **Logo Placement** | Avacasa branding is applied POST-PRODUCTION only — never by the AI model. |
| **Dealer Logos** | Must be removed during the Seedream normalization phase BEFORE video generation. |

---

## 3. Narrative, Tone, and Constraints

### 3.1 Emotional Tone

Every Avacasa video must evoke:

| Emotion | How It's Achieved |
|---|---|
| **Trust** | Zero hallucination — what the buyer sees is exactly what exists. |
| **Calm** | Slow, steady camera. Soft ambient audio. No urgency. |
| **Luxury** | Smooth cinematic quality. High resolution. Premium feel. |
| **Authenticity** | Real properties, real lighting, real spaces. Nothing fabricated. |

**Voice:** If any future voiceover is added (post-production only), the tone must be warm, confident, and conversational — never salesy, aggressive, or overly formal.

### 3.2 Negative Constraints — The "Taboo" List

The following are **strictly prohibited** in all AI-generated Avacasa content:

#### Visual Prohibitions
- ❌ AI-hallucinated objects (furniture, people, animals, decorations not in source)
- ❌ Morphing, warping, or stretching of architectural elements
- ❌ Lens flares, light leaks, or particle effects
- ❌ Color grading, filters, or tinting
- ❌ Fast camera movements, quick cuts, or transitions
- ❌ Split-screen or picture-in-picture effects
- ❌ Any text, title cards, or overlaid graphics

#### Audio Prohibitions
- ❌ Background music of any genre
- ❌ Cinematic soundtracks or scores
- ❌ AI-generated voiceovers
- ❌ Sound effects (swooshes, clicks, chimes)
- ❌ Silence (some ambient sound must always be present)

#### Content Prohibitions
- ❌ Competitor brand names, logos, or trademarks
- ❌ Pricing, FSI ratings, or legal text (belongs in post-production)
- ❌ Religious, political, or controversial imagery
- ❌ Any content that misrepresents the actual property condition

---

## 4. Image Normalization Standards

### 4.1 When to Normalize

The Seedream normalization engine must be activated when source images contain ANY of the following:

- Property dealer logos or branding
- Watermarks or copyright text
- Phone numbers or contact overlays
- Decorative border frames or colored edge frames
- Instagram-style color filters or vignettes
- Marketing text (e.g., "Premium FSI 1.43", "ACTUAL SITE")
- Corner decorations or stamp graphics

### 4.2 Normalization Prompt

```
Upscale and enhance image quality. CRITICAL: Identify and completely remove
ALL marketing elements including: property dealer logos, watermarks, text
overlays, phone numbers, decorative border frames, colored edge frames,
corner decorations, vignette effects, Instagram-style color filters, and
any artificial tinting or color grading overlays. Restore the natural colors
and edges of the photograph where these elements were removed. Keep all
actual objects, people, furniture, architecture, and spatial layout exactly
as they are. Do not add, remove, or hallucinate any real element of the
property.
```

### 4.3 Normalization Output Standard

| Check | Requirement |
|---|---|
| Logos removed? | 100% — no trace of dealer branding |
| Borders removed? | 100% — edges restored to natural image boundary |
| Text removed? | 100% — no marketing copy visible |
| Colors restored? | Natural tones — no leftover filter tinting |
| Architecture intact? | Zero structural changes to the property |
| Resolution | 2K minimum output from Seedream |

---

## 5. Human Oversight and Quality Assurance

### 5.1 Editorial Review Process

| Stage | Reviewer | Responsibility |
|---|---|---|
| **Pre-Generation** | Operator | Verify source images are high quality. Toggle normalization ON if dealer branding is present. |
| **Post-Normalization** | Operator | Spot-check cleaned images for residual logos or color artifacts before video generation. |
| **Post-Generation** | Editor | Review final video for hallucinations, warping, audio issues, and brand compliance. |
| **Pre-Delivery** | Manager | Final sign-off before video is sent to property listing or client. |

### 5.2 Quality Scorecard

Every generated video should be scored against this checklist before delivery:

| Criteria | Pass / Fail |
|---|---|
| Source image fidelity — no hallucinated elements | ☐ |
| Camera movement is smooth and slow | ☐ |
| No morphing, warping, or visual artifacts | ☐ |
| Audio is ambient only — no music or voiceover | ☐ |
| No dealer logos or marketing material visible | ☐ |
| Correct aspect ratio as requested | ☐ |
| Resolution meets quality standard | ☐ |
| Brand colors preserved (no AI tinting) | ☐ |

**Rule:** A video that fails ANY single criterion must be regenerated — never delivered.

### 5.3 Feedback Loop Protocol

- **Weekly:** Review all flagged/failed videos from the past 7 days.
- **Monthly:** Analyze failure patterns (e.g., "hallucination rate increased on interior shots").
- **Action:** Update the master prompt or normalization prompt based on recurring issues.
- **Archive:** Store all failed examples with annotations in a shared "Off-Brand Archive" for team training.

---

## 6. Technical Configuration Reference

| Parameter | Value |
|---|---|
| Video Model | `seedance-1-5-pro-251215` |
| Normalization Model | `seedream-5-0-260128` |
| Default Aspect Ratio | `9:16` (configurable per-request) |
| Duration | `5 seconds` |
| Audio | `generate_audio: true` |
| Watermark | `false` |
| Normalization Resolution | `2K` |

---

## 7. Document Control

| Field | Value |
|---|---|
| Owner | Avacasa AI Video Team |
| Last Updated | March 2, 2026 |
| Version | 2.0 |
| Review Cycle | Monthly or after any prompt change |

> **This document is binding.** Any AI-generated video that violates these rules must be flagged, documented, and regenerated before delivery to any client or platform.
