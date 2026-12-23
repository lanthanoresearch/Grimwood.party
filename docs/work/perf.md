# Stream: perf (phones run cool and smooth; Graphics settings)

## Owner's words (verbatim)
"Make sure graphics is a separate place in settings. Things should just be well organized. Don't be afraid to make something a tab
of its own. And the good thing is you really need to have lower settings for phones and stuff, because otherwise the phone starts
heating up and stuff. Pretty much make it run well."

## Work
1. A Graphics tab of its own in settings (and keep the rest organized into clear tabs: e.g. Game, Graphics, Display & Brightness,
   Audio, Controls, Accessibility, Account; don't be afraid of more tabs). Graphics: a Quality preset (Auto, Battery saver, Low,
   Medium, High, Ultra) plus individual options under it (render resolution / scale, frame rate cap 30/60/unlimited, shadows,
   view distance, grass density, water quality, reflections/refraction, post effects (bloom, depth of field, motion blur),
   fur/hair detail, ambient occlusion, particles, anti-aliasing); changing an individual option switches the preset to Custom.
   Every option has a short plain description.
2. Auto quality: detect the device (GPU renderer string, cores, memory, mobile, screen) and benchmark the first seconds; pick the
   preset; then keep adapting: dynamic resolution, and if frame time is high or the device is likely throttling (sustained
   frame-time drift), step quality down; never step up into a stutter loop. On phones default to a 30 fps cap with Battery
   saver/Low, which must look good still (fake the expensive things cheaply) and keep the phone cool: minimal overdraw, no
   full-resolution post chains, reduced shadow resolution and draw distance, fewer lights, simpler water/fur/grass.
3. Profile the whole frame (CPU sim, draw calls, GPU passes) on desktop and an emulated phone (Playwright with CPU throttling and
   low resolution) for menus and gameplay on every map type that exists; fix the top costs (batching, instancing, culling,
   LODs, shader cost, fewer state changes, stop rendering hidden UI scenes, sleep the menu scene when not visible, pause
   rendering when the tab is hidden). Report before/after numbers.
4. Battery: when the app is in the background render nothing; in menus cap to 30 fps; avoid busy loops/timers.

## Added later (owner messages 83-86; verbatim in docs/OWNER_REQUESTS.md)
- The game loop must be really good on every device; no random freezes (owner message 82) and no glitches.
