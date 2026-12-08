# Generic UI rubric

Score each area 0 to 3 per screen:

- **0** broken;
- **1** works, but off the project's system;
- **2** on the system, with gaps;
- **3** matches the project's design language and HIG.

The numbers (sizes, colours, radii, durations) live in the project's design language and tokens, never
here. A finding cites the project's rule id first; the area id below is only a fallback when the project
has no rule for it yet, and then the report proposes one.

| Area | What to check | Checked by | Usual level when it fails |
|---|---|---|---|
| R-TOK Tokens | Every colour, size, radius, spacing, duration and layer comes from a token; light and dark both defined | lint (ratchet), code read | P3 |
| R-PRI One primary | One primary action per screen, card or dialog; it is the action the place exists for; the rest are secondary | code read, pixels | P2 |
| R-STA Status | Every status has a word or icon beside its colour; late or failing comes first | pixels, code read | P1 when misread, else P2 |
| R-CON Contrast | Text 4.5:1 and marks 3:1 on their real surface, every theme, every state (hover, selected, disabled) | contrast check, then by hand | P1 |
| R-TCH Touch and size | Controls at or above the surface's floor; neighbours at least the gap the rule file or design language sets; controls side by side share a height | measure (under floor, close pairs) | P1 under the floor, else P3 |
| R-TYP Type | Sizes from the scale; nothing under the small-text floor; at the largest text scale nothing overlaps or is cut | measure (small text, overflow), pixels at the largest scale | P1 if unreadable, else P2 |
| R-LAY Layout | Page edges and gaps from the spacing scale; space between groups larger than inside them; no sideways scroll | measure (edges, overflow), pixels | P3, P2 when content hides |
| R-STATE States | Loading, empty (first use and no results apart), error, long text, narrow, read-only and busy all exist | code read, gallery, pixels | P2 |
| R-FB Feedback | A save says what was saved; reversible changes offer undo; errors say what failed, why and what next; busy controls cannot fire twice | code read, pixels | P2, P1 when a double action writes twice |
| R-WHO Records | Records show who and when wherever the project's rules ask for it | pixels | P2 |
| R-WRD Words | Words from the glossary; buttons name the result; no internal jargon | pixels, glossary | P2 |
| R-KEY Keyboard and focus | Every action reachable without a pointer where the platform has a keyboard; visible focus; escape closes overlays; nothing only on hover | by hand | P2 |
| R-MOT Motion | Motion shows cause and effect; one moving thing at a time; durations from tokens; reduced motion respected; nothing loops for decoration | pixels, code read | P3 |
| R-REF Reference | Matches the reference shots' shape where the project borrows one, without copying its assets; adopted tokens diff as equal | reference shots, `ux-reference diff` | P3 |

A route that failed to load is scored **UNVERIFIED**, not 0.

## Classifying a finding

- **Broken:** built and shipped, but breaks a rule. Fix it.
- **Not built:** the project's spec promises it, the screen lacks it. List it once in its own section
  when the rule file's output contract asks for one; do not score it, but flag a dead end it creates (a
  disabled control with no reason, a link to a placeholder) as broken.
