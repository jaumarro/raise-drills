# Raise 2 hardware check

Run the local app at http://127.0.0.1:3000 with your Dygma Raise 2 connected. These checks do not change firmware or your keyboard configuration.

1. **Your own export.** Start any drill and import your Bazecor JSON. Check device name, ISO/ANSI shape, layer count, and visible key labels. Reload: the layout should remain selected without another import prompt.
2. **Thumb positions.** Open My layout and the thumb calibration control. Follow the probe instructions, then check left and right big/inner/lower keys against the actual board. A pure layer hold only becomes visible through an emitted probe key.
3. **Layers.** Preview L2 and L3, then hold the corresponding thumb layer keys and produce a symbol/function output in Keys practice. Confirm the expected layer and thumb hints light up. Tell us if the physical position or output differs.
4. **All four drills.** Complete a few Keys prompts, one Code snippet, a Navigate target, and a Chords sequence. Note browser or system shortcuts that escape capture; this is a known browser limitation.
5. **Keyboard-only flow.** Use Tab/Shift+Tab to leave practice, reach controls, and return. Try 1–4/L/? outside practice. Open and close help without a mouse. Navigation shortcuts should never consume practice answers.
6. **Themes.** Switch between Dark, Light, and System. Reload to confirm the preference stays. Check readability and key highlights in both themes.
7. **Replace and delete.** Replace with another Raise 2 export if available. Try an invalid JSON file: the previous layout must remain. Delete the layout, then start a drill: setup should appear again. Progress reset is a separate action.

Useful feedback: the mode, visible prompt, what you pressed, what the app showed, your OS/browser, and whether the issue occurs in both themes. A private export can remain outside the repository; do not commit it to reproduce an issue.
