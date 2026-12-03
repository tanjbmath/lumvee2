# Wardrobe renders
Run `npm run dev`, then open `/preview/citizen-wardrobe/?item=orchard-green`.
Use any ID from `src/settlement/avatar-profile.js` to render that item. The
224×224 canvas can be exported as WebP (`canvas.toDataURL('image/webp', 0.9)`)
to `src/assets/settlement/citizen-wardrobe/<id>.webp`. With no item, the preview
shows an equipped envoy; append `?view=back` for the rear view.

This preview reuses the game's avatar renderer. The shipped store loads only
the WebP thumbnails, without spinning up another 3D renderer.

For fitting checks, append `&fit&view=front` (or `view=back`) to see
the item on the model. `&pose=walk&time=0.42` samples a walking frame;
`&close` frames the hand and torso.
