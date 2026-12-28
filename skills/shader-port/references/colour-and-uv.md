# Colour space and texture direction

## Colour space
Find Unity's setting before porting.

- **Gamma space:** the shader works on the stored values. In the browser, do the same: no conversion on the way in or out. In three.js set `texture.colorSpace = THREE.NoColorSpace` and do not include `colorspace_fragment`.
- **Linear space:** colour textures marked sRGB are decoded before the shader sees them, and the result is encoded at the end. In three.js set `texture.colorSpace = THREE.SRGBColorSpace` for colour textures and end a `ShaderMaterial` with `#include <colorspace_fragment>`. Data textures (normal maps, masks, noise) are never decoded.

Colour properties set in the Unity inspector are also converted in linear space: convert them with the sRGB curve before passing them as uniforms. Properties marked `[HDR]` are not treated this way; check the values.

Unity also offers effects the web page will not have unless you add them: HDR, tone mapping, bloom. A glow that depends on them will look flat without them.

## Texture direction
Unity's UV origin is the bottom left. WebGL reads the first row of uploaded data at `v = 0`, so an image uploaded as it is appears upside down with Unity's UVs.

- Plain WebGL: `gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)` before uploading.
- three.js: `TextureLoader` flips by default (`texture.flipY`). Textures inside glTF files are not flipped, and their UVs expect that.

Test with an image that has a different colour in each corner.

## Sampling
Copy the Unity import settings: wrap mode (`Repeat` or `Clamp`), filter (`Point` or `Bilinear`), mipmaps. WebGL2 defaults and three.js defaults are not the same as each other or as Unity's.
