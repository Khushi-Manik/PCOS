# PCOS Management System - Design Guidelines

## Design Approach

**Selected Approach:** Healthcare-Optimized Design System
**Justification:** Medical diagnostic tools require clarity, trust, and accessibility over visual novelty. Drawing from Material Design's information density principles with healthcare-specific adaptations for professional credibility and patient-friendly interfaces.

**Core Principles:**
1. Medical Trust & Credibility - Professional appearance that inspires confidence
2. Information Clarity - Complex medical data presented simply
3. Progressive Disclosure - Reveal information as needed to avoid overwhelming users
4. Accessibility-First - High contrast, readable typography, clear affordances

---

## Typography

**Font System:**
- **Primary:** Inter (via Google Fonts) - Clean, medical-grade readability
- **Accent/Headings:** Poppins (via Google Fonts) - Friendly but professional

**Scale:**
- Page Titles: text-4xl font-bold (Poppins)
- Section Headers: text-2xl font-semibold (Poppins)
- Component Titles: text-xl font-semibold (Inter)
- Body Text: text-base (Inter)
- Supporting Text: text-sm (Inter)
- Labels/Metadata: text-xs font-medium uppercase tracking-wide

---

## Layout System

**Spacing Primitives:** Use Tailwind units of **4, 6, 8, 12, 16** for consistent rhythm
- Component padding: p-6 to p-8
- Section spacing: py-12 to py-16
- Card gaps: gap-6
- Form field spacing: space-y-4
- Container max-width: max-w-7xl

**Grid Structure:**
- Dashboard: 3-column grid (lg:grid-cols-3) for overview cards
- Forms: Single column (max-w-2xl) centered for focused input
- Results Display: 2-column (lg:grid-cols-2) for clinical + ultrasound results
- Image Analysis: Full-width container with side-by-side comparison

---

## Component Library

### Navigation
**Top Navigation Bar:**
- Fixed header with backdrop blur
- Logo/branding on left
- Primary navigation links: Dashboard | Clinical Assessment | Ultrasound Analysis | Lifestyle Chat
- User profile/account dropdown on right
- Subtle shadow for depth (shadow-sm)

### Dashboard Components
**Status Cards (3-column grid):**
- Card layout with rounded corners (rounded-xl)
- Icon at top (medical-themed from Heroicons)
- Title, status indicator, and quick action button
- Subtle border treatment (border border-gray-200)
- Hover state: subtle shadow elevation

**Progress Tracker:**
- Horizontal stepper showing: Clinical Input → Ultrasound Upload → Results → Chat Support
- Active step highlighted with icon and connector lines
- Completed steps with checkmark icons

### Forms & Input
**Clinical Data Form:**
- Grouped field sections with clear labels
- Input fields: Medium height (h-11), rounded corners (rounded-lg), border on all states
- Numeric inputs for measurements with unit labels (inline)
- Dropdown selects for categorical data
- Helper text below inputs in muted text
- Validation states: Success (green border), Error (red border with message)
- Large submit button at bottom (w-full on mobile, w-auto on desktop)

**File Upload Component:**
- Drag-and-drop zone with dashed border (border-2 border-dashed)
- Upload icon and instructions
- File preview after upload with thumbnail
- Replace/remove file actions

### Results Display
**Classification Results Card:**
- Large status badge at top (PCOS Detected / No PCOS Detected)
- Confidence score visualization (progress bar or percentage)
- Key metrics in 2-column grid
- Action buttons: Download Report, View Details

**Ultrasound Analysis Display:**
- Side-by-side layout: Original image | Processed image with follicle highlights
- Zoom controls for detailed viewing
- Follicle count and measurements list below images
- Annotation legend explaining highlighted areas

**Follicle Detection Visualization:**
- Large canvas area for processed ultrasound
- Yellow circular overlays on detected follicles with numbering
- Sidebar panel listing each follicle: number, size, darkness score
- Toggle to show/hide detection overlays

### Chat Interface
**RAG Chatbot Layout:**
- Left sidebar (optional): Previous conversations / Quick topics
- Main chat area: Message thread with alternating user/bot messages
- User messages: Right-aligned, distinct background
- Bot messages: Left-aligned with avatar icon, includes source citations from RAG
- Input area: Fixed at bottom with textarea, send button, attachment option
- Typing indicator when bot is generating response
- Context chips showing active clinical data being used for recommendations

### Data Visualization
**Results Summary:**
- Tabbed interface: Clinical Results | Ultrasound Analysis | Recommendations
- Combined PDF export button
- Timeline of assessments if multiple tests taken
- Comparison view for tracking progress over time

---

## Animations

**Minimal, purposeful animations only:**
- Page transitions: Simple fade-in (150ms)
- Card hover: Subtle scale (scale-[1.02]) and shadow increase
- Form submission: Loading spinner on button
- Chat messages: Slide up entrance for new messages
- File upload: Progress bar animation
- NO parallax, NO scroll-triggered animations, NO auto-playing elements

---

## Images

**Hero Section (Dashboard Landing):**
- Large hero image showing supportive medical consultation scene or abstract medical illustration
- Image specifications: 1920x600px, professional medical photography or medical illustration style
- Overlay: Semi-transparent gradient overlay for text readability
- Text overlay: Welcome message, user name, quick stats
- Primary CTA button: "Start New Assessment" with blurred background

**Supplementary Images:**
- Ultrasound placeholder before upload: Medical imaging icon or stylized ultrasound pattern
- Empty state illustrations: Friendly medical illustrations when no data exists
- Avatar placeholders: Generic user silhouettes for chat interface
- Educational content: Diagrams explaining PCOS, follicle detection methodology

**Image Treatment:**
- Medical images: Display at actual aspect ratio, no cropping
- Decorative images: Rounded corners (rounded-lg to rounded-xl)
- All images: Lazy loading, alt text for accessibility

---

## Accessibility Standards

- Minimum contrast ratio: 4.5:1 for text, 3:1 for UI components
- Focus states: Visible outline (ring-2 ring-offset-2) on all interactive elements
- Keyboard navigation: Full tab order through all components
- Screen reader labels: Descriptive aria-labels on icon buttons, form fields
- Form inputs: Associated labels with proper for/id attributes
- Error messages: Announced to screen readers, clearly associated with fields
- Image alt text: Descriptive for medical images, decorative marked as such

---

## Medical UI Patterns

**Trust Indicators:**
- Professional certification badges in footer
- "Your data is secure" messaging with lock icon
- Clear privacy policy links
- Disclaimer text for medical results (small, but readable)

**Result Presentation:**
- Always show confidence/accuracy scores
- Provide context: "This is a screening tool, consult healthcare provider for diagnosis"
- Color coding: Use cautiously (avoid red/green for PCOS detection - use neutral with text)
- Explanatory tooltips on medical terms

**Form Best Practices:**
- Save progress automatically
- Clear "required" indicators on form fields
- Validation that's helpful, not punitive
- Example values shown in placeholders where helpful