# Animated illustrations for Nuxt Content

Use this option for the passages the author selects. Keep the post understandable in a feed or with motion disabled. Choosing an illustration does not change publication intent.

## Choose the moment

Identify the question a reader has at that paragraph. Sketch a starting state, one visible change, and the conclusion readers should be able to draw. Place the figure immediately after the paragraph that establishes the question. Prefer a single pass for a process and a reversible control when the reader needs to try a choice. Keep hypothetical examples distinct from measured results.

## Request an initial drawing

For the Wagle workflow, use Claude Opus 5.6 with high effort unless the author specifies another configuration. Give Claude a self-contained, shareable scene brief. Omit private drafts, credentials, internal data and unrelated repository files. Run from a clean temporary directory with Claude Code authenticated. Keep its response outside the repository.

Example brief to adapt for each passage

> Create one original Vue 3 single-file component with inline SVG for a Korean essay. Return a single fenced vue block. Show [starting state] changing into [end state] so the reader can see [one relationship]. Use these Korean labels and this sample data [labels, values, units]. Keep [invariant] fixed throughout. Use TypeScript script setup, scoped CSS, and a boolean playing prop. Animate once in a few seconds. Show the complete result during SSR and with reduced motion. Use a responsive viewBox, legible type, light and dark theme colors, and a Korean accessible description. Use no new dependencies, external requests or audio.

Save the brief as `scene.txt` in that directory and run

```sh
claude -p --model claude-opus-5-6 --effort high \
  --tools "" --disable-slash-commands --no-session-persistence \
  --output-format json < scene.txt > result.json &&
jq -e '.is_error == false and (.modelUsage | has("claude-opus-5-6"))' result.json &&
  jq -r '.result' result.json
```

Check the exit status, returned model and actual drawing. If the requested model is unavailable, report that and continue drafting the text. Review the generated source before integrating it. Check the math, labels, data, and behavior against the article.

## Embed and verify

- Register a post-specific kebab-case Vue component under `app/components/content/`. Put supporting scenes under `app/components/<slug>/`. Use the component name in an MDC block on its own lines.
- See `content/blog/2026-12/24-wagle-reverse-curation.md` and `app/components/content/wagle-illustration.vue` for a working pattern. The following block selects the original Wagle comparison. Substitute the new post’s component and props.

```md
::wagle-illustration{scene="pairs"}
::
```

- Trigger once on scroll with IntersectionObserver, disconnect on unmount, and let readers replay. Leave the final drawing visible without JavaScript or motion. For a reader-controlled example, see `app/components/content/wagle-constellation.vue`. Keep the description and controls consistent with the visible state.
- Review the rendered article on mobile and desktop. Check labels, light and dark themes, reduced motion, keyboard controls, and replay or restore. Verify the initial and final frames and any intermediate state that carries meaning. Run the repository checks for changed Vue code. Preserve the article’s draft status during preview.
