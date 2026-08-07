Phase 1 Search Fix

Replace:
- js/dashboard.js

What changed:
- Search is debounced (220ms)
- Search matches individual fields, not JSON.stringify(row)
- Search highlights matches in the Master Task table
- Search cursor should no longer jump on every keystroke

After replacing:
1. Hard refresh the browser
2. Test search in Master Task Register
3. Verify Add Task button still works
4. Commit to phase1-multiuser
