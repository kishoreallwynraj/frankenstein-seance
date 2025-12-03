# Testing Guide - Angular Personas Component

## Test Files

### Development Test (`index.html`)
- Uses Vite dev server
- Hot module replacement
- Source maps for debugging
- Run with: `npm run dev`

### Production Test (`test.html`)
- Uses built bundle from `dist/`
- Tests actual production output
- Run with: `npm run build && npm run serve`

## Running Tests

### 1. Development Testing

```bash
npm run dev
```

Open http://localhost:5173 in your browser.

**What to test:**
- Component loads and renders
- Framework badge displays correctly
- Loading state works
- Empty state displays when no personas
- Personas render with correct styling
- Animations work (fade-in with glow)
- Code examples display with syntax highlighting
- Responsive layout works

### 2. Production Testing

```bash
npm run build
npm run serve
```

Open http://localhost:5174/test.html in your browser.

**What to test:**
- Built bundle loads correctly
- Web Component registers successfully
- All functionality works as in development
- No console errors
- Performance is acceptable

## Test Scenarios

### Scenario 1: Load Sample Personas

**Steps:**
1. Click "Load Sample Personas"
2. Verify 3 persona cards appear
3. Check animations play smoothly
4. Verify each card has:
   - Avatar with initials
   - Name and era
   - Response text
   - Code example (if present)

**Expected Result:**
- Cards fade in sequentially with glow effect
- All content displays correctly
- Syntax highlighting works on code examples

### Scenario 2: Loading State

**Steps:**
1. Click "Toggle Loading"
2. Verify loading spinner appears
3. Verify loading message displays
4. Click "Toggle Loading" again
5. Verify loading state clears

**Expected Result:**
- Smooth transition between states
- Loading spinner animates
- Message is readable

### Scenario 3: Empty State

**Steps:**
1. Click "Clear Personas"
2. Verify empty state message appears
3. Verify hint text displays

**Expected Result:**
- Empty state is centered and styled
- Messages are clear and helpful

### Scenario 4: Add Single Persona

**Steps:**
1. Start with cleared state
2. Click "Add Single Persona"
3. Verify Graydon Hoare persona appears
4. Click again to add more

**Expected Result:**
- New personas append to existing ones
- Each has unique animation delay
- Grid layout adjusts automatically

### Scenario 5: Responsive Design

**Steps:**
1. Load sample personas
2. Resize browser window
3. Test on mobile viewport (375px)
4. Test on tablet viewport (768px)
5. Test on desktop viewport (1200px+)

**Expected Result:**
- Layout adapts to screen size
- Cards remain readable at all sizes
- No horizontal scrolling
- Touch targets are adequate on mobile

### Scenario 6: Code Syntax Highlighting

**Steps:**
1. Load sample personas
2. Inspect code examples
3. Verify keywords are highlighted
4. Verify strings are highlighted
5. Verify comments are highlighted

**Expected Result:**
- Keywords appear in pink/purple
- Strings appear in yellow
- Comments appear in gray
- Code is readable

### Scenario 7: Framework Badge

**Steps:**
1. Load component
2. Locate Angular badge in top-right
3. Hover over badge
4. Verify tooltip (if implemented)

**Expected Result:**
- Badge is visible and positioned correctly
- Angular icon (🅰️) displays
- "Angular" text is readable
- Hover effect works (scale + shadow)

## Browser Testing

Test in multiple browsers:

### Chrome/Edge
```bash
# Should work perfectly
```

### Firefox
```bash
# Should work perfectly
```

### Safari
```bash
# Should work (test on macOS/iOS)
```

## Performance Testing

### Load Time
- Component should load in < 1 second
- Initial render should be < 100ms

### Animation Performance
- Animations should be smooth (60fps)
- No jank during fade-in
- Hover effects should be responsive

### Memory Usage
- Check DevTools Memory tab
- Should not leak memory on repeated loads
- Should clean up properly on unmount

## Accessibility Testing

### Keyboard Navigation
- Tab through interactive elements
- Verify focus indicators
- Test with screen reader

### Color Contrast
- Verify text is readable
- Check against WCAG AA standards
- Test in high contrast mode

### Reduced Motion
- Test with `prefers-reduced-motion`
- Animations should respect user preference

## Integration Testing

### With React Shell

```typescript
// Test in React app
import { render } from '@testing-library/react';

test('renders angular-personas', () => {
  const { container } = render(
    <angular-personas 
      personas={JSON.stringify(mockPersonas)}
      loading="false"
    />
  );
  
  expect(container.querySelector('angular-personas')).toBeInTheDocument();
});
```

## Common Issues

### Issue: Component doesn't render
**Solution:** Check if script is loaded and custom element is defined

### Issue: Props not updating
**Solution:** Ensure props are passed as strings, not objects

### Issue: Styles not applying
**Solution:** Component uses Shadow DOM - global styles won't work

### Issue: Animations stuttering
**Solution:** Check for performance issues, reduce animation complexity

## Checklist

Before marking task as complete:

- [ ] Component builds successfully
- [ ] Dev server runs without errors
- [ ] Production build works
- [ ] All test scenarios pass
- [ ] Framework badge displays correctly
- [ ] Animations work smoothly
- [ ] Code syntax highlighting works
- [ ] Responsive design works
- [ ] Loading state works
- [ ] Empty state works
- [ ] No console errors
- [ ] Performance is acceptable
- [ ] Documentation is complete

## Next Steps

1. ✓ Component built and tested in isolation
2. → Integrate into React shell
3. → Test with real API data
4. → Test with WebSocket updates
5. → Performance optimization if needed
