# Category Cards - Visual Reference

## Desktop Layout (5 columns)

```
┌─────────────────────────────────────────────────────────────────────────┐
│                      Shop by Category Section                           │
│            Find exactly what you need for your next detail              │
└─────────────────────────────────────────────────────────────────────────┘

┌──────────┬──────────┬──────────┬──────────┬──────────┐
│          │          │          │          │          │
│  ⊞ All   │ 💧 Ext.  │ 🛋️ Int.  │ 🔧 Tools │ ⭐ Acc.  │
│  Products│  erior   │  erior   │          │  essories│
│          │          │          │          │          │
└──────────┴──────────┴──────────┴──────────┴──────────┘
                        ↑                      ↑
                  NEW: INTERIOR        NEW: ACCESSORIES
```

## Tablet Layout (4 columns)

```
┌──────────┬──────────┬──────────┬──────────┐
│  ⊞ All   │ 💧 Ext.  │ 🛋️ Int.  │ 🔧 Tools │
│  Products│  erior   │  erior   │          │
└──────────┴──────────┴──────────┴──────────┘
┌──────────┬──────────┬──────────┬──────────┐
│ ⭐ Acc.  │          │          │          │
│  essories│          │          │          │
└──────────┴──────────┴──────────┴──────────┘
```

## Mobile Layout (2 columns)

```
┌────────────────┬────────────────┐
│                │                │
│   ⊞ All        │  💧 Exterior   │
│   Products     │                │
│                │                │
└────────────────┴────────────────┘
┌────────────────┬────────────────┐
│                │                │
│  🛋️ Interior   │  🔧 Tools      │
│      ↑         │                │
│     NEW        │                │
└────────────────┴────────────────┘
┌────────────────┬────────────────┐
│                │                │
│  ⭐ Accessories│                │
│      ↑         │                │
│     NEW        │                │
└────────────────┴────────────────┘
```

---

## Card Anatomy

```
┌─────────────────────────┐
│                         │
│   ┌───────────┐         │
│   │           │         │  ← Icon container (56px circle)
│   │  Armchair │         │    Background: Cream (#F5F1E8)
│   │   Icon    │         │    Icon color: Red (#C41E3A)
│   │           │         │
│   └───────────┘         │
│                         │
│     Interior            │  ← Category name
│   (font-semibold)       │    Color: Navy (#1E3A5F)
│                         │    Size: text-sm
│                         │
└─────────────────────────┘
    Card background: White
    Border: Light gray
    Padding: 24px
    Border radius: 8px
```

---

## Hover State Transformation

**Before Hover:**
```
┌─────────────────────────┐
│   ┌───────────┐         │
│   │ 🛋️ Cream   │         │
│   └───────────┘         │
│   Navy Text             │
└─────────────────────────┘
```

**During Hover:**
```
┌─────────────────────────┐  ← Border becomes red-tinted
│   ┌───────────┐         │
│   │ 🛋️ Light   │         │  ← Background shifts to light red
│   │    Red     │         │
│   └───────────┘         │
│   Red Text              │  ← Text changes to brand red
└─────────────────────────┘
```

---

## Color Specifications

### Interior Card
- **Icon:** Armchair (from lucide-react)
- **Normal State:**
  - Icon container: #F5F1E8 (cream)
  - Icon: #C41E3A (brand red)
  - Text: #1E3A5F (brand navy)
  - Border: rgba(229, 231, 235) (gray-200)
  
- **Hover State:**
  - Icon container: rgba(196, 30, 58, 0.1) (light red)
  - Icon: #C41E3A (brand red - same)
  - Text: #C41E3A (brand red)
  - Border: rgba(196, 30, 58, 0.3) (red-tinted)

### Accessories Card
- **Icon:** Star (from lucide-react)
- **Colors:** Same as Interior (follows consistent pattern)

---

## Spacing & Typography

```
Card dimensions:
├─ Padding: 24px (p-6)
├─ Icon container: 56px × 56px (w-14 h-14)
├─ Icon size: 24px × 24px (w-6 h-6)
├─ Gap between icon and text: 12px (mb-3)
└─ Text size: 14px (text-sm)

Grid spacing:
├─ Mobile gap: 16px (gap-4)
└─ Desktop gap: 24px (gap-6)

Font:
├─ Weight: 600 (font-semibold)
├─ Family: System font stack
└─ Line height: 1.25 (leading-tight)
```

---

## Interactive States

### 1. Default State
- Background: White
- Border: Light gray
- Cursor: Default

### 2. Hover State
- Background: White
- Border: Red tint (30% opacity)
- Icon background: Light red (10% opacity)
- Text: Brand red
- Cursor: Pointer
- Transition: All colors (150ms ease)

### 3. Active/Click State
- Navigates to: `/shop/interior` or `/shop/accessories`
- Inherits default link behavior

### 4. Focus State (Keyboard Navigation)
- Outline: Browser default (accessible)
- All hover effects apply

---

## Accessibility Features

✓ Semantic HTML (`<Link>` component)
✓ Text is readable (sufficient contrast)
✓ Focus indicators for keyboard navigation
✓ Touch targets > 44px (mobile friendly)
✓ No text in images (SVG icons)
✓ Descriptive link text

---

## Icons

**Interior:**
```
🛋️ Armchair icon
- SVG from lucide-react
- 24px × 24px
- Stroke width: 2px
- Color: #C41E3A
```

**Accessories:**
```
⭐ Star icon
- SVG from lucide-react
- 24px × 24px
- Stroke width: 2px
- Color: #C41E3A
```

---

## Comparison with Existing Cards

All cards share the same structure:

| Element | All Products | Exterior | Interior (NEW) | Tools | Accessories (NEW) |
|---------|-------------|----------|----------------|-------|-------------------|
| Icon | Grid3x3 | Droplets | **Armchair** | Wrench | **Star** |
| Color | Red | Red | Red | Red | Red |
| Size | 24px | 24px | 24px | 24px | 24px |
| Link | /shop | /shop/exterior | **/shop/interior** | /shop/tools | **/shop/accessories** |
| Padding | 24px | 24px | 24px | 24px | 24px |

**Result:** Perfect visual consistency across all cards.

---

## Quick Reference

**Need to modify cards?**

1. **Change icon:** Update `ICONS` object in CategoryNav.tsx
2. **Change colors:** Modify Tailwind classes (bg-brand-*, text-brand-*)
3. **Change size:** Adjust w-14/h-14 (icon container) or w-6/h-6 (icon)
4. **Change order:** Update sorting array in CategoryNav.tsx
5. **Add more cards:** Add to GUARANTEED_CATEGORIES array

**File location:** `src/components/ui/CategoryNav.tsx`
