# Testing Checklist

## Component Features Testing

### ✅ File Upload Functionality
- [ ] Drag and drop a code file onto the drop zone
- [ ] Click "Browse Files" and select a file
- [ ] Verify file info displays (name, size, language)
- [ ] Clear selected file with X button
- [ ] Upload multiple files sequentially

### ✅ File Validation
- [ ] Upload file larger than 10MB (should show error)
- [ ] Upload unsupported file type (should show error)
- [ ] Upload supported file types:
  - [ ] Python (.py)
  - [ ] JavaScript (.js)
  - [ ] TypeScript (.ts)
  - [ ] Java (.java)
  - [ ] C (.c)
  - [ ] C++ (.cpp, .cc, .cxx)
  - [ ] Rust (.rs)
  - [ ] Go (.go)

### ✅ Language Detection
- [ ] Upload Python file - should detect "python"
- [ ] Upload JavaScript file - should detect "javascript"
- [ ] Upload TypeScript file - should detect "typescript"
- [ ] Upload Rust file - should detect "rust"
- [ ] Verify language badge displays correctly

### ✅ Sample Code Selection
- [ ] Switch to "Try Sample Code" mode
- [ ] Dropdown shows all sample codes
- [ ] Select a sample from dropdown
- [ ] Sample preview displays:
  - [ ] Title
  - [ ] Description
  - [ ] Language badge
  - [ ] Issue type badge
- [ ] Switch back to "Upload File" mode
- [ ] Verify state clears when switching modes

### ✅ Event Dispatching
- [ ] Upload file - verify `code-uploaded` event fires
- [ ] Check event detail contains:
  - [ ] file object
  - [ ] filename
  - [ ] language
  - [ ] code content
- [ ] Select sample - verify `sample-selected` event fires
- [ ] Check event detail contains:
  - [ ] sample object
  - [ ] language
  - [ ] code content

### ✅ Visual Design
- [ ] Framework badge displays (🔥 Svelte)
- [ ] Badge hovers with scale effect
- [ ] Spooky laboratory theme colors
- [ ] Mode selector buttons highlight when active
- [ ] Drop zone highlights on drag over
- [ ] Smooth transitions and animations
- [ ] Error messages display with warning icon

### ✅ Web Component Integration
- [ ] Component loads as custom element
- [ ] Can set `samples` attribute with JSON string
- [ ] Can set `maxSize` attribute
- [ ] Component works in isolation (test.html)
- [ ] Shadow DOM encapsulates styles
- [ ] Events bubble through shadow DOM

### ✅ Accessibility
- [ ] Drop zone has proper ARIA role
- [ ] Keyboard navigation works
- [ ] Focus states visible
- [ ] Screen reader compatible
- [ ] Color contrast meets WCAG standards

## Browser Compatibility

Test in the following browsers:
- [ ] Chrome (latest)
- [ ] Firefox (latest)
- [ ] Safari (latest)
- [ ] Edge (latest)

## Performance

- [ ] Component loads quickly
- [ ] File reading is async (doesn't block UI)
- [ ] Large files (up to 10MB) process smoothly
- [ ] No memory leaks on repeated uploads
- [ ] Smooth animations (60fps)

## Error Handling

- [ ] Invalid file type shows clear error
- [ ] File too large shows clear error
- [ ] File read failure shows error
- [ ] Invalid JSON in samples prop doesn't crash
- [ ] Missing samples prop doesn't crash

## Integration Testing

### In React Shell
- [ ] Import Web Component script
- [ ] Render `<svelte-uploader>` element
- [ ] Pass samples as JSON string prop
- [ ] Listen for events in React
- [ ] Events trigger React state updates
- [ ] Component re-renders don't break Web Component

## Manual Testing Steps

1. **Start test server:**
   ```bash
   npm run dev
   # or
   ./serve-test.sh
   ```

2. **Open test page:**
   - Navigate to `http://localhost:3001/test.html`
   - Or open `index.html` in dev mode

3. **Test file upload:**
   - Create a test Python file with some code
   - Drag it onto the drop zone
   - Verify event log shows the upload
   - Check filename, language, and code length

4. **Test sample selection:**
   - Switch to "Try Sample Code" mode
   - Select each sample from dropdown
   - Verify preview displays correctly
   - Check event log for sample-selected events

5. **Test error cases:**
   - Try uploading a .txt file (should error)
   - Try uploading a very large file (should error)
   - Verify error messages are clear

6. **Test visual elements:**
   - Hover over framework badge
   - Drag file over drop zone (should highlight)
   - Switch between modes
   - Clear selected file

## Automated Testing (Future)

Consider adding:
- Unit tests with Vitest
- Component tests with Testing Library
- E2E tests with Playwright
- Visual regression tests

## Test Results

Date: ___________
Tester: ___________

| Feature | Status | Notes |
|---------|--------|-------|
| File Upload | ⬜ | |
| File Validation | ⬜ | |
| Language Detection | ⬜ | |
| Sample Selection | ⬜ | |
| Event Dispatching | ⬜ | |
| Visual Design | ⬜ | |
| Web Component | ⬜ | |
| Accessibility | ⬜ | |
| Browser Compat | ⬜ | |
| Performance | ⬜ | |
| Error Handling | ⬜ | |

## Known Issues

(Document any issues found during testing)

## Notes

(Additional observations or suggestions)
