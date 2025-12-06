# Border Radius Calculation Fix - COMPLETE ✅

## Issue Fixed:
**Problem:** The border radius applied to the generated image file was smaller than the visual CSS preview.
- **CSS:** `border-radius: 50%` = Radius is 50% of dimension (Full Circle)
- **File:** `radius = (size/2) * 0.5` = Radius is 25% of dimension (Rounded Square)

**Result:** When users uploaded an image in the public viewer, the generated file had less rounded corners than expected.

## Solution:

### Updated `cropImage.ts`:
- Corrected the math to match CSS standards.
- **Old:** `(Math.min(width, height) / 2) * (borderRadius / 100)`
- **New:** `Math.min(width, height) * (borderRadius / 100)`

---

## Verification:

1. **Builder:** Set border radius to 50%.
2. **Public Viewer:** Upload a new image.
3. **Result:** The generated PNG file now has fully rounded corners (50% radius), matching the CSS preview exactly.

This ensures that both the on-screen display and the final generated image are consistent. 🚀
