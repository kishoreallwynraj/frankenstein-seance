# Troubleshooting Guide

## Issue: Header not showing when opening test.html directly

### Problem
When you open `test.html` by double-clicking it or using `file://` protocol, the header doesn't appear.

### Root Cause
ES modules (used by the Web Component) cannot be loaded from `file://` URLs due to browser security restrictions (CORS policy).

### Solution
You MUST serve the files through an HTTP server. Here are several options:

#### Option 1: Use the provided script (Easiest)
```bash
./serve-test.sh
```

Then open: `http://localhost:8080/test.html`

#### Option 2: Python HTTP Server
```bash
python3 -m http.server 8080
```

Then open: `http://localhost:8080/test.html`

#### Option 3: Node.js serve package
```bash
npx serve . -p 8080
```

Then open: `http://localhost:8080/test.html`

#### Option 4: Use the development server
```bash
npm run dev
```

Then open: `http://localhost:5173`

## Issue: Component shows but no styles

### Problem
The component renders but looks unstyled.

### Solution
This is a shadow DOM issue. The styles should be automatically included. Check:

1. Make sure you're using the built version: `dist/vue-header.js`
2. Check browser console for errors
3. Verify the component has a shadow root:
   ```javascript
   const header = document.querySelector('vue-header');
   console.log(header.shadowRoot); // Should not be null
   ```

## Issue: "Failed to load module" error

### Problem
Browser console shows: `Failed to load module script: Expected a JavaScript module script...`

### Solution
Make sure you're using `type="module"` in your script tag:
```html
<script type="module" src="./dist/vue-header.js"></script>
```

## Testing Without HTTP Server

If you absolutely cannot use an HTTP server, use `test-inline.html` which loads Vue from a CDN and doesn't require the build step. This file can be opened directly with `file://` protocol.

## Verification Checklist

✅ Files are served via HTTP (not file://)
✅ Script tag has `type="module"`
✅ Component is built (`npm run build`)
✅ Browser console shows no errors
✅ Custom element is registered (check with `customElements.get('vue-header')`)

## Still Having Issues?

1. Open browser DevTools (F12)
2. Check the Console tab for errors
3. Check the Network tab to see if `vue-header.js` loads successfully
4. Check the Elements tab to see if `<vue-header>` element exists
5. If the element exists, check if it has a shadow root

## Quick Test Commands

```bash
# Build the component
npm run build

# Start HTTP server
python3 -m http.server 8080

# In another terminal, test if it's working
curl http://localhost:8080/test.html

# Open in browser
# Navigate to: http://localhost:8080/test.html
```

## Expected Behavior

When working correctly, you should see:
- 🕯️ Three animated candles
- 📝 "Frankenstein's Séance" title with green glow
- 🔗 Three navigation links (Upload, Analysis, History)
- ⚡ Vue.js badge in top-right corner
- 🎨 Dark spooky background with gradient
