
# Design system  

Use this DESIGN.md when updating this graphsociety.org Quartz 5 static site repository or the Quartz plugin submoduled under `graphcraft/`. 

Graph Society is an experimental computing institution concerned with computation emerging from physical learning systems. We're operating at the intersection of physical possibility, unexplored mechanisms, and conceptual absurdity.

The website should feel like a working research institution rather than a technology company, personal blog, or speculative fiction project.

Our visual identity must be designed so as to target this aesthetic: institutional minimalism, strange physical-network imagery, diagrams, and blueprints, scientific documentation, mathematical notation, and unconventional representations of physical and computational :wsystems. The identity should communicate these design system principles:
- **Rigor**: it reads like a lab document, a spec sheet, a drawing, scientific diagram, a schematic, etc.
- **Strangeness**: matter that computes; quiet, slightly uncanny copy ("Do NOT let the network escape"). Conceptually absurd ideas presented with deliberate, understated seriousness. Quietly uncanny rather than theatrically futuristic.

- **Openness**: working notes, learning in public, trust but verify, incomplete models, reproducible experiments, and explicit uncertainty.
.
- **Novelty:** Unfamiliar mechanisms, unconventional configurations, and unexplored relationships take visual precedence over familiar technological imagery.
- **Physicality:** Computation and organization are grounded in matter, geometry, topology, dynamics, and physical processes.
- **Emergence:** Complex behavior arising from interacting components rather than centralized orchestration.
- **Restraint:** The ideas supply the complexity. The interface supplies the clarity.

## Visual language

Draw inspiration from:

- Scientific instrument documentation.
- Engineering drawing sets and technical blueprints.
- Historical scientific illustrations and engraved linework.
- Mathematical and computational diagrams.
- Research notebooks and experimental records.
- Microscopy, material structures, and biological organization.
- Scientific publications and institutional archives.

The aesthetic should be intellectually unfamiliar without becoming visually inaccessible.

## Typography and composition

- Use typography appropriate for scientific and institutional publications.
- Establish hierarchy through scale, weight, spacing, and alignment.
- Use monospace selectively for notation, measurements, identifiers, and technical metadata.
- Favor generous whitespace and consistent grid alignment.
- Use hairline borders, figure numbers, annotations, and understated captions.
- Treat diagrams and mathematical expressions as first-class content.
- Prefer information density over decorative complexity.
- Maintain readability across screen sizes.

## Color

- Prefer monochrome, warm-neutral, paper-like, or muted material palettes.
- Emphasis should primarily come from contrast, not hue.
- Color may encode experimental conditions, physical quantities, system states, or meaningful distinctions.
- Avoid using color solely to manufacture visual interest.
- Maintain accessible foreground and background contrast.
- Depth runs the same way in both themes: the page the reader reads sits a step lighter than the side panels and tab strip around it, so the eye settles on the text; raised things (cards, a terminal's title bar) are lighter still. Light paper is a warm off-white (`#f3f1ec`), not a grey.
- Hover, quotes, cards, and code use the shade tokens (`--gsn-shade-*`): black in the dark theme, a thin wash of the warm ink on paper. Never mix pure black into a light-theme surface; it turns paper grey.
- Program output (terminal ANSI colours) uses the semantic hues (`--gsn-ansi-*`), never a terminal's neon defaults.
- Borders take one of three steps on the warm ramp, by how much attention they should draw: `--gsn-line-faint` parts things inside one panel, `--gsn-line` draws the frame's seams, `--gsn-line-strong` edges floating cards and table heads. Borders are grooves a step below the surfaces they part (in the dark theme the rail's near black, #0a0908). Marks that must stay visible (underlines, the contents rail, graph edges, rings, scrollbars) take `--gsn-rule` instead. Full ink is for hover and focus; orange marks where the reader is (current page, section in view).

## Imagery and diagrams

Represent mechanisms, structures, relationships, and processes rather than generic technological concepts.

Appropriate subjects include:

- Physical and computational networks.
- Nanostructures and molecular assemblies.
- Self-assembling and self-organizing systems.
- Reaction-diffusion systems and pattern formation.
- Cellular automata and distributed computation.
- Dynamical systems, phase spaces, and attractors.
- Electrode arrays, reservoirs, substrates, and experimental apparatus.
- Morphogenesis and adaptive material structures.
- Multiscale interactions and emergent behavior.
- Unconventional machines and hypothetical physical architectures.

Prefer isometric projections, engraved linework, sectional drawings, schematic representations, microscopy, and mathematically grounded visualizations.

Diagrams should communicate something specific. Distinguish experimentally observed structures from simulations, conceptual models, and speculative mechanisms.

## Motion and interaction

- Keep motion deliberate, restrained, and signal-like.
- Prefer animations that reveal system behavior rather than decorate the interface.
- Draw from propagation, diffusion, oscillation, aggregation, synchronization, relaxation, and state transitions.
- Where appropriate, let visual complexity arise from simple local interaction rules.
- Avoid unnecessary motion and respect reduced-motion preferences.
- Interactive experiments should expose their parameters, assumptions, and observable outputs.

## Editorial voice

Write with technical precision, intellectual curiosity, and understated absurdity.

- Treat strange ideas seriously without pretending they are established facts.
- Distinguish speculation, hypothesis, simulation, observation, and demonstration.
- Prefer mechanisms and testable propositions over technological promises.
- Make uncertainty and unresolved questions visible.
- Use humor sparingly, preferably through deadpan technical language.
- Avoid institutional grandiosity and marketing rhetoric.

Examples of tonal direction:

- Do NOT let the network escape.
- Information is inevitably inscribed in a physical medium.
- Assembly instructions not included.
- The general purpose computer is freer than the trained brain.
- Computers are physical systems: the laws of physics dictate what they can and cannot do.
- The computer is not a machine whose essence is to be found in its electronics, but in its organization.
- The whole is something besides the parts.
- The ability to reduce everything to simple fundamental laws does not imply the ability to start from those laws and reconstruct the universe.
- Mind is not a thing, but a process.
- Every computation has a physics; not every physics has been exploited for computation.
- Evolution searches the space of substrates; learning searches the space of their configurations.
- The question that divides us is whether it is crazy enough to have a chance of being correct.
- The only way of discovering the limits of the possible is to venture a little way past them into the impossible.
- I would like to describe a field, in which little has been done, but in which an enormous amount can be done in principle.
- Information is not an abstract entity but exists only through a physical representation.
- Information is information, not matter or energy.
- The physical meaning of content-addressable memory is described by an appropriate phase space flow of the state of a system.
- Such a system, although it may originally be quite homogeneous, may later develop a pattern or structure
- If science ceases to be a rebellion against authority, then it does not deserve the talents of our brightest children.
- The most fruitful areas for the growth of the sciences were those which had been neglected as a no-man's land between the various established fields.
- If you do not work on an important problem, it's unlikely you'll do important work.
- What I cannot create, I do not understand.
- The best way to predict the future is to invent it.
- The sciences do not try to explain, they hardly even try to interpret, they mainly make models.
- Little has been done; enormous possibilities.
- Venture into the impossible.
- The no-man's land between established fields.


## DO

When updating the Quartz 5 website or the [quartz-graphcraft](./graphcraft/) plugin:
- Follow Quartz 5 development conventions.
- Preserve institutional minimalism and a content-first information architecture.
- Use appropriate diagram and visualization [skills](.agents/skills/).
- Prefer reusable components and consistent visual primitives.
- Use semantic HTML and accessible interactions.
- Maintain generous whitespace, grid alignment, and restrained typography.
- Use scientifically meaningful imagery and visualizations.
- Prefer procedural or mechanism-driven visualizations when appropriate.
- Preserve the distinction between scientific evidence and speculative engineering.
- Keep the interface quieter than the research it presents.

## DON'T

Avoid:

- Conventional AI imagery.
- Generic neural-network illustrations.
- Decorative circuit-board traces.
- Glowing gradients and neon accents.
- Heavy shadows, glassmorphism, and excessive rounded containers.
- Generic SaaS landing-page aesthetics.
- Futuristic HUDs and science-fiction interfaces.
- Decorative molecular structures without scientific relevance.
- Arbitrary node-link diagrams that communicate nothing.
- Excessive animation, parallax, and scroll-driven spectacle.
- Unsubstantiated scientific claims disguised as authoritative illustrations.
- Corporate innovation language and technological hype.
- Visual complexity that competes with the underlying subject matter.

## Design acceptance criteria

Before introducing a design element, determine whether it:

1. Communicates information, establishes hierarchy, or reveals a mechanism.
2. Remains consistent with scientific and institutional visual conventions.
3. Supports the research rather than promoting the institution.
4. Distinguishes meaningful complexity from decoration.
5. Remains accessible, maintainable, and compatible with Quartz.
6. Could reasonably belong in the documentation of an unconventional research laboratory.

The interface should be conventional enough to make unconventional ideas legible.

