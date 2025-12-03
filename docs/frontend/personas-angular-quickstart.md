# Quick Start Guide

## Testing the Component

### Option 1: Using npm script (Recommended)
```bash
npm run test
```
This will:
1. Build the component
2. Copy test.html to dist/
3. Start the preview server on http://localhost:5174

Then open: **http://localhost:5174/test.html**

### Option 2: Using the shell script
```bash
./serve-test.sh
```

### Option 3: Manual steps
```bash
# Build
npm run build

# Copy test file
cp test.html dist/

# Serve
npm run serve
```

Then open: **http://localhost:5174/test.html**

### Option 4: Development mode
```bash
npm run dev
```

Then open: **http://localhost:5173** (uses index.html)

## What to Test

Once the page loads, you should see:
- ✅ Angular framework badge in top-right corner
- ✅ Test controls with 4 buttons
- ✅ Sample personas load automatically after 2 seconds
- ✅ 3 persona cards with animations
- ✅ Code examples with syntax highlighting

### Interactive Tests
1. **Load Sample Personas** - Loads 3 personas (Grace Hopper, Dennis Ritchie, Guido van Rossum)
2. **Toggle Loading** - Shows/hides loading spinner
3. **Clear Personas** - Removes all personas and shows empty state
4. **Add Single Persona** - Adds Graydon Hoare persona

## Troubleshooting

### 404 Error
If you get a 404 error:
1. Make sure you built first: `npm run build`
2. Make sure test.html is in dist/: `cp test.html dist/`
3. Access the correct URL: `http://localhost:5174/test.html`

### Component Not Rendering
If the component area is empty after loading personas:
1. Open browser DevTools Console (F12)
2. Check for errors
3. Verify the component is registered:
   ```javascript
   customElements.get('angular-personas')
   ```
4. Check if properties are set:
   ```javascript
   document.getElementById('personas').personas
   ```

**Important:** Properties must be set directly on the element object, not via `setAttribute()`:
```javascript
// ✅ Correct
element.personas = [...];
element.loading = false;

// ❌ Wrong
element.setAttribute('personas', JSON.stringify([...]));
```

### Component Not Loading
Check browser console for errors. The component should log:
```
Angular Personas Web Component registered successfully
Angular Personas component initialized
```

### Port Already in Use
If port 5174 is busy, kill the process:
```bash
lsof -ti:5174 | xargs kill -9
```

Or change the port in package.json:
```json
"serve": "vite preview --port 5175"
```

For more detailed debugging, see `DEBUGGING.md`.

## File Structure

```
frontend/personas-angular/
├── dist/
│   ├── angular-personas.js    # Built Web Component
│   └── test.html              # Test page (copied)
├── src/                       # Source files
├── index.html                 # Dev test page
├── test.html                  # Production test page (source)
└── package.json
```

## Next Steps

After testing:
1. ✅ Verify all features work
2. ✅ Check animations are smooth
3. ✅ Test responsive design
4. → Integrate into React shell
5. → Connect to real API data
